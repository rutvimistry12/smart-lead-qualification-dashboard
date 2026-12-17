from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Integer, String, Text

from database import Base


class Lead(Base):
    """SQLAlchemy ORM model representing a customer inquiry lead."""

    __tablename__ = "leads"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(120), nullable=False)
    email = Column(String(255), nullable=False, index=True)
    company = Column(String(150), nullable=True, default="")
    message = Column(Text, nullable=False)
    score = Column(Integer, nullable=False, default=0)
    priority = Column(String(20), nullable=False, index=True)
    ai_summary = Column(Text, nullable=True, default=None)
    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
