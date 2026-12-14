from __future__ import annotations

import hashlib
import json
import os
from urllib.parse import quote
from uuid import UUID

import httpx
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import Response

from datetime import datetime, timezone
from typing import Any

from fastapi import APIRouter, BackgroundTasks, Body, Depends, HTTPException, Query, Request
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import and_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models.loss_run_request import LossRunAlertRead, LossRunEmailAttachment, LossRunEmailReceipt, LossRunRequest, LossRunRequestEvent
from app.role_utils import require_permission
from app.services.audit import record_audit_event
from app.services.loss_run_email_intake import fetch_pdfs, reply_address, request_for_recipients, signature_valid
from app.services.loss_run_notifications import deliver_request_alert, enqueue_request_alert
from app.services.loss_run_requests import REQUEST_STATUSES, attention_reason, validate_transition


router = APIRouter(prefix="/loss-run-requests", tags=["Loss Run Requests"])


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class RequestCreate(BaseModel):
    insured_name: str = Field(min_length=1, max_length=200)
    carrier_name: str = Field(min_length=1, max_length=200)
    policy_number: str | None = Field(default=None, max_length=100)
    contact_name: str | None = Field(default=None, max_length=200)
    contact_email: EmailStr | None = None
    status: str = "draft"
    authorization_received: bool = False
    requested_at: datetime | None = None
    next_follow_up_at: datetime | None = None
    notes: str | None = Field(default=None, max_length=5000)


class RequestUpdate(BaseModel):
    status: str | None = None
    authorization_received: bool | None = None
    next_follow_up_at: datetime | None = None
    received_at: datetime | None = None
    notes: str | None = Field(default=None, max_length=5000)
    event_note: str | None = Field(default=None, max_length=1000)


def _clean(value: Any) -> str | None:
    cleaned = str(value or "").strip()
    return cleaned or None


def _serialize(row: LossRunRequest, now: datetime | None = None) -> dict[str, Any]:
    reason = attention_reason(row.status, row.next_follow_up_at, now=now)
    follow_up = row.next_follow_up_at
    if follow_up is not None and follow_up.tzinfo is None:
        follow_up = follow_up.replace(tzinfo=timezone.utc)
    return {
        "id": row.id,
        "insured_name": row.insured_name,
        "carrier_name": row.carrier_name,
        "policy_number": row.policy_number,
        "contact_name": row.contact_name,
        "contact_email": row.contact_email,
        "status": row.status,
        "authorization_received": bool(row.authorization_received),
        "requested_at": row.requested_at,
        "next_follow_up_at": follow_up,
        "received_at": row.received_at,
        "notes": row.notes,
        "needs_attention": reason is not None,
        "attention_reason": reason,
        "created_at": row.created_at,
        "updated_at": row.updated_at,
    }


def _get_request(db: Session, organization_id: int, request_id: int, *, lock: bool = False) -> LossRunRequest:
    query = (
        db.query(LossRunRequest)
        .filter(
            LossRunRequest.id == request_id,
            LossRunRequest.organization_id == organization_id,
        )
    )
    row = (query.with_for_update() if lock else query).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Loss-run request not found.")
    return row


def _add_event(
    db: Session,
    *,
    row: LossRunRequest,
    user_id: int | None,
    event_type: str,
    from_status: str | None = None,
    to_status: str | None = None,
    note: str | None = None,
) -> LossRunRequestEvent:
    event = LossRunRequestEvent(
        organization_id=row.organization_id,
        request_id=row.id,
        event_type=event_type,
        from_status=from_status,
        to_status=to_status,
        note=_clean(note),
        created_by_user_id=user_id,
    )
    db.add(event)
    return event


@router.get("")
def list_requests(
    status: str | None = Query(default=None),
    attention_only: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_permission("read")),
):
    if status is not None and status not in REQUEST_STATUSES:
        raise HTTPException(status_code=422, detail="Unknown loss-run request status.")
    query = db.query(LossRunRequest).filter(
        LossRunRequest.organization_id == current_user["organization_id"]
    )
    if status:
        query = query.filter(LossRunRequest.status == status)
    rows = query.order_by(LossRunRequest.updated_at.desc(), LossRunRequest.id.desc()).all()
    now = datetime.now(timezone.utc)
    items = [_serialize(row, now=now) for row in rows]
    by_id = {item["id"]: item for item in items}
    for item in items:
        item["reply_email"] = reply_address(item["id"])
        item["attachments"] = []
    if by_id:
        attachments = db.query(
            LossRunEmailAttachment.id, LossRunEmailAttachment.request_id, LossRunEmailAttachment.filename,
        ).filter(LossRunEmailAttachment.request_id.in_(by_id)).order_by(LossRunEmailAttachment.id).all()
        for attachment in attachments:
            by_id[attachment.request_id]["attachments"].append(
                {"id": attachment.id, "filename": attachment.filename},
            )
    attention_items = [item for item in items if item["needs_attention"]]
    return {
        "items": attention_items if attention_only else items,
        "counts": {
            "total": len(rows),
            "attention": len(attention_items),
            "received": sum(1 for row in rows if row.status in {"received", "processing"}),
            "completed": sum(1 for row in rows if row.status == "completed"),
        },
    }


