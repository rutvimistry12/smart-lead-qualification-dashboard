from contextlib import asynccontextmanager
import os
from pathlib import Path
import re
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Query, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import TypeAdapter, EmailStr, ValidationError
from sqlalchemy import desc, inspect, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from database import Base, engine, get_db
from llm_service import (
    LLMConfigurationError,
    LLMServiceError,
    generate_lead_summary,
)
from models import Lead
from schemas import LeadCreate, LeadResponse, PriorityLevel

load_dotenv(Path(__file__).resolve().parent / ".env")

_EMAIL_ADAPTER = TypeAdapter(EmailStr)
_URGENT_PATTERN = re.compile(r"\burgent\b", re.IGNORECASE)
_VALID_PRIORITIES = {"high": "High", "medium": "Medium", "low": "Low"}


def get_cors_origins() -> list[str]:
    """Build the allowed CORS origin list from environment variables."""
    default_origins = (
        "http://localhost:5173,"
        "http://127.0.0.1:5173,"
        "http://localhost:3000,"
        "http://127.0.0.1:3000"
    )
    raw = os.getenv("CORS_ORIGINS") or os.getenv("FRONTEND_URL") or default_origins
    origins = [item.strip().rstrip("/") for item in raw.split(",") if item.strip()]
    return origins or ["http://localhost:5173"]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Create database tables automatically and apply lightweight column migrations on startup."""
    Base.metadata.create_all(bind=engine)
    inspector = inspect(engine)
    existing_cols = {col["name"] for col in inspector.get_columns("leads")}
    if "ai_summary" not in existing_cols:
        with engine.begin() as conn:
            conn.execute(text("ALTER TABLE leads ADD COLUMN ai_summary TEXT"))
    yield


app = FastAPI(
    title="Smart Lead Qualification Dashboard API",
    description="REST API for capturing, scoring, prioritizing, and querying sales leads.",
    version="1.0.0",
    lifespan=lifespan,
)

_cors_regex = os.getenv("CORS_ORIGIN_REGEX", "").strip() or None

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_origin_regex=_cors_regex,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def is_valid_email(email: str) -> bool:
    """Validate email address format using Pydantic's EmailStr adapter."""
    try:
        _EMAIL_ADAPTER.validate_python(email)
        return True
    except ValidationError:
        return False


def calculate_lead_score(email: str, company: str, message: str) -> tuple[int, PriorityLevel]:
    """
    Calculate lead score and priority based on exact business rules:
    - Message contains the word "urgent": +30 points
    - Company name is provided: +20 points
    - Email is valid: +10 points
    Priority assignment:
    - Score >= 40: High
    - Score 20-39: Medium
    - Score < 20: Low
    """
    score = 0

    if _URGENT_PATTERN.search(message or ""):
        score += 30

    if company and company.strip():
        score += 20

    if is_valid_email(email):
        score += 10

    if score >= 40:
        priority: PriorityLevel = "High"
    elif score >= 20:
        priority = "Medium"
    else:
        priority = "Low"

    return score, priority


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError):
    """Return meaningful, frontend-friendly validation errors on HTTP 422."""
    errors = []
    for err in exc.errors():
        loc = [str(item) for item in err.get("loc", []) if item != "body"]
        field = ".".join(loc) if loc else "request"
        msg = err.get("msg", "Invalid value.")
        # Clean Pydantic's "Value error, " prefix for readability
        if msg.startswith("Value error, "):
            msg = msg[len("Value error, "):]
        errors.append({"field": field, "message": msg})

    summary = "; ".join(item["message"] for item in errors)
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={
            "detail": summary or "Validation failed.",
            "errors": errors,
        },
    )


@app.exception_handler(SQLAlchemyError)
async def sqlalchemy_exception_handler(_request: Request, _exc: SQLAlchemyError):
    """Handle unexpected database failures gracefully."""
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "A database error occurred while processing the request."},
    )


@app.get("/health", tags=["Health"])
@app.get("/api/health", tags=["Health"])
def health_check():
    """Health check endpoint for Render monitoring and frontend connectivity checks."""
    return {"status": "ok", "service": "smart-lead-qualification-api"}


@app.post(
    "/api/leads",
    response_model=LeadResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Leads"],
)
def create_lead(payload: LeadCreate, db: Session = Depends(get_db)):
    """Create a new lead, automatically score and prioritize it, and store in SQLite."""
    score, priority = calculate_lead_score(
        email=str(payload.email),
        company=payload.company or "",
        message=payload.message,
    )

    lead = Lead(
        name=payload.name,
        email=str(payload.email),
        company=payload.company or "",
        message=payload.message,
        score=score,
        priority=priority,
    )

    try:
        db.add(lead)
        db.commit()
        db.refresh(lead)
        return lead
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save lead to the database.",
        ) from exc


@app.get(
    "/api/leads",
    response_model=List[LeadResponse],
    status_code=status.HTTP_200_OK,
    tags=["Leads"],
)
def list_leads(
    priority: Optional[str] = Query(
        default=None,
        description="Filter leads by priority: High, Medium, or Low",
    ),
    search: Optional[str] = Query(
        default=None,
        description="Optional search filter matching name or email",
    ),
    db: Session = Depends(get_db),
):
    """Fetch leads from SQLite ordered newest first, with optional priority and search filtering."""
    query = db.query(Lead)

    if priority is not None and priority.strip() and priority.strip().lower() != "all":
        normalized = _VALID_PRIORITIES.get(priority.strip().lower())
        if not normalized:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid priority filter. Allowed values: High, Medium, Low, or All.",
            )
        query = query.filter(Lead.priority == normalized)

    if search is not None and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter((Lead.name.ilike(term)) | (Lead.email.ilike(term)))

    return query.order_by(desc(Lead.created_at), desc(Lead.id)).all()


@app.get(
    "/api/leads/{lead_id}",
    response_model=LeadResponse,
    status_code=status.HTTP_200_OK,
    tags=["Leads"],
)
def get_lead(lead_id: int, db: Session = Depends(get_db)):
    """Fetch a single lead by its ID."""
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Lead with ID {lead_id} was not found.",
        )
    return lead


@app.post(
    "/api/leads/{lead_id}/summary",
    response_model=LeadResponse,
    status_code=status.HTTP_200_OK,
    tags=["Leads"],
)
async def summarize_lead(lead_id: int, db: Session = Depends(get_db)):
    """Generate and persist a concise AI summary for a lead using the configured LLM API."""
    lead = db.query(Lead).filter(Lead.id == lead_id).first()
    if not lead:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Lead with ID {lead_id} was not found.",
        )

    try:
        summary = await generate_lead_summary(
            name=lead.name,
            email=lead.email,
            company=lead.company or "",
            message=lead.message,
            score=lead.score,
            priority=lead.priority,
        )
    except LLMConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except LLMServiceError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    try:
        lead.ai_summary = summary
        db.commit()
        db.refresh(lead)
        return lead
    except SQLAlchemyError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to save AI summary to the database.",
        ) from exc
