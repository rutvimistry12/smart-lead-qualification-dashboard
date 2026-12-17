import asyncio
from pathlib import Path
import httpx
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from database import Base, get_db, normalize_database_url
from main import app, calculate_lead_score


def _make_test_db(tmp_path: Path):
    db_file = tmp_path / "test_leads.db"
    engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)
    return engine, TestingSessionLocal


@pytest.fixture()
def api_request(tmp_path: Path):
    engine, TestingSessionLocal = _make_test_db(tmp_path)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    async def _request(method: str, url: str, **kwargs) -> httpx.Response:
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as client:
            return await client.request(method, url, **kwargs)

    def _run(method: str, url: str, **kwargs) -> httpx.Response:
        return asyncio.run(_request(method, url, **kwargs))

    yield _run, engine, TestingSessionLocal
    app.dependency_overrides.clear()
    engine.dispose()


def test_scoring_helper_rules():
    assert calculate_lead_score("a@b.com", "Acme", "This is urgent!") == (60, "High")
    assert calculate_lead_score("a@b.com", "", "URGENT follow-up") == (40, "High")
    assert calculate_lead_score("a@b.com", "Acme", "Need pricing") == (30, "Medium")
    assert calculate_lead_score("a@b.com", "", "Just looking") == (10, "Low")
    assert calculate_lead_score("a@b.com", "", "insurgent topic") == (10, "Low")


def test_health_check(api_request):
    req, _, _ = api_request
    for path in ("/health", "/api/health"):
        res = req("GET", path)
        assert res.status_code == 200
        assert res.json()["status"] == "ok"


def test_normalize_database_url():
    assert normalize_database_url(None).startswith("sqlite:///")
    assert normalize_database_url("  ").startswith("sqlite:///")
    assert (
        normalize_database_url("postgres://user:pass@ep-123.neon.tech/neondb?sslmode=require")
        == "postgresql+psycopg://user:pass@ep-123.neon.tech/neondb?sslmode=require"
    )
    assert (
        normalize_database_url("postgresql://user:pass@ep-123.neon.tech/neondb?sslmode=require")
        == "postgresql+psycopg://user:pass@ep-123.neon.tech/neondb?sslmode=require"
    )


def test_create_lead_scoring_and_persistence(api_request):
    req, engine, _ = api_request

    high_res = req(
        "POST",
        "/api/leads",
        json={
            "name": "Alice Johnson",
            "email": "alice@acme.com",
            "company": "Acme Corp",
            "message": "Need an URGENT quote for enterprise onboarding.",
        },
    )
    assert high_res.status_code == 201
    high_data = high_res.json()
    assert high_data["score"] == 60
    assert high_data["priority"] == "High"

    high_boundary = req(
        "POST",
        "/api/leads",
        json={
            "name": "Bob Smith",
            "email": "bob@example.com",
            "company": "",
            "message": "Urgent request to review pricing tiers.",
        },
    )
    assert high_boundary.status_code == 201
    assert high_boundary.json()["score"] == 40
    assert high_boundary.json()["priority"] == "High"

    med_res = req(
        "POST",
        "/api/leads",
        json={
            "name": "Carol Lee",
            "email": "carol@globex.io",
            "company": "Globex",
            "message": "Interested in a product demo next month.",
        },
    )
    assert med_res.status_code == 201
    assert med_res.json()["score"] == 30
    assert med_res.json()["priority"] == "Medium"

    low_res = req(
        "POST",
        "/api/leads",
        json={
            "name": "Dave Kim",
            "email": "dave@personal.net",
            "company": "",
            "message": "Just browsing your documentation.",
        },
    )
    assert low_res.status_code == 201
    assert low_res.json()["score"] == 10
    assert low_res.json()["priority"] == "Low"

    engine.dispose()
    all_res = req("GET", "/api/leads")
    assert all_res.status_code == 200
    assert len(all_res.json()) == 4


def test_validation_errors(api_request):
    req, _, _ = api_request
    res = req(
        "POST",
        "/api/leads",
        json={
            "name": "   ",
            "email": "not-an-email",
            "company": "Test Co",
            "message": "",
        },
    )
    assert res.status_code == 422
    body = res.json()
    assert "detail" in body
    assert len(body["errors"]) >= 3


def test_priority_search_and_detail_endpoints(api_request):
    req, _, _ = api_request
    created = req(
        "POST",
        "/api/leads",
        json={
            "name": "High Lead",
            "email": "high@corp.com",
            "company": "High Corp",
            "message": "This is urgent please reply.",
        },
    ).json()
    req(
        "POST",
        "/api/leads",
        json={
            "name": "Medium Lead",
            "email": "med@corp.com",
            "company": "Med Corp",
            "message": "Looking for product info.",
        },
    )
    req(
        "POST",
        "/api/leads",
        json={
            "name": "Low Lead",
            "email": "low@mail.com",
            "company": "",
            "message": "General inquiry about features.",
        },
    )

    assert len(req("GET", "/api/leads").json()) == 3
    high_list = req("GET", "/api/leads?priority=High").json()
    assert len(high_list) == 1
    assert high_list[0]["name"] == "High Lead"

    med_list = req("GET", "/api/leads?priority=Medium").json()
    assert len(med_list) == 1
    assert med_list[0]["name"] == "Medium Lead"

    low_list = req("GET", "/api/leads?priority=Low").json()
    assert len(low_list) == 1
    assert low_list[0]["name"] == "Low Lead"

    search_list = req("GET", "/api/leads?search=med@corp").json()
    assert len(search_list) == 1
    assert search_list[0]["name"] == "Medium Lead"

    detail_res = req("GET", f"/api/leads/{created['id']}")
    assert detail_res.status_code == 200
    assert detail_res.json()["email"] == "high@corp.com"

    assert req("GET", "/api/leads/99999").status_code == 404
    assert req("GET", "/api/leads?priority=Critical").status_code == 400


def test_ai_summary_endpoint(api_request, monkeypatch):
    req, _, _ = api_request
    created = req(
        "POST",
        "/api/leads",
        json={
            "name": "Dana White",
            "email": "dana@enterprise.com",
            "company": "Enterprise Inc",
            "message": "Urgent migration for 200 seats before Q1.",
        },
    ).json()

    # Missing lead returns 404
    assert req("POST", "/api/leads/99999/summary").status_code == 404

    # Without API keys, returns 503 with clear instructions
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.delenv("OPENAI_API_KEY", raising=False)
    missing_key_res = req("POST", f"/api/leads/{created['id']}/summary")
    assert missing_key_res.status_code == 503
    assert "GEMINI_API_KEY" in missing_key_res.json()["detail"]

    # With mocked LLM service, generates and persists summary in SQLite
    async def fake_generate(**_kwargs):
        return "Enterprise Inc needs an urgent 200-seat migration before Q1. Schedule an immediate discovery call."

    monkeypatch.setattr("main.generate_lead_summary", fake_generate)
    summary_res = req("POST", f"/api/leads/{created['id']}/summary")
    assert summary_res.status_code == 200
    assert summary_res.json()["ai_summary"].startswith("Enterprise Inc needs an urgent")

    # Verify persisted on subsequent GET
    fetched = req("GET", f"/api/leads/{created['id']}").json()
    assert fetched["ai_summary"] == summary_res.json()["ai_summary"]
