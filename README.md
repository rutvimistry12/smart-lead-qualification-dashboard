# 🚀 Smart Lead Qualification Dashboard

A full-stack lead management application that captures customer inquiries, automatically calculates lead scores, assigns priority levels, and provides an interactive dashboard with AI-powered lead summaries.

🔗 **Live Demo:** [Open Dashboard](https://smart-lead-qualification-dashboard.vercel.app)

📂 **GitHub Repository:** [View Source Code](https://github.com/rutvimistry12/smart-lead-qualification-dashboard)

📡 **Backend API:** [FastAPI Backend](https://smart-lead-qualification-api.onrender.com)

📘 **API Documentation:** [Swagger UI](https://smart-lead-qualification-api.onrender.com/docs)

---

## 📌 Project Overview

The Smart Lead Qualification Dashboard is designed to help businesses manage customer inquiries efficiently.

The application automatically evaluates incoming leads based on predefined scoring rules, categorizes them into High, Medium, and Low priority, and displays the results through a modern dashboard.

It also includes search, filtering, lead details, and AI-generated lead summaries.

## ✨ Key Features

- **Lead Management:** Add and manage customer inquiries.
- **Automatic Lead Scoring:** Calculate scores based on inquiry details.
- **Priority Classification:** Automatically categorize leads as High, Medium, or Low.
- **Dashboard Analytics:** Display total leads and priority-wise statistics.
- **Priority Filtering:** Filter leads based on their priority.
- **Search Functionality:** Search leads by name or email.
- **Lead Details:** View complete lead information and score breakdown.
- **AI Lead Summary:** Generate AI-powered summaries of customer inquiries.
- **Form Validation:** Validate required fields and email addresses.
- **Database Integration:** Persist lead information using PostgreSQL.

## 🧮 Lead Scoring Logic

The system automatically calculates lead scores using the following rules:

| Condition | Points |
|---|---:|
| Inquiry message contains "urgent" | +30 |
| Company name is provided | +20 |
| Valid email address | +10 |

### Priority Classification

| Score | Priority |
|---|---|
| 40 or above | 🔴 High |
| 20–39 | 🟠 Medium |
| Below 20 | 🟢 Low |

## 🛠️ Technology Stack

**Frontend**
- React.js
- JavaScript (ES6+)
- HTML5
- CSS3
- Axios
- Lucide React

**Backend**
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- Uvicorn

**Database**
- SQLite (Local Development)
- PostgreSQL (Production)
- Neon Database

**AI Integration**
- Google Gemini API
- AI-generated lead summaries

**Deployment & Tools**
- Git & GitHub
- Vercel (Frontend)
- Render (Backend)
- Neon (Database)
- VS Code

## 🏗️ Project Architecture

```text
smart-lead-qualification-dashboard/
│
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── llm_service.py
│   ├── test_main.py
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   └── index.css
│   └── package.json
│
├── render.yaml
├── .gitignore
└── README.md
```

## 🔌 API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Backend health check |
| POST | `/api/leads` | Create a new lead |
| GET | `/api/leads` | Retrieve all leads |
| GET | `/api/leads?priority=High` | Filter leads by priority |
| GET | `/api/leads?search=name` | Search leads |
| GET | `/api/leads/{id}` | Get lead details |
| POST | `/api/leads/{id}/summary` | Generate AI lead summary |

**API Documentation:** https://smart-lead-qualification-api.onrender.com/docs

## ⚙️ Local Installation & Setup

### Prerequisites

- Python 3.10+
- Node.js 18+
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/rutvimistry12/smart-lead-qualification-dashboard.git

cd smart-lead-qualification-dashboard
```

### 2. Backend Setup

```bash
cd backend

python -m venv .venv
```

Activate the virtual environment:

**Windows:**
```bash
.venv\Scripts\activate
```

**Linux / macOS:**
```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure your environment variables using the provided `.env.example` file.

Start the backend:

```bash
uvicorn main:app --reload
```

Backend URL:

```text
http://127.0.0.1:8000
```

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend

npm install
```

Configure the frontend environment variable:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

### 4. Run Backend Tests

```bash
cd backend

pytest -v
```

## ☁️ Deployment

The application is deployed using the following services:

| Component | Platform |
|---|---|
| Frontend | Vercel |
| Backend | Render |
| Database | Neon PostgreSQL |
| Source Code | GitHub |

### Live Deployment Links

- Frontend: https://smart-lead-qualification-dashboard.vercel.app
- Backend: https://smart-lead-qualification-api.onrender.com
- API Docs: https://smart-lead-qualification-api.onrender.com/docs

## 🔐 Environment Variables

**Backend:**

```env
DATABASE_URL=your_postgresql_connection_string
GEMINI_API_KEY=your_gemini_api_key
CORS_ORIGINS=https://smart-lead-qualification-dashboard.vercel.app
```

**Frontend:**

```env
VITE_API_BASE_URL=https://smart-lead-qualification-api.onrender.com
```

Never commit actual API keys, passwords, or database credentials to GitHub.

## 🎯 Project Objectives

- Simplify customer inquiry management.
- Automate lead qualification and prioritization.
- Improve visibility into potential customer inquiries.
- Provide a centralized dashboard for lead tracking.
- Demonstrate full-stack development and third-party AI API integration.

## 👩‍💻 Developer

**Rutvi Mistry**

Computer Engineering Graduate | Python | Full Stack Development | AI & ML

📌 GitHub: [rutvimistry12](https://github.com/rutvimistry12)

---

⭐ If you find this project interesting, feel free to explore the repository and try the live application.

**Built with React.js, Python FastAPI, PostgreSQL, and AI Integration.**
