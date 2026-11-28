import os
import sys
from datetime import datetime
from bson import ObjectId
from dotenv import load_dotenv
from pymongo import MongoClient

# Configure stdout and stderr to handle UTF-8 safely on Windows consoles
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

# Load environment variables from .env file
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(BASE_DIR, ".env"))

# Application Settings
PORT = int(os.getenv("PORT", 5000))
SECRET_KEY = os.getenv("SECRET_KEY", "hireready_default_super_secret_key_2026")
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5000")

# Groq AI Configuration
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile").strip()

# Database Configuration
MONGO_URI = os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017/hireready")
client = MongoClient(MONGO_URI)
db = client.get_default_database("hireready")

# Database Collections
users_col = db["users"]
courses_col = db["courses"]
enrollments_col = db["enrollments"]
materials_col = db["studymaterials"]
logins_col = db["loginevents"]
activities_col = db["activitylogs"]
resumes_col = db["resumeanalyses"]
tests_col = db["tests"]
test_submissions_col = db["test_submissions"]

# Storage Paths
UPLOAD_DIR = os.path.join(BASE_DIR, "uploads")
AVATAR_DIR = os.path.join(UPLOAD_DIR, "avatars")
MATERIAL_DIR = os.path.join(UPLOAD_DIR, "materials")
RESUME_DIR = os.path.join(UPLOAD_DIR, "resumes")
FRONTEND_DIR = os.path.join(BASE_DIR, "frontend")

for folder in [UPLOAD_DIR, AVATAR_DIR, MATERIAL_DIR, RESUME_DIR]:
    os.makedirs(folder, exist_ok=True)

# Owner / Admin Configuration
OWNER_NAME = os.getenv("OWNER_NAME", "Shrikar Bhorkade")
OWNER_EMAIL = os.getenv("OWNER_EMAIL", "bhorkadeshrikar154@gmail.com").lower().strip()
OWNER_PASSWORD_HASH = os.getenv("OWNER_PASSWORD_HASH", "")


def serialize_doc(doc):
    """
    Recursively converts MongoDB ObjectId and datetime to string/ISO strings
    so that documents can be safely returned in jsonify responses.
    """
    if doc is None:
        return None
    if isinstance(doc, list):
        return [serialize_doc(item) for item in doc]
    if isinstance(doc, dict):
        clean = {}
        for k, v in doc.items():
            if k == "password":
                continue  # Never leak password hash to client
            if isinstance(v, ObjectId):
                clean[k] = str(v)
            elif isinstance(v, datetime):
                clean[k] = v.isoformat()
            elif isinstance(v, (dict, list)):
                clean[k] = serialize_doc(v)
            else:
                clean[k] = v
        # Ensure _id is also accessible as id if helpful
        if "_id" in clean and "id" not in clean:
            clean["id"] = clean["_id"]
        return clean
    if isinstance(doc, ObjectId):
        return str(doc)
    if isinstance(doc, datetime):
        return doc.isoformat()
    return doc


def ensure_single_owner():
    """
    Ensures exactly one Owner account exists in MongoDB and matches configured env vars.
    Demotes any other accounts that have owner role to student.
    """
    try:
        if not OWNER_EMAIL or not OWNER_PASSWORD_HASH:
            print("[WARN] OWNER_EMAIL or OWNER_PASSWORD_HASH not configured in environment.")
            return

        # 1. Demote any other unauthorized owners
        demoted = users_col.update_many(
            {"email": {"$ne": OWNER_EMAIL}, "role": "owner"},
            {"$set": {"role": "student"}}
        )
        if demoted.modified_count > 0:
            print(f"[AUTH] Demoted {demoted.modified_count} unauthorized account(s) to 'student' role.")

        # 2. Check if configured owner exists
        owner = users_col.find_one({"email": OWNER_EMAIL})
        if not owner:
            new_owner = {
                "name": OWNER_NAME,
                "email": OWNER_EMAIL,
                "password": OWNER_PASSWORD_HASH,
                "role": "owner",
                "targetRole": "Platform Owner & Administrator",
                "status": "active",
                "skills": ["System Architecture", "Curriculum Design", "Team Leadership", "Full-Stack Dev"],
                "bio": "HireReady Platform Administrator & Lead Technical Architect.",
                "level": "Level 10 - Platform Owner",
                "phone": "+1 (555) 900-1122",
                "location": "San Francisco, CA",
                "avatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80",
                "streak": 1,
                "xp": 100,
                "atsScore": 85,
                "lastLogin": datetime.utcnow(),
                "lastActivity": datetime.utcnow(),
                "loginCount": 1,
                "createdAt": datetime.utcnow(),
                "updatedAt": datetime.utcnow()
            }
            users_col.insert_one(new_owner)
            print(f"[AUTH] Single Owner account auto-initialized for: {OWNER_EMAIL}")
        else:
            updates = {}
            if owner.get("name") != OWNER_NAME:
                updates["name"] = OWNER_NAME
            if owner.get("role") != "owner":
                updates["role"] = "owner"
            if owner.get("password") != OWNER_PASSWORD_HASH:
                updates["password"] = OWNER_PASSWORD_HASH
            if owner.get("status") != "active":
                updates["status"] = "active"
            if updates:
                updates["updatedAt"] = datetime.utcnow()
                users_col.update_one({"_id": owner["_id"]}, {"$set": updates})
                print(f"[AUTH] Single Owner synchronized for: {OWNER_EMAIL}")
    except Exception as e:
        print(f"[ERROR] Error ensuring single owner: {e}")
