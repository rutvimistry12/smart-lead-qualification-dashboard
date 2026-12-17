import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def normalize_database_url(raw_url: str | None) -> str:
    """
    Resolve the database URL:
    - Defaults to local SQLite (backend/leads.db) when DATABASE_URL is unset.
    - Normalizes postgres:// or postgresql:// URLs (such as Neon PostgreSQL)
      to use the psycopg v3 driver (postgresql+psycopg://).
    """
    if not raw_url or not raw_url.strip():
        return f"sqlite:///{BASE_DIR / 'leads.db'}"

    url = raw_url.strip()
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://"):]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://"):]
    return url


DATABASE_URL = normalize_database_url(os.getenv("DATABASE_URL"))

engine_kwargs = {}
if DATABASE_URL.startswith("sqlite"):
    engine_kwargs["connect_args"] = {"check_same_thread": False}
else:
    # pool_pre_ping keeps serverless PostgreSQL (e.g. Neon) connections healthy across idle sleeps
    engine_kwargs["pool_pre_ping"] = True
    engine_kwargs["pool_recycle"] = 300

engine = create_engine(DATABASE_URL, **engine_kwargs)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """Yield a SQLAlchemy database session and close it after the request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
