from __future__ import annotations

import logging
import os
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

import httpx
from sqlalchemy.exc import IntegrityError

from app.models.loss_run_request import LossRunNotification, LossRunRequest, LossRunRequestEvent
from app.models.user import User
from app.services.loss_run_requests import attention_reason

logger = logging.getLogger(__name__)

IMMEDIATE = {
    "authorization_needed": ("LossQ request needs authorization", "Confirm authorization before sending the loss-run request."),
    "ready_for_review": ("LossQ report ready for review", "A report was marked received. Open the request to review the report and confirm which periods it covers."),
}
FOLLOW_UP_STATUSES = ("requested", "follow_up_due", "processing")
MAX_ATTEMPTS = 5
# Keep retries within the mail provider's idempotency window.
MAX_AGE = timedelta(hours=20)


def enqueue_request_alert(db, request, event, original_status=None):
    if request.created_by_user_id is None or request.status == original_status:
        return
    reason = attention_reason(request.status, request.next_follow_up_at)
    if reason not in IMMEDIATE:
        return
    now = datetime.now(timezone.utc)
    db.flush()
    key = f"request-event-{event.id}"
    db.add(LossRunNotification(
        key=key, organization_id=request.organization_id,
        user_id=request.created_by_user_id, request_id=request.id, reason=reason,
        created_at=now, next_attempt_at=now,
    ))
    return key


def _owner_query(db, organization_id, user_id):
    return db.query(User).filter_by(
        id=user_id, organization_id=organization_id, is_active=True, is_email_verified=True,
    )


def _due_requests(db, now):
    return db.query(LossRunRequest).filter(
        LossRunRequest.created_by_user_id.is_not(None),
        LossRunRequest.status.in_(FOLLOW_UP_STATUSES),
    ).filter(
        (LossRunRequest.status == "follow_up_due") | (LossRunRequest.next_follow_up_at <= now)
    )


def enqueue_daily_digests(db, now, local_time, send_hour):
    if local_time.hour < send_hour:
        return
    owners = _due_requests(db, now).with_entities(
        LossRunRequest.organization_id, LossRunRequest.created_by_user_id,
    ).distinct()
    for organization_id, user_id in owners:
        if not _owner_query(db, organization_id, user_id).first():
            continue
        key = f"follow-ups-{organization_id}-{user_id}-{local_time.date()}"
        if db.query(LossRunNotification.id).filter_by(key=key).first():
            continue
        try:
            with db.begin_nested():
                db.add(LossRunNotification(
                    key=key, organization_id=organization_id, user_id=user_id, reason="daily_digest",
                    created_at=now, next_attempt_at=now,
                ))
                db.flush()
        except IntegrityError:
            # A separate worker already queued today's digest.
            continue
    db.commit()


def _message(db, job, now, frontend_url):
    if job.reason == "daily_digest":
        if not _due_requests(db, now).filter_by(
            organization_id=job.organization_id, created_by_user_id=job.user_id,
        ).first():
            return None
        return ("LossQ daily follow-up digest",
                f"You have loss-run follow-ups due. Review your queue: {frontend_url}/loss-run-requests?attention=1")
    request = db.query(LossRunRequest).filter_by(
        id=job.request_id, organization_id=job.organization_id, created_by_user_id=job.user_id,
    ).first()
    if not request or attention_reason(request.status, request.next_follow_up_at, now=now) != job.reason:
        return None
    latest_transition = db.query(LossRunRequestEvent.id).filter_by(
        organization_id=job.organization_id, request_id=job.request_id,
    ).filter(LossRunRequestEvent.event_type.in_(("created", "status_changed"))).order_by(
        LossRunRequestEvent.id.desc(),
    ).first()
    if latest_transition is None or job.key != f"request-event-{latest_transition.id}":
        return None
    subject, text = IMMEDIATE[job.reason]
    return subject, f"{text}\n\nOpen request: {frontend_url}/loss-run-requests#request-{job.request_id}"