@router.post("", status_code=201)
def create_request(
    payload: RequestCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_permission("edit")),
    background_tasks: BackgroundTasks = None,
):
    if payload.status not in REQUEST_STATUSES:
        raise HTTPException(status_code=422, detail="Unknown loss-run request status.")
    if payload.status not in {"draft", "authorization_needed", "requested"}:
        raise HTTPException(status_code=422, detail="New requests must start as draft, authorization_needed, or requested.")
    if payload.status == "requested" and not payload.authorization_received:
        raise HTTPException(status_code=422, detail="Confirm authorization before marking a request as requested.")
    row = LossRunRequest(
        organization_id=current_user["organization_id"],
        insured_name=payload.insured_name.strip(),
        carrier_name=payload.carrier_name.strip(),
        policy_number=_clean(payload.policy_number),
        contact_name=_clean(payload.contact_name),
        contact_email=str(payload.contact_email) if payload.contact_email else None,
        status=payload.status,
        authorization_received=payload.authorization_received,
        requested_at=payload.requested_at or (datetime.now(timezone.utc) if payload.status == "requested" else None),
        next_follow_up_at=payload.next_follow_up_at,
        notes=_clean(payload.notes),
        created_by_user_id=current_user.get("user_id"),
    )
    db.add(row)
    db.flush()
    event = _add_event(db, row=row, user_id=current_user.get("user_id"), event_type="created", to_status=row.status)
    alert_key = enqueue_request_alert(db, row, event)
    db.commit()
    if alert_key and background_tasks is not None:
        background_tasks.add_task(deliver_request_alert, alert_key)
    db.refresh(row)
    record_audit_event(
        db,
        current_user=current_user,
        action="loss_run_request_created",
        resource_type="loss_run_request",
        resource_id=str(row.id),
        details={"insured_name": row.insured_name, "carrier_name": row.carrier_name, "status": row.status},
    )
    return _serialize(row)


@router.patch("/{request_id}")
def update_request(
    request_id: int,
    payload: RequestUpdate = Body(...),
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_permission("edit")),
    background_tasks: BackgroundTasks = None,
):
    row = _get_request(db, current_user["organization_id"], request_id, lock=True)
    original_status = row.status
    target_status = payload.status or row.status
    try:
        validate_transition(original_status, target_status)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    authorization = row.authorization_received if payload.authorization_received is None else payload.authorization_received
    if target_status == "requested" and not authorization:
        raise HTTPException(status_code=422, detail="Confirm authorization before marking a request as requested.")

    row.status = target_status
    row.authorization_received = authorization
    if "next_follow_up_at" in payload.model_fields_set:
        row.next_follow_up_at = payload.next_follow_up_at
    if "received_at" in payload.model_fields_set:
        row.received_at = payload.received_at
    if "notes" in payload.model_fields_set:
        row.notes = _clean(payload.notes)
    if target_status == "requested" and row.requested_at is None:
        row.requested_at = datetime.now(timezone.utc)
    if target_status in {"received", "processing", "completed"} and row.received_at is None:
        row.received_at = datetime.now(timezone.utc)

    event_type = "status_changed" if target_status != original_status else "updated"
    event = _add_event(
        db,
        row=row,
        user_id=current_user.get("user_id"),
        event_type=event_type,
        from_status=original_status,
        to_status=target_status,
        note=payload.event_note,
    )
    alert_key = enqueue_request_alert(db, row, event, original_status)
    db.commit()
    if alert_key and background_tasks is not None:
        background_tasks.add_task(deliver_request_alert, alert_key)
    db.refresh(row)
    record_audit_event(
        db,
        current_user=current_user,
        action="loss_run_request_updated",
        resource_type="loss_run_request",
        resource_id=str(row.id),
        details={"from_status": original_status, "to_status": target_status},
    )
    return _serialize(row)


@router.get("/{request_id}/events")
def request_events(
    request_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_permission("read")),
):
    _get_request(db, current_user["organization_id"], request_id)
    rows = (
        db.query(LossRunRequestEvent)
        .filter(
            LossRunRequestEvent.request_id == request_id,
            LossRunRequestEvent.organization_id == current_user["organization_id"],
        )
        .order_by(LossRunRequestEvent.created_at.desc(), LossRunRequestEvent.id.desc())
        .all()
    )
    return {"items": [{
        "id": row.id,
        "event_type": row.event_type,
        "from_status": row.from_status,
        "to_status": row.to_status,
        "note": row.note,
        "created_by_user_id": row.created_by_user_id,
        "created_at": row.created_at,
    } for row in rows]}


