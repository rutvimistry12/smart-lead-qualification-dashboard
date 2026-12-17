# Smart Lead Qualification Dashboard

A full-stack CRM-style **Smart Lead Qualification Dashboard** built with **React.js**, **Python FastAPI**, and **SQLAlchemy** (supporting **SQLite** locally and **Neon PostgreSQL** in production). It captures incoming customer leads, validates inputs, automatically scores and prioritizes inquiries, persists records, and optionally generates AI-powered sales summaries via an LLM API.

---

## Project Overview

Sales and customer success teams receive inquiries of varying urgency and business value. This application streamlines lead intake by:

1. Validating customer inquiry forms on both frontend and backend.
2. Automatically calculating a qualification **score** and **priority** tier on submission.
3. Storing leads persistently in **SQLite** (local development) or **Neon PostgreSQL** (production).
4. Providing real-time summary cards, backend-driven priority filtering, instant search, score breakdown inspection, and on-demand AI lead summaries.

---

## Technology Stack

### Frontend
- **React 18** + **Vite**
- **JavaScript (ES6+)**, **HTML5**, **CSS3**
- **Axios** (configured via `VITE_API_BASE_URL`)
- **Lucide React** icons

### Backend
- **Python 3** & **FastAPI**
- **SQLAlchemy 2.0** ORM + **Psycopg 3** (`psycopg[binary]`)
- **Pydantic v2** (with `email-validator`)
- **Uvicorn** ASGI server
- **HTTPX** & **python-dotenv**
- **Pytest** for automated API & scoring tests

### Database & Hosting
- **Local Development**: SQLite (`backend/leads.db`)
- **Production Database**: Neon PostgreSQL (`DATABASE_URL`)
- **Backend Hosting**: Render (`backend` root directory)
- **Frontend Hosting**: Vercel (`frontend` root directory)

---

## Features

- **Automatic Lead Scoring & Prioritization**:
  - Inquiry message contains the word `"urgent"` (case-insensitive): **+30 points**
  - Company name is provided: **+20 points**
  - Valid email address: **+10 points**
  - **Priority Thresholds**:
    - Score `>= 40`: **High** (Red badge)
    - Score `20–39`: **Medium** (Orange/Yellow badge)
    - Score `< 20`: **Low** (Green badge)
- **Live Qualification Preview**: Real-time estimated score & rule indicator chips in the submission form.
- **Dynamic Statistics Cards**: Live totals and pipeline percentages for Total, High, Medium, and Low priority leads computed from API data.
- **Backend-Powered Priority Filter & Search**: Filter by `All`, `High`, `Medium`, or `Low` via `GET /api/leads?priority=...` and search dynamically by name or email.
- **Lead Details Modal & AI Summary**: Click any lead row or **View** to inspect full inquiry details, score breakdown, and generate an LLM-powered sales summary (`POST /api/leads/{id}/summary`).
- **Production-Ready Health & CORS**: `GET /health` and `GET /api/health` endpoints plus environment-driven `CORS_ORIGINS`.

---

## Screenshots

> Add screenshots of your live deployment here after publishing to Vercel:
> - **Dashboard Overview** (`docs/screenshots/dashboard.png`) — Stats cards, submission form, and qualified leads table.
> - **Lead Details & AI Summary Modal** (`docs/screenshots/lead-modal.png`) — Score breakdown and LLM summary card.

---

## Project Structure

```text
smart-lead-qualification-dashboard/
├── backend/
│   ├── main.py             # FastAPI app, CORS, scoring engine, REST endpoints, migrations
│   ├── database.py         # SQLAlchemy engine (SQLite local / PostgreSQL production)
│   ├── models.py           # Lead ORM table definition
│   ├── schemas.py          # Pydantic validation and serialization schemas
│   ├── llm_service.py      # Gemini / OpenAI API client for AI lead summaries
│   ├── test_main.py        # Automated FastAPI & scoring test suite
│   ├── requirements.txt    # Python dependencies
│   └── .env.example        # Backend environment variable template
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Header.jsx
│   │   │   ├── StatsCards.jsx
│   │   │   ├── LeadForm.jsx
│   │   │   ├── LeadsTable.jsx
│   │   │   └── LeadDetailModal.jsx
│   │   ├── pages/
│   │   │   └── Dashboard.jsx
│   │   ├── services/
│   │   │   └── api.js      # Axios client using VITE_API_BASE_URL
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── vercel.json         # Vercel SPA rewrite configuration
│   └── .env.example        # Frontend environment variable template
├── render.yaml             # Render backend deployment blueprint
├── .gitignore
└── README.md
```