def deliver_notifications(db, send, *, now, frontend_url, limit=25, notification_key=None):
    pending = db.query(LossRunNotification).filter_by(status="pending")
    if notification_key is not None:
        pending = pending.filter_by(key=notification_key)
    pending.filter(LossRunNotification.created_at <= now - MAX_AGE).update(
        {"status": "expired"}, synchronize_session=False,
    )
    due = pending.filter(LossRunNotification.next_attempt_at <= now)
    due.filter(LossRunNotification.attempts >= MAX_ATTEMPTS).update(
        {"status": "failed"}, synchronize_session=False,
    )
    db.commit()
    ids = [row.id for row in due.with_entities(LossRunNotification.id)
           .order_by(LossRunNotification.next_attempt_at, LossRunNotification.id).limit(limit)]
    db.commit()
    for job_id in ids:
        query = db.query(LossRunNotification).filter_by(id=job_id, status="pending")
        claimed = query.filter(
            LossRunNotification.next_attempt_at <= now, LossRunNotification.attempts < MAX_ATTEMPTS,
        ).update({
            "attempts": LossRunNotification.attempts + 1,
            "next_attempt_at": now + timedelta(minutes=10),
        }, synchronize_session=False)
        db.commit()
        if not claimed:
            continue
        job = query.first()
        if job is None:
            continue
        owner = _owner_query(db, job.organization_id, job.user_id).first()
        message = _message(db, job, now, frontend_url)
        if not owner or not message or (job.recipient and job.recipient != owner.email):
            job.status = "cancelled"
            db.commit()
            continue

        # Persist the destination before first delivery so a retry never changes the payload.
        job.recipient = owner.email
        email, key, attempt = job.recipient, job.key, job.attempts
        db.commit()
        try:
            provider_id = send(email, *message, key)
        except (httpx.HTTPError, ValueError, KeyError):
            logger.warning("Loss-run notification delivery attempt failed: job=%d attempt=%d", job_id, attempt)
            continue
        query.filter_by(attempts=attempt).update({
            "status": "sent", "provider_id": provider_id,
        }, synchronize_session=False)
        db.commit()


def run(notification_key=None):
    from app.database import SessionLocal

    if os.getenv("LOSS_RUN_EMAIL_ENABLED", "").lower() != "true":
        return
    api_key = os.environ["RESEND_API_KEY"]
    sender = os.environ["FROM_EMAIL"]
    if not api_key.strip() or not sender.strip():
        raise ValueError("A Resend API key and verified sender are required.")
    frontend_url = os.getenv("FRONTEND_URL", "https://lossq.com").rstrip("/")
    now = datetime.now(timezone.utc)
    with SessionLocal() as db, httpx.Client(timeout=15) as client:
        def send(recipient, subject, message, key):
            response = client.post(
                "https://api.resend.com/emails",
                headers={"Authorization": f"Bearer {api_key}", "Idempotency-Key": f"lossq-{key}"},
                json={"from": sender, "to": [recipient], "subject": subject, "text": message},
            )
            response.raise_for_status()
            return response.json()["id"]

        if notification_key is None:
            digest_zone = ZoneInfo(os.getenv("LOSS_RUN_DIGEST_TIMEZONE", "America/New_York"))
            digest_hour = int(os.getenv("LOSS_RUN_DIGEST_HOUR", "8"))
            if not 0 <= digest_hour <= 23:
                raise ValueError("LOSS_RUN_DIGEST_HOUR must be between 0 and 23.")
            enqueue_daily_digests(db, now, now.astimezone(digest_zone), digest_hour)
        deliver_notifications(
            db, send, now=now, frontend_url=frontend_url, notification_key=notification_key,
        )


def deliver_request_alert(notification_key):
    try:
        run(notification_key)
    except Exception:
        logger.exception("Instant loss-run alert failed: key=%s", notification_key)


if __name__ == "__main__":
    run()
