from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, LargeBinary, String, Text, UniqueConstraint

from app.database import Base


class LossRunRequest(Base):
    __tablename__ = "loss_run_requests"

    id = Column(Integer, primary_key=True, index=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), index=True, nullable=False)
    insured_name = Column(String, index=True, nullable=False)
    carrier_name = Column(String, nullable=False)
    policy_number = Column(String, nullable=True)
    contact_name = Column(String, nullable=True)
    contact_email = Column(String, nullable=True)
    status = Column(String, default="draft", index=True, nullable=False)
    authorization_received = Column(Boolean, default=False, nullable=False)
    requested_at = Column(DateTime(timezone=True), nullable=True)
    next_follow_up_at = Column(DateTime(timezone=True), index=True, nullable=True)
    received_at = Column(DateTime(timezone=True), nullable=True)
    notes = Column(Text, nullable=True)
    created_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    updated_at = Column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


class LossRunRequestEvent(Base):
    __tablename__ = "loss_run_request_events"

    id = Column(Integer, primary_key=True, index=True)
    organization_id = Column(Integer, ForeignKey("organizations.id"), index=True, nullable=False)
    request_id = Column(Integer, ForeignKey("loss_run_requests.id"), index=True, nullable=False)
    event_type = Column(String, nullable=False)
    from_status = Column(String, nullable=True)
    to_status = Column(String, nullable=True)
    note = Column(Text, nullable=True)
    created_by_user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)


class LossRunNotification(Base):
    __tablename__ = "loss_run_notifications"

    id = Column(Integer, primary_key=True)
    key = Column(String, unique=True, nullable=False)
    organization_id = Column(Integer, ForeignKey("organizations.id"), index=True, nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    request_id = Column(Integer, ForeignKey("loss_run_requests.id"), nullable=True)
    reason = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False)
    next_attempt_at = Column(DateTime(timezone=True), index=True, nullable=False)
    attempts = Column(Integer, default=0, nullable=False)
    status = Column(String, default="pending", nullable=False)
    recipient = Column(String, nullable=True)
    provider_id = Column(String, nullable=True)


class LossRunEmailReceipt(Base):
    __tablename__ = "loss_run_email_receipts"

    email_id = Column(String(64), primary_key=True)
    request_id = Column(Integer, ForeignKey("loss_run_requests.id"), nullable=False, index=True)


class LossRunEmailAttachment(Base):
    __tablename__ = "loss_run_email_attachments"
    __table_args__ = (UniqueConstraint("request_id", "sha256"),)

    id = Column(Integer, primary_key=True)
    request_id = Column(Integer, ForeignKey("loss_run_requests.id"), nullable=False, index=True)
    filename = Column(String(200), nullable=False)
    sha256 = Column(String(64), nullable=False)
    content = Column(LargeBinary, nullable=False)


class LossRunAlertRead(Base):
    __tablename__ = "loss_run_alert_reads"

    user_id = Column(Integer, ForeignKey("users.id"), primary_key=True)
    event_id = Column(Integer, ForeignKey("loss_run_request_events.id"), primary_key=True)