---

## Local Installation & Setup

### Prerequisites
- **Python 3.10+**
- **Node.js 18+** and **npm**

### 1. Backend Setup

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:
- **Windows (PowerShell)**: `.\.venv\Scripts\Activate.ps1`
- **macOS / Linux**: `source .venv/bin/activate`

Install dependencies and configure environment variables:
```bash
pip install -r requirements.txt
cp .env.example .env
```

Start the FastAPI backend (uses SQLite `backend/leads.db` automatically when `DATABASE_URL` is blank):
```bash
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

- API base URL: `http://127.0.0.1:8000`
- Swagger UI: `http://127.0.0.1:8000/docs`

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

- Dashboard URL: `http://localhost:5173`

### 3. Run Backend Tests

```bash
cd backend
pytest -v
```

---

## API Endpoint Documentation

### `GET /health` & `GET /api/health`
Health check endpoints for Render uptime monitoring and frontend API connectivity.

### `POST /api/leads`
Creates a lead, validates required fields and email format, calculates score and priority, and saves to the database. Returns `201 Created` or `422 Unprocessable Entity` on validation errors.

### `GET /api/leads`
Returns all leads ordered newest first. Supports `?priority=High|Medium|Low|All` and `?search=...`. Returns `400 Bad Request` on invalid priority filters.

### `GET /api/leads/{lead_id}`
Returns a single lead by ID, or `404 Not Found`.

### `POST /api/leads/{lead_id}/summary`
Generates and persists a concise 2–3 sentence AI lead summary using `GEMINI_API_KEY` or `OPENAI_API_KEY`. Returns `503 Service Unavailable` if no LLM key is set.

---

## GitHub Setup Commands

Run these commands inside the project root (`smart-lead-dashboard/`):

```bash
git init
git add .
git status
git commit -m "Initial commit: Smart Lead Qualification Dashboard"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/smart-lead-qualification-dashboard.git
git push -u origin main
```

> Verify `.env`, `backend/.venv/`, `frontend/node_modules/`, `frontend/dist/`, and `*.db` do **not** appear in `git status`.

---

## Production Deployment Guide

### 1. Database — Neon PostgreSQL
1. Create a free project at [neon.tech](https://neon.tech).
2. Copy the PostgreSQL connection string (`postgresql://user:pass@ep-....neon.tech/neondb?sslmode=require`).

### 2. Backend — Render
1. Create a new **Web Service** on [render.com](https://render.com) connected to your `smart-lead-qualification-dashboard` GitHub repo.
2. Configure:
   - **Root Directory**: `backend`
   - **Runtime**: `Python`
   - **Build Command**: `pip install -r requirements.txt`
   - **Start Command**: `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Health Check Path**: `/health`
3. Add Environment Variables on Render:
   - `DATABASE_URL` = your Neon PostgreSQL URL
   - `GEMINI_API_KEY` = your Gemini API key (or `OPENAI_API_KEY`)
   - `CORS_ORIGINS` = `https://<your-vercel-app>.vercel.app` (update after Vercel deploys)
   - `CORS_ORIGIN_REGEX` = `https://.*\.vercel\.app` (optional, for preview deployments)

### 3. Frontend — Vercel
1. Import your `smart-lead-qualification-dashboard` GitHub repo on [vercel.com](https://vercel.com).
2. Configure:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
3. Add Environment Variable on Vercel:
   - `VITE_API_BASE_URL` = `https://<your-render-service>.onrender.com`
4. Deploy, copy your live Vercel URL, and ensure `CORS_ORIGINS` on Render includes that exact URL (no trailing slash).
