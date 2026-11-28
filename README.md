<<<<<<< HEAD
# HireReady AI – Learn, Build, Practice & Get Hired

[![Python](https://img.shields.io/badge/Python-3.14%2B-blue.svg)](https://python.org/)
[![Flask](https://img.shields.io/badge/Flask-3.1%2B-black.svg)](https://flask.palletsprojects.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-PyMongo-brightgreen.svg)](https://www.mongodb.com/)
[![CI/CD Pipeline](https://github.com/Sanjivani-University-SET/2026-2027-SET-Hireready-Ai-Learn-Build/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/Sanjivani-University-SET/2026-2027-SET-Hireready-Ai-Learn-Build/actions)
[![License](https://img.shields.io/badge/License-ISC-purple.svg)](LICENSE)

## Problem Statement

HireReady AI is an AI-powered career learning and job preparation platform that helps students become industry-ready. It provides domain-specific learning paths, video lectures, quizzes, coding practice, projects, AI resume builder, and ATS resume checker, grammar checker, mock interviews, job eligibility analysis, AI career assistant, and job recommendations in one platform. The system tracks user progress and provides personalized learning recommendations to improve employability and placement success.

## Team Members

- Harsh Vilas Aher (PRN: 2125PCAM1004) — Team Lead
- Shrikar Sarjerao Bhorkade (PRN: 2125PCAM1023)
- Lalit Ramnath Shelke (PRN: 2125PCAM1052)
- Harshada Prashant Aglave (PRN: 2125PCAF1042)

## Guide

Mr Yogesh Modhe

## Department

MCA

## Academic Year

2026-2027

---

## Technology Stack

- **Backend:** Python 3.14+, Flask (Modular Blueprints Architecture)
- **Database:** MongoDB with PyMongo Driver (Native NoSQL aggregation)
- **Authentication:** JWT & Bcrypt salted password hashing, Role-Based Access Control (Student & Owner/Admin)
- **Frontend:** Semantic HTML5, Vanilla JavaScript (ES6+), Modern Responsive CSS
- **ATS & NLP Engine:** Deterministic 100-pt ATS Scoring, regex pattern tokenization, PyPDF & python-docx text extraction
- **AI Modules:** HireBot career coach, STAR interview evaluator, Code Runner sandbox
- **Testing:** Automated regression suites with Python `requests` & PyMongo

---

## Steps to Run the Project

### 1. Prerequisites
- Python 3.10+ (Tested on Python 3.14)
- MongoDB Community Server (Running on `localhost:27017`)

### 2. Setup Virtual Environment & Install Dependencies
```bash
python -m venv venv
# On Windows:
.\venv\Scripts\activate
# On Linux/macOS:
source venv/bin/activate

pip install -r requirements.txt
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Ensure `MONGO_URI` points to your local MongoDB instance (`mongodb://127.0.0.1:27017/hireready`).

### 4. Run the Platform
```bash
python app.py
```
Open your browser to: **`http://localhost:5000`**

### 5. Run Verification Tests
```bash
python tests/test_e2e.py
python tests/test_assessments.py
python tests/test_student_profile_courses.py
```

---

## 1. Project Architecture

The project has been organized into a clean, simple, and beginner-friendly structure:

```text
hireready/
│
├── app.py                      # Main Flask application & static file server
├── config.py                   # PyMongo database connection & configuration
├── requirements.txt            # Python dependencies
├── .env.example                # Template environment variables
│
├── routes/                     # Clean Flask Blueprints
│   ├── auth_routes.py          # /api/auth (register, login, owner-login, logout, me)
│   ├── admin_routes.py         # /api/admin (stats, students, student status, login history)
│   ├── course_routes.py        # /api/courses & /api/enrollments
│   ├── material_routes.py      # /api/materials (upload, download, toggle, delete)
│   ├── profile_routes.py       # /api/profile (get, update, avatar upload)
│   ├── ats_routes.py           # /api/ats (upload & analyze, latest, history)
│   ├── test_routes.py          # /api/tests (schedule, submit, results)
│   └── ai_routes.py            # /api/ai (HireBot chat, interview evaluate, code runner)
│
├── services/                   # Pure Python Business Logic & Processing
│   ├── auth_service.py         # Registration, password hashing (bcrypt), session handling
│   ├── ats_service.py          # Deterministic 100-pt ATS scoring & text parsing (PDF/DOCX)
│   ├── course_service.py       # Courses lifecycle, modules, student enrollment
│   ├── material_service.py     # Study material upload, download counter, course association
│   ├── admin_service.py        # Live MongoDB KPI aggregation & candidate approval
│   ├── test_service.py         # Technical assessment engine & automated grading
│   └── ai_service.py           # AI Career Coach chatbot & interview evaluator
│
├── tests/                      # Automated Verification Tests
│   ├── test_e2e.py             # Complete test suite for all features
│   ├── test_assessments.py     # Assessment scheduling & submission verification
│   └── test_student_profile_courses.py # Student profile & enrolled courses verification
│
├── uploads/                    # Media & file storage
│   ├── avatars/                # Student & admin profile pictures
│   ├── materials/              # Course study guides & lecture PDFs
│   └── resumes/                # Uploaded resumes for ATS scanning
│
├── frontend/                   # Client presentation layer (HTML & CSS, minimal JS)
│   ├── index.html              # Portal homepage & role router
│   ├── pages/                  # Role & feature views
│   │   ├── login.html          # Student sign-in
│   │   ├── register.html       # Candidate registration
│   │   ├── owner-login.html    # Dedicated platform owner sign-in
│   │   ├── student-dashboard.html # Student learning cockpit & progress tracker
│   │   ├── owner-dashboard.html   # Owner command center with real MongoDB KPIs
│   │   ├── courses.html        # Course catalog & syllabus modal
│   │   ├── course-management.html # Owner CMS (create, edit, publish, delete courses)
│   │   ├── students.html       # Candidate directory & registration status approval
│   │   ├── materials.html      # Owner study material upload manager
│   │   ├── study-materials.html # Student study material download hub
│   │   ├── profile.html        # Student profile settings & avatar upload
│   │   ├── resume-builder.html # 12-template WYSIWYG resume builder & PDF exporter
│   │   ├── mock-interview.html # AI video mock interview simulator & HireBot chat
│   │   ├── mock-tests.html     # Timed technical screening quizzes
│   │   ├── code-editor.html    # Online code editor & playground
│   │   └── login-history.html  # Authentication audit trail
│   ├── css/                    # Modular stylesheets
│   └── js/                     # Minimal essential client scripts
│
└── docs/                       # Documentation
    ├── SETUP.md
    ├── API.md
    └── DATABASE.md
```

---

## 2. Platform Features

1. **Student Registration & Login**: Validated via Python Flask, hashed with `bcrypt`, saved in MongoDB `users` collection, creates `loginevents` and `activitylogs`.
2. **Admin/Owner Login**: Dedicated `/api/auth/owner-login` validating single configured owner email & password hash.
3. **Separate Student & Admin Dashboards**: Student cockpit displays real enrollments, study streaks, and progress; Admin dashboard displays real MongoDB aggregated KPIs.
4. **Admin Student Management**: Filter students by search term and status (`active`, `suspended`, `inactive`), view enrollment counts and online status.
5. **Student Registration Approval**: Admin can toggle student account status directly with one click between `active` and `suspended`.
6. **Course Management (CMS)**: Owner can create, edit, delete courses and toggle `isPublished` visibility.
7. **Course Enrollment**: Students enroll in courses with 1 click; progress tracked from 0% to 100% with completed lesson IDs stored in MongoDB.
8. **Study Material Upload & Download**: Owner uploads lecture slides and cheat sheets (stored in `uploads/materials/`); students download with real download counters.
9. **Student Profile & Profile Picture Upload**: Edit phone, location, bio, target role, technical skills; upload avatar image handled by Python file upload.
10. **Resume Builder**: Live form-to-paper synchronization, 12 template styles, and vector PDF download.
11. **Actual ATS Resume Scoring in Python**: 100-point deterministic engine evaluating contact info (15 pts), section headings (15 pts), technical skills extraction (25 pts), experience action verbs & metrics (15 pts), education (10 pts), projects (10 pts), and formatting (10 pts).
12. **Resume Upload & Analysis**: Upload PDF or Word (.docx) document, parse text with `pypdf`/`python-docx`, run ATS analysis, and store record in `resumeanalyses`.
13. **Mock Interviews**: Webcam simulation with STAR framework questions and Python backend answer evaluation.
14. **Online Tests & Technical Assessments**: Scheduled assessments, question builder, real-time timer, server-side grading, and submissions leaderboard.
15. **AI Chatbot (HireBot)**: Interactive career advisor handling resume questions, salary negotiation, and interview strategies via Python backend.
16. **Code Editor & Compiler**: Interactive code editor with multi-language starter templates and local Python backend sandbox execution.
17. **Student Progress Tracking**: Dynamic completion calculation, XP progression, and activity auditing.

---

## 3. Default Credentials & Access

| Role | Email | Password | Gateway |
| :--- | :--- | :--- | :--- |
| **Owner / Admin** | `bhorkadeshrikar154@gmail.com` | `Vedshrii@15` | [http://localhost:5000/owner](http://localhost:5000/owner) |
| **New Student** | *(Self-register)* | *(Your chosen password)* | [http://localhost:5000/pages/register.html](http://localhost:5000/pages/register.html) |
| **Existing Student** | `student.demo@hireready.ai` | `Student123!` | [http://localhost:5000/pages/login.html](http://localhost:5000/pages/login.html) |

---

## 4. Automated CI/CD Pipeline

The project features a full **GitHub Actions CI/CD Pipeline** (`.github/workflows/ci-cd.yml`):

1. **Continuous Integration (CI):**
   - Automatically spins up an isolated **MongoDB 7.0 container** service in GitHub Actions.
   - Installs dependencies from `requirements.txt`.
   - Runs Python syntax validation and bytecode compilation checks.
   - Launches the HireReady platform and executes end-to-end regression suites:
     - `tests/test_e2e.py` (All 17 Features)
     - `tests/test_assessments.py` (Screening & Grading Engine)
     - `tests/test_student_profile_courses.py` (Profile, CMS, & UI Modals)
2. **Continuous Deployment (CD):**
   - Triggers production deployment to cloud hosting (Render / Railway) automatically on every push to the `main` branch once all CI checks pass.

=======
# HireReady
This is my final year project
>>>>>>> 0e8726c4989db7cb51c92e57c9ae757880bab76a
