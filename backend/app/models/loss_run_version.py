from sqlalchemy import JSON, Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.sql import func

from app.database import Base


class LossRunVersion(Base):
    __tablename__ = "loss_run_versions"

    id = Column(Integer, primary_key=True)
    profile_id = Column(Integer, ForeignKey("account_profiles.id", ondelete="CASCADE"), index=True, nullable=False)
    organization_id = Column(Integer, index=True, nullable=False)
    label = Column(String, nullable=False)
    valuation_date = Column(String)
    currency = Column(String)
    claims = Column(JSON, nullable=False)
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
