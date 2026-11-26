# HireReady Platform - Complete Setup Guide

This guide details the step-by-step instructions to set up, configure, seed, and run the HireReady Full-Stack Platform locally on Windows.

---

## 1. Prerequisites

Ensure you have the following installed on your machine:
* **Node.js**: v18.0.0 or higher (`node -v`)
* **MongoDB Community Server**: Running locally on port `27017`
* **MongoDB Compass** (Optional, recommended for inspecting database collections)
* **Web Browser**: Chrome, Edge, or Firefox

Verify MongoDB service on Windows PowerShell:
```powershell
Get-Service *mongo*,*Mongo*
```
If not running:
```powershell
Start-Service MongoDB
```

---

## 2. Directory Layout

The project follows a clean, decoupled architecture:
* `frontend/`: Pure HTML5, CSS3, and Vanilla JavaScript (No heavy frameworks or build steps required).
* `backend/`: Node.js, Express.js, Mongoose, bcrypt, and JWT.
* `docs/`: System documentation (Setup, API Endpoints, Database Schema).

---

## 3. Backend Configuration

1. Navigate to the backend directory:
```powershell
cd C:\Users\hp\OneDrive\Desktop\hireready1\backend
```

2. Review the environment configuration in `.env` (or copy from `.env.example`):
```env
MONGO_URI=mongodb://127.0.0.1:27017/hireready
PORT=5000
FRONTEND_URL=http://localhost:5000
NODE_ENV=development
JWT_SECRET=hireready_super_secure_jwt_secret_key_2026_production
OWNER_NAME=HireReady Owner
OWNER_EMAIL=bhorkadeshrikar154@gmail.com
OWNER_PASSWORD_HASH=$2b$10$a0xfSh3VmYYOhYPqrFmHJeMyUDw7CHkY2lVbWx/yBD6zD/wObNTkW
```

---

## 4. Install Dependencies

Install required backend packages:
```powershell
npm install
```

Installed packages include:
* `express`: Fast, unopinionated web framework.
* `mongoose`: MongoDB object modeling.
* `bcrypt`: Secure password hashing.
* `jsonwebtoken`: Secure JWT session handling.
* `cookie-parser`: HttpOnly cookie parsing.
* `cors`: Cross-Origin Resource Sharing.
* `dotenv`: Environment variable loader.

---

## 5. Seed the Single Owner & Starter LMS Courses

Run the protected database seed script:
```powershell
npm run seed
```
Or directly:
```powershell
node scripts/createOwner.js
```

This script performs the following actions:
1. Connects to `mongodb://127.0.0.1:27017/hireready`.
2. Verifies and ensures exactly **one single Owner account** exists in MongoDB.
3. Synchronizes the owner password hash directly from `OWNER_PASSWORD_HASH`.
4. Populates the `courses` collection with high-impact starter masterclasses if empty.
5. Records the initial platform setup in `ActivityLog`.

Configured Owner Account:
* **Email**: `bhorkadeshrikar154@gmail.com`
* **Hash**: Stored in `OWNER_PASSWORD_HASH` environment variable.
* **Portal**: Accessible via `/pages/owner-login.html` or `/owner`.

---

## 6. Start the Server

Start the application:
```powershell
npm start
```
For hot-reloading during development:
```powershell
npm run dev
```

The Express server serves both the REST API and the static `frontend/` directory.

Open your browser to:
**`http://localhost:5000`**

---

## 7. Testing User Accounts

* **Owner Dashboard**: Sign in at `http://localhost:5000/pages/login.html` using the Owner credentials.
* **Student Registration**: Create a new student account at `http://localhost:5000/pages/register.html`.
* **Quick Demo Sign-In**: Use the 1-Click Fast Sign-In buttons on the Login page for instant demo testing.
