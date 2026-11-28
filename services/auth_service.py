import re
from datetime import datetime
from bson import ObjectId
import bcrypt
from flask import session

from config import (
    users_col,
    logins_col,
    activities_col,
    OWNER_EMAIL,
    OWNER_PASSWORD_HASH,
    serialize_doc
)


def hash_password(plain_password: str) -> str:
    """Hashes a password using bcrypt (10 rounds)."""
    salt = bcrypt.gensalt(rounds=10)
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")


def check_password(plain_password: str, hashed_password: str) -> bool:
    """Verifies a plain password against a bcrypt hash."""
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False


def record_activity(user: dict, action: str, details: str, entity_type: str = "User", entity_id: str = None, ip_address: str = "127.0.0.1"):
    """Inserts a structured system activity log into MongoDB."""
    try:
        log_entry = {
            "user": user.get("_id") if isinstance(user.get("_id"), ObjectId) else ObjectId(user.get("_id")),
            "userName": user.get("name", "User"),
            "userRole": user.get("role", "student"),
            "action": action,
            "details": details,
            "entityType": entity_type,
            "entityId": entity_id or str(user.get("_id")),
            "ipAddress": ip_address or "127.0.0.1",
            "createdAt": datetime.utcnow()
        }
        activities_col.insert_one(log_entry)
    except Exception as e:
        print(f"Failed to record activity log: {e}")


def record_login_event(email: str, name: str, role: str, status: str, ip_address: str, user_agent: str, user_id=None):
    """Inserts a login audit record into MongoDB."""
    try:
        event = {
            "user": ObjectId(user_id) if user_id else None,
            "email": email.lower().strip(),
            "name": name,
            "role": role,
            "ipAddress": ip_address or "127.0.0.1",
            "userAgent": user_agent or "Browser",
            "status": status,
            "loginAt": datetime.utcnow()
        }
        res = logins_col.insert_one(event)
        return res.inserted_id
    except Exception as e:
        print(f"Failed to record login event: {e}")
        return None


def register_student(name: str, email: str, password: str, target_role: str = "Software Engineer", ip_address: str = "127.0.0.1", user_agent: str = "Browser") -> dict:
    """Registers a new student account in MongoDB."""
    normalized_email = (email or "").lower().strip()
    clean_name = (name or "").strip()

    if not clean_name:
        raise ValueError("Full name is required.")
    if not normalized_email or not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", normalized_email):
        raise ValueError("Please provide a valid email address.")
    if not password or len(password) < 6:
        raise ValueError("Password must be at least 6 characters long.")

    # Guard: Cannot register as owner
    if normalized_email == OWNER_EMAIL:
        raise ValueError("This email is reserved for platform administration and cannot be registered as a student account.")

    # Check existing user
    if users_col.find_one({"email": normalized_email}):
        raise ValueError("An account with this email address already exists.")

    hashed_pw = hash_password(password)

    new_student = {
        "name": clean_name,
        "email": normalized_email,
        "password": hashed_pw,
        "role": "student",
        "targetRole": target_role or "Software Engineer",
        "phone": "",
        "location": "",
        "bio": "",
        "skills": [target_role, "Problem Solving"] if target_role else ["JavaScript", "Problem Solving"],
        "avatar": "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80",
        "streak": 1,
        "xp": 100,
        "level": "Level 1 - Tech Contender",
        "atsScore": None,
        "status": "active",
        "lastLogin": datetime.utcnow(),
        "lastActivity": datetime.utcnow(),
        "loginCount": 1,
        "createdAt": datetime.utcnow(),
        "updatedAt": datetime.utcnow()
    }

    insert_result = users_col.insert_one(new_student)
    new_student["_id"] = insert_result.inserted_id

    # Record login audit event and activity
    record_login_event(
        email=normalized_email,
        name=clean_name,
        role="student",
        status="success",
        ip_address=ip_address,
        user_agent=user_agent,
        user_id=new_student["_id"]
    )

    record_activity(
        user=new_student,
        action="USER_REGISTERED",
        details=f"New student {clean_name} ({normalized_email}) registered on the platform.",
        entity_type="User",
        entity_id=str(new_student["_id"]),
        ip_address=ip_address
    )

    # Set session
    session["user_id"] = str(new_student["_id"])
    session["role"] = "student"
    session["email"] = normalized_email

    return serialize_doc(new_student)


