from datetime import datetime
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

PriorityLevel = Literal["High", "Medium", "Low"]


class LeadCreate(BaseModel):
    """Request payload schema for creating a new lead."""

    name: str = Field(..., description="Full name of the lead")
    email: EmailStr = Field(..., description="Valid email address of the lead")
    company: Optional[str] = Field(default="", description="Optional company name")
    message: str = Field(..., description="Customer inquiry message")

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value: object) -> str:
        if value is None or not isinstance(value, str) or not value.strip():
            raise ValueError("Full name is required.")
        cleaned = value.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters long.")
        if len(cleaned) > 120:
            raise ValueError("Full name must be 120 characters or fewer.")
        return cleaned

    @field_validator("email", mode="before")
    @classmethod
    def clean_email(cls, value: object) -> object:
        if value is None or not isinstance(value, str) or not value.strip():
            raise ValueError("Email address is required.")
        return value.strip()

    @field_validator("company", mode="before")
    @classmethod
    def clean_company(cls, value: object) -> str:
        if value is None:
            return ""
        if not isinstance(value, str):
            raise ValueError("Company name must be a string.")
        cleaned = value.strip()
        if len(cleaned) > 150:
            raise ValueError("Company name must be 150 characters or fewer.")
        return cleaned

    @field_validator("message", mode="before")
    @classmethod
    def validate_message(cls, value: object) -> str:
        if value is None or not isinstance(value, str) or not value.strip():
            raise ValueError("Inquiry message is required.")
        cleaned = value.strip()
        if len(cleaned) < 5:
            raise ValueError("Inquiry message must be at least 5 characters long.")
        if len(cleaned) > 5000:
            raise ValueError("Inquiry message must be 5000 characters or fewer.")
        return cleaned


class LeadResponse(BaseModel):
    """Response schema returned for a persisted lead."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    company: str
    message: str
    score: int
    priority: PriorityLevel
    ai_summary: Optional[str] = None
    created_at: datetime
