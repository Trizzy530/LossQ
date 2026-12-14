from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import time
import unittest
from unittest.mock import Mock, patch
from datetime import datetime, timedelta, timezone

os.environ.setdefault("SECRET_KEY", "test-only-lossq-secret")

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.auth_utils import get_current_user
from app.database import Base
from app.models.loss_run_request import LossRunAlertRead, LossRunEmailAttachment, LossRunEmailReceipt, LossRunNotification, LossRunRequest, LossRunRequestEvent
from app.models.organization import Organization
from app.models.user import User
from app.routes import loss_run_requests
from app.services.loss_run_requests import needs_attention, validate_transition
from app.services.loss_run_notifications import deliver_notifications, enqueue_daily_digests


class LossRunRequestServiceTests(unittest.TestCase):
    def test_transition_rules_reject_skipping_receipt(self):
        with self.assertRaisesRegex(ValueError, "Cannot move"):
            validate_transition("requested", "completed")

    def test_overdue_requested_item_needs_attention(self):
        now = datetime.now(timezone.utc)
        self.assertTrue(needs_attention("requested", now - timedelta(minutes=1), now=now))
        self.assertFalse(needs_attention("requested", now + timedelta(days=1), now=now))


class LossRunRequestRouteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        cls.Session = sessionmaker(bind=cls.engine, autoflush=False, autocommit=False)
        Base.metadata.create_all(bind=cls.engine)
        db = cls.Session()
        db.add_all([Organization(id=1, name="Test Brokerage"), Organization(id=2, name="Other Brokerage")])
        db.add(LossRunRequest(organization_id=2, insured_name="Private Account", carrier_name="Other Carrier"))
        db.add_all([
            User(id=10, organization_id=1, email="owner@example.com", password_hash="test", is_email_verified=True),
            User(id=20, organization_id=2, email="other@example.com", password_hash="test", is_email_verified=True),
        ])
        db.commit()
        db.close()

        cls.app = FastAPI()
        cls.app.include_router(loss_run_requests.router)

        def override_db():
            db = cls.Session()
            try:
                yield db
            finally:
                db.close()

        cls.identity = {"user_id": 10, "organization_id": 1, "role": "owner", "email": "owner@example.com"}
        cls.app.dependency_overrides[loss_run_requests.get_db] = override_db
        cls.app.dependency_overrides[get_current_user] = lambda: cls.identity
        cls.original_audit = loss_run_requests.record_audit_event
        loss_run_requests.record_audit_event = lambda *args, **kwargs: None
        cls.client = TestClient(cls.app)

    def setUp(self):
        db = self.Session()
        db.query(LossRunAlertRead).delete()
        db.query(LossRunEmailAttachment).delete()
        db.query(LossRunEmailReceipt).delete()
        db.query(LossRunNotification).delete()
        db.query(LossRunRequestEvent).filter(LossRunRequestEvent.organization_id == 1).delete()
        db.query(LossRunRequest).filter(LossRunRequest.organization_id == 1).delete()
        db.commit()
        db.close()

    @classmethod
    def tearDownClass(cls):
        loss_run_requests.record_audit_event = cls.original_audit
        cls.engine.dispose()

    def test_request_pipeline_is_organization_scoped_and_audited(self):
        created = self.client.post("/loss-run-requests", json={
            "insured_name": "Acme Logistics",
            "carrier_name": "Test Mutual",
            "contact_email": "lossruns@test.example",
            "authorization_received": True,
            "status": "requested",
            "next_follow_up_at": (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat(),
        })
        self.assertEqual(created.status_code, 201)
        request_id = created.json()["id"]

        listed = self.client.get("/loss-run-requests")
        self.assertEqual(listed.status_code, 200)
        self.assertEqual(len(listed.json()["items"]), 1)
        self.assertEqual(listed.json()["items"][0]["insured_name"], "Acme Logistics")
        self.assertTrue(listed.json()["items"][0]["needs_attention"])
        self.assertEqual(listed.json()["items"][0]["attention_reason"], "carrier_follow_up")

        received = self.client.patch(f"/loss-run-requests/{request_id}", json={"status": "received"})
        self.assertEqual(received.status_code, 200)
        self.assertIsNotNone(received.json()["received_at"])
        self.assertEqual(received.json()["attention_reason"], "ready_for_review")
        attention = self.client.get("/loss-run-requests?attention_only=true").json()
        self.assertEqual([item["id"] for item in attention["items"]], [request_id])
        self.assertEqual(attention["counts"]["attention"], 1)

        closed = self.client.patch(f"/loss-run-requests/{request_id}", json={"status": "completed"})
        self.assertIsNone(closed.json()["attention_reason"])
        self.assertEqual(self.client.get("/loss-run-requests?attention_only=true").json()["items"], [])


        events = self.client.get(f"/loss-run-requests/{request_id}/events")
        self.assertEqual(events.status_code, 200)
        self.assertEqual([event["event_type"] for event in events.json()["items"]], ["status_changed", "status_changed", "created"])

    def test_alerts_and_daily_digests_go_to_verified_request_owner_once(self):
        now = datetime.now(timezone.utc)
        received_id = self.client.post("/loss-run-requests", json={
            "insured_name": "Private insured",
            "carrier_name": "Test Mutual",
            "contact_email": "carrier@example.com",
            "authorization_received": True,
            "status": "requested",
        }).json()["id"]
        self.assertEqual(self.client.patch(f"/loss-run-requests/{received_id}", json={"status": "received"}).status_code, 200)
        self.client.patch(f"/loss-run-requests/{received_id}", json={"notes": "Private note"})
        self.client.post("/loss-run-requests", json={
            "insured_name": "Overdue insured", "carrier_name": "Test Mutual",
            "authorization_received": True, "status": "requested",
            "next_follow_up_at": (now - timedelta(hours=1)).isoformat(),
        })
        send = Mock(return_value="provider-message-id")
        tick = datetime.now(timezone.utc) + timedelta(seconds=1)
        local_time = tick.replace(hour=9)
        with self.Session() as db:
            for _ in range(2):
                enqueue_daily_digests(db, tick, local_time, send_hour=8)
                deliver_notifications(db, send, now=tick, frontend_url="https://lossq.com")
        self.assertEqual(send.call_count, 2)
        messages = {call.args[1]: call.args for call in send.call_args_list}
        alert = messages["LossQ report ready for review"]
        digest = messages["LossQ daily follow-up digest"]
        for email, _, body, _ in (alert, digest):
            self.assertEqual(email, "owner@example.com")
            self.assertNotIn("Private", body)
            self.assertNotIn("carrier@example.com", body)
        self.assertIn(f"#request-{received_id}", alert[2])
        self.assertIn("?attention=1", digest[2])

    def test_instant_alert_delivers_only_the_committed_request_event(self):
        self.client.post("/loss-run-requests", json={
            "insured_name": "Waiting insured", "carrier_name": "Test Mutual",
            "status": "authorization_needed",
        })
        request_id = self.client.post("/loss-run-requests", json={
            "insured_name": "Received insured", "carrier_name": "Test Mutual",
            "authorization_received": True, "status": "requested",
        }).json()["id"]
        send = Mock(return_value="provider-message-id")

        def deliver(key):
            with self.Session() as db:
                deliver_notifications(
                    db, send, now=datetime.now(timezone.utc),
                    frontend_url="https://lossq.com", notification_key=key,
                )

        with patch.object(loss_run_requests, "deliver_request_alert", side_effect=deliver):
            response = self.client.patch(f"/loss-run-requests/{request_id}", json={"status": "received"})
            self.assertEqual(response.status_code, 200)
            self.client.patch(f"/loss-run-requests/{request_id}", json={"notes": "Reviewed"})

        send.assert_called_once()
        self.assertEqual(send.call_args.args[1], "LossQ report ready for review")
        self.assertIn(f"#request-{request_id}", send.call_args.args[2])
        with self.Session() as db:
            pending = db.query(LossRunNotification).filter_by(status="pending").one()
            self.assertEqual(pending.reason, "authorization_needed")

    def test_signed_carrier_reply_attaches_pdf_to_the_exact_request_once(self):
        from app.services.loss_run_email_intake import reply_address

        created = self.client.post("/loss-run-requests", json={
            "insured_name": "Synthetic fleet", "carrier_name": "Test Carrier",
            "authorization_received": True, "status": "requested",
        })
        request_id = created.json()["id"]
        key = b"test-signing-key"
        settings = {
            "LOSS_RUN_INBOUND_DOMAIN": "receive.example.com",
            "LOSS_RUN_REPLY_SECRET": "test-request-address-key",
            "LOSS_RUN_INBOUND_WEBHOOK_SECRET": "whsec_" + base64.b64encode(key).decode(),
            "LOSS_RUN_INBOUND_API_KEY": "test",
        }
        with patch.dict(os.environ, settings), patch.object(loss_run_requests, "SessionLocal", self.Session), \
                patch.object(loss_run_requests, "fetch_pdfs", return_value=[("loss.pdf", b"%PDF-test")]) as fetch, \
                patch.object(loss_run_requests, "deliver_request_alert") as send:
            body = json.dumps({"type": "email.received", "data": {
                "email_id": "fa7bd651-8123-43b4-8e3b-0f6796593433", "to": [reply_address(request_id)],
            }}).encode()
            url = "/loss-run-requests/inbound/resend"
            self.assertEqual(self.client.post(url, content=body).status_code, 401)
            timestamp = str(int(time.time()))
            digest = hmac.new(key, f"test-event.{timestamp}.".encode() + body, hashlib.sha256).digest()
            headers = {
                "svix-id": "test-event", "svix-timestamp": timestamp,
                "svix-signature": "v1," + base64.b64encode(digest).decode(),
            }
            for _ in range(2):
                self.assertEqual(self.client.post(url, content=body, headers=headers).status_code, 200)
            fetch.assert_called_once()
            send.assert_called_once()
            with self.Session() as db:
                self.assertEqual(db.get(LossRunRequest, request_id).status, "received")
                attachment = db.query(LossRunEmailAttachment).filter_by(request_id=request_id).one()
                attachment_id = attachment.id
            inbox = self.client.get("/loss-run-requests/alerts").json()
            self.assertEqual(inbox["unread"], 1)
            alert = inbox["items"][0]
            self.assertEqual(alert["request_id"], request_id)
            read_url = f'/loss-run-requests/alerts/{alert["id"]}/read'
            with patch.dict(self.identity, {"organization_id": 2, "user_id": 20}):
                self.assertEqual(self.client.get("/loss-run-requests/alerts").json()["unread"], 0)
                self.assertEqual(self.client.put(read_url).status_code, 404)
            for _ in range(2):
                self.assertEqual(self.client.put(read_url).status_code, 200)
            self.assertEqual(self.client.get("/loss-run-requests/alerts").json()["unread"], 0)

            file_url = f"/loss-run-requests/{request_id}/attachments/{attachment_id}"
            self.assertEqual(self.client.get(file_url).content, b"%PDF-test")
            with patch.dict(self.identity, {"organization_id": 2}):
                self.assertEqual(self.client.get(file_url).status_code, 404)

    def test_finished_request_suppresses_queued_alert(self):
        request_id = self.client.post("/loss-run-requests", json={
            "insured_name": "Finished insured", "carrier_name": "Test Mutual",
            "authorization_received": True, "status": "requested",
        }).json()["id"]
        for status in ("received", "completed"):
            self.assertEqual(self.client.patch(f"/loss-run-requests/{request_id}", json={"status": status}).status_code, 200)
        send = Mock()
        with self.Session() as db:
            deliver_notifications(db, send, now=datetime.now(timezone.utc), frontend_url="https://lossq.com")
            self.assertEqual(db.query(LossRunNotification).one().status, "cancelled")
        send.assert_not_called()

    def test_authorization_and_transition_guards(self):
        blocked = self.client.post("/loss-run-requests", json={
            "insured_name": "No Auth LLC",
            "carrier_name": "Test Mutual",
            "authorization_received": False,
            "status": "requested",
        })
        self.assertEqual(blocked.status_code, 422)

        created = self.client.post("/loss-run-requests", json={
            "insured_name": "Draft LLC",
            "carrier_name": "Test Mutual",
            "status": "draft",
        })
        request_id = created.json()["id"]
        skipped = self.client.patch(f"/loss-run-requests/{request_id}", json={"status": "completed"})
        self.assertEqual(skipped.status_code, 422)


if __name__ == "__main__":
    unittest.main()