def login_user(email: str, password: str, ip_address: str = "127.0.0.1", user_agent: str = "Browser") -> dict:
    """Authenticates a student or user in MongoDB."""
    normalized_email = (email or "").lower().strip()
    user = users_col.find_one({"email": normalized_email})

    if not user:
        record_login_event(normalized_email, "Unknown", "unknown", "failed", ip_address, user_agent)
        raise ValueError("Invalid email or password.")

    # Enforce role safety: only single owner can be owner
    if user.get("role") == "owner" and normalized_email != OWNER_EMAIL:
        users_col.update_one({"_id": user["_id"]}, {"$set": {"role": "student"}})
        user["role"] = "student"

    if user.get("status") == "suspended":
        raise ValueError("Your account has been suspended. Please contact platform administrators.")

    # Check password
    is_match = check_password(password, user.get("password", ""))
    if not is_match and user.get("role") == "owner" and OWNER_PASSWORD_HASH:
        is_match = check_password(password, OWNER_PASSWORD_HASH)
        if is_match:
            users_col.update_one({"_id": user["_id"]}, {"$set": {"password": OWNER_PASSWORD_HASH}})

    if not is_match:
        record_login_event(normalized_email, user.get("name", "User"), user.get("role", "student"), "failed", ip_address, user_agent, user["_id"])
        raise ValueError("Invalid email or password.")

    # Update login timestamps
    now = datetime.utcnow()
    users_col.update_one(
        {"_id": user["_id"]},
        {
            "$set": {"lastLogin": now, "lastActivity": now},
            "$inc": {"loginCount": 1}
        }
    )
    user["lastLogin"] = now
    user["lastActivity"] = now
    user["loginCount"] = user.get("loginCount", 0) + 1

    # Record login audit event and activity
    record_login_event(normalized_email, user.get("name", "User"), user.get("role", "student"), "success", ip_address, user_agent, user["_id"])
    record_activity(
        user=user,
        action="USER_LOGIN",
        details=f"{user.get('role', 'student').upper()} {user.get('name')} logged into the platform.",
        entity_type="User",
        entity_id=str(user["_id"]),
        ip_address=ip_address
    )

    # Establish session
    session["user_id"] = str(user["_id"])
    session["role"] = user.get("role", "student")
    session["email"] = normalized_email

    return serialize_doc(user)


def login_owner(email: str, password: str, ip_address: str = "127.0.0.1", user_agent: str = "Browser") -> dict:
    """Dedicated secure authentication for the single Platform Owner/Administrator."""
    normalized_email = (email or "").lower().strip()

    if not normalized_email or normalized_email != OWNER_EMAIL:
        record_login_event(normalized_email or "unspecified", "Unauthorized Attempt", "owner", "failed", ip_address, user_agent)
        raise ValueError("Access denied: Invalid owner administrative credentials.")

    owner = users_col.find_one({"email": OWNER_EMAIL})
    if not owner:
        raise ValueError("Owner credentials not configured on server.")

    is_match = check_password(password, owner.get("password", ""))
    if not is_match and OWNER_PASSWORD_HASH:
        is_match = check_password(password, OWNER_PASSWORD_HASH)
        if is_match:
            users_col.update_one({"_id": owner["_id"]}, {"$set": {"password": OWNER_PASSWORD_HASH}})

    if not is_match:
        record_login_event(normalized_email, owner.get("name", "Owner"), "owner", "failed", ip_address, user_agent, owner["_id"])
        raise ValueError("Invalid owner administrative credentials.")

    # Update owner status
    now = datetime.utcnow()
    users_col.update_one(
        {"_id": owner["_id"]},
        {
            "$set": {"role": "owner", "status": "active", "lastLogin": now, "lastActivity": now},
            "$inc": {"loginCount": 1}
        }
    )
    owner["role"] = "owner"
    owner["status"] = "active"

    # Demote any other accounts
    users_col.update_many(
        {"email": {"$ne": OWNER_EMAIL}, "role": "owner"},
        {"$set": {"role": "student"}}
    )

    record_login_event(normalized_email, owner.get("name", "Owner"), "owner", "success", ip_address, user_agent, owner["_id"])
    record_activity(
        user=owner,
        action="OWNER_LOGIN",
        details="Platform Owner authenticated successfully into Command Dashboard.",
        entity_type="User",
        entity_id=str(owner["_id"]),
        ip_address=ip_address
    )

    session["user_id"] = str(owner["_id"])
    session["role"] = "owner"
    session["email"] = normalized_email

    return serialize_doc(owner)


def logout_user(user: dict = None, ip_address: str = "127.0.0.1"):
    """Destroys current session and records logout audit timestamp."""
    user_id = session.get("user_id")
    if user_id:
        try:
            logins_col.find_one_and_update(
                {"user": ObjectId(user_id), "logoutAt": None},
                {"$set": {"logoutAt": datetime.utcnow()}},
                sort=[("loginAt", -1)]
            )
            if user:
                record_activity(user, "USER_LOGOUT", f"{user.get('name')} logged out.", ip_address=ip_address)
        except Exception as e:
            print(f"Logout audit recording failed: {e}")

    session.clear()


def get_current_user(req) -> dict:
    """
    Retrieves the currently authenticated user from Flask session or Authorization header.
    Returns user dict or None.
    """
    user_id = session.get("user_id")

    # Fallback to Authorization: Bearer <id> or token if present
    if not user_id and req:
        auth_header = req.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:].strip()
            # If the token is a 24-hex ObjectId, use it directly
            if len(token) == 24:
                try:
                    user_id = str(ObjectId(token))
                except Exception:
                    pass

    if not user_id:
        return None

    try:
        user = users_col.find_one({"_id": ObjectId(user_id)})
        if user:
            # Update last activity
            users_col.update_one({"_id": user["_id"]}, {"$set": {"lastActivity": datetime.utcnow()}})
        return user
    except Exception:
        return None