@router.get("/{request_id}/attachments/{attachment_id}")
def open_attachment(
    request_id: int, attachment_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_permission("read")),
):
    _get_request(db, current_user["organization_id"], request_id)
    attachment = db.query(LossRunEmailAttachment).filter_by(id=attachment_id, request_id=request_id).first()
    if attachment is None:
        raise HTTPException(status_code=404, detail="Attachment not found.")
    return Response(
        content=attachment.content, media_type="application/pdf",
        headers={
            "Content-Disposition": f"inline; filename*=UTF-8''{quote(attachment.filename, safe='')}",
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


def _attach_received_email(request_id, email_id):
    with SessionLocal() as db:
        if not db.query(LossRunRequest.id).filter_by(id=request_id).first() or db.get(LossRunEmailReceipt, email_id):
            return None
    try:
        pdfs = fetch_pdfs(email_id)
    except (httpx.HTTPError, ValueError, KeyError) as exc:
        raise HTTPException(status_code=502, detail="Unable to retrieve email attachments.") from exc

    with SessionLocal() as db:
        row = db.query(LossRunRequest).filter_by(id=request_id).with_for_update().first()
        if row is None or row.status == "cancelled" or db.get(LossRunEmailReceipt, email_id):
            return None
        db.add(LossRunEmailReceipt(email_id=email_id, request_id=request_id))
        existing = {
            digest for (digest,) in db.query(LossRunEmailAttachment.sha256).filter_by(request_id=request_id)
        }
        added = 0
        for filename, contents in pdfs:
            digest = hashlib.sha256(contents).hexdigest()
            if digest in existing:
                continue
            existing.add(digest)
            db.add(LossRunEmailAttachment(
                request_id=request_id, filename=filename, sha256=digest, content=contents,
            ))
            added += 1
        alert_key = None
        if added and row.status in {"requested", "follow_up_due"}:
            previous = row.status
            row.status = "received"
            row.received_at = datetime.now(timezone.utc)
            event = _add_event(
                db, row=row, user_id=None, event_type="status_changed",
                from_status=previous, to_status="received", note="PDF received by email.",
            )
            alert_key = enqueue_request_alert(db, row, event, previous)
        if added or not pdfs:
            _add_event(
                db, row=row, user_id=None, event_type="pdf_received" if added else "email_received",
                note="PDF attached by email." if added else "Email reply arrived without a supported PDF.",
            )
        db.commit()
        return alert_key


@router.post("/inbound/resend")
async def receive_resend_email(request: Request, background_tasks: BackgroundTasks):
    secret = os.getenv("LOSS_RUN_INBOUND_WEBHOOK_SECRET")
    if not secret or not os.getenv("LOSS_RUN_INBOUND_API_KEY"):
        raise HTTPException(status_code=503, detail="Email intake is unavailable.")
    body = bytearray()
    async for chunk in request.stream():
        body.extend(chunk)
        if len(body) > 256 * 1024:
            raise HTTPException(status_code=413, detail="Webhook payload too large.")
    if not signature_valid(body, request.headers, secret):
        raise HTTPException(status_code=401, detail="Invalid webhook signature.")
    try:
        event = json.loads(body)
        if event["type"] != "email.received":
            return {"accepted": True}
        data = event["data"]
        request_id = request_for_recipients(data["to"] + (data.get("cc") or []))
        email_id = str(UUID(data["email_id"]))
    except (ValueError, KeyError, TypeError) as exc:
        raise HTTPException(status_code=400, detail="Invalid email event.") from exc
    if request_id is not None:
        alert_key = await run_in_threadpool(_attach_received_email, request_id, email_id)
        if alert_key:
            background_tasks.add_task(deliver_request_alert, alert_key)
    return {"accepted": True}


@router.get("/alerts")
def list_alerts(
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_permission("read")),
):
    user_id = current_user["user_id"]
    query = db.query(
        LossRunRequestEvent.id, LossRunRequestEvent.request_id, LossRunRequestEvent.created_at,
        LossRunRequest.insured_name, LossRunAlertRead.event_id.label("read_event_id"),
    ).join(LossRunRequest, and_(
        LossRunRequest.id == LossRunRequestEvent.request_id,
        LossRunRequest.organization_id == LossRunRequestEvent.organization_id,
    )).outerjoin(LossRunAlertRead, and_(
        LossRunAlertRead.event_id == LossRunRequestEvent.id,
        LossRunAlertRead.user_id == user_id,
    )).filter(
        LossRunRequestEvent.organization_id == current_user["organization_id"],
        LossRunRequestEvent.event_type == "pdf_received",
    )
    rows = query.order_by(LossRunRequestEvent.id.desc()).limit(50).all()
    return {
        "unread": query.filter(LossRunAlertRead.event_id.is_(None)).count(),
        "items": [
            {"id": row.id, "request_id": row.request_id, "insured_name": row.insured_name,
             "created_at": row.created_at, "read": row.read_event_id is not None}
            for row in rows
        ],
    }


@router.put("/alerts/{event_id}/read")
def mark_alert_read(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(require_permission("read")),
):
    event = db.query(LossRunRequestEvent.id).filter_by(
        id=event_id, organization_id=current_user["organization_id"], event_type="pdf_received",
    ).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Alert not found.")
    key = (current_user["user_id"], event_id)
    if db.get(LossRunAlertRead, key) is None:
        db.add(LossRunAlertRead(user_id=key[0], event_id=key[1]))
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            if db.get(LossRunAlertRead, key) is None:
                raise
    return {"read": True}
