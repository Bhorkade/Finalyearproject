from datetime import datetime, timedelta
from bson import ObjectId
from config import (
    users_col,
    courses_col,
    enrollments_col,
    logins_col,
    activities_col,
    materials_col,
    tests_col,
    test_submissions_col,
    serialize_doc
)
from services.auth_service import record_activity


def get_admin_stats() -> dict:
    """Computes real MongoDB aggregated statistics for Owner Dashboard."""
    start_of_today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    active_window = datetime.utcnow() - timedelta(minutes=30)

    total_users = users_col.count_documents({})
    total_students = users_col.count_documents({"role": "student"})
    new_regs_today = users_col.count_documents({"role": "student", "createdAt": {"$gte": start_of_today}})

    total_courses = courses_col.count_documents({})
    published_courses = courses_col.count_documents({"isPublished": True})
    total_enrollments = enrollments_col.count_documents({})

    logins_today = logins_col.count_documents({"status": "success", "loginAt": {"$gte": start_of_today}})
    active_users = users_col.count_documents({"lastActivity": {"$gte": active_window}})

    total_materials = materials_col.count_documents({})
    mat_agg = list(materials_col.aggregate([{"$group": {"_id": None, "total": {"$sum": "$downloadsCount"}}}]))
    total_downloads = mat_agg[0]["total"] if mat_agg else 0

    total_tests = tests_col.count_documents({})
    total_submissions = test_submissions_col.count_documents({})

    recent_students = list(users_col.find({"role": "student"}).sort("createdAt", -1).limit(6))
    recent_logins = list(logins_col.find({}).sort("loginAt", -1).limit(8))
    recent_activities = list(activities_col.find({}).sort("createdAt", -1).limit(8))

    # Populate enrollments
    recent_enrollments_raw = list(enrollments_col.find({}).sort("createdAt", -1).limit(10))
    recent_enrollments = []
    for e in recent_enrollments_raw:
        stu = users_col.find_one({"_id": e.get("student")})
        crs = courses_col.find_one({"_id": e.get("course")})
        e["student"] = stu or {}
        e["course"] = crs or {}
        recent_enrollments.append(e)

    return {
        "metrics": {
            "totalUsers": total_users,
            "totalStudents": total_students,
            "newRegistrationsToday": new_regs_today,
            "totalCourses": total_courses,
            "publishedCourses": published_courses,
            "totalEnrollments": total_enrollments,
            "successfulLoginsToday": logins_today,
            "activeUsersCount": active_users,
            "totalMaterials": total_materials,
            "totalDownloads": total_downloads,
            "totalTests": total_tests,
            "totalSubmissions": total_submissions
        },
        "recentStudents": serialize_doc(recent_students),
        "recentLogins": serialize_doc(recent_logins),
        "recentActivities": serialize_doc(recent_activities),
        "recentEnrollments": serialize_doc(recent_enrollments)
    }


def get_student_directory(search: str = None, status: str = None) -> list:
    """Lists registered student candidates with their active statuses and enrollment counts."""
    query = {"role": "student"}

    if status and status.lower() != "all":
        query["status"] = status.lower()

    if search and search.strip():
        term = search.strip()
        query["$or"] = [
            {"name": {"$regex": term, "$options": "i"}},
            {"email": {"$regex": term, "$options": "i"}},
            {"targetRole": {"$regex": term, "$options": "i"}}
        ]

    students = list(users_col.find(query).sort("createdAt", -1))
    active_window = datetime.utcnow() - timedelta(minutes=30)

    # Aggregate student enrollments
    student_ids = [s["_id"] for s in students]
    enrollments = list(enrollments_col.find({"student": {"$in": student_ids}}))
    count_map = {}
    for e in enrollments:
        sid = str(e["student"])
        count_map[sid] = count_map.get(sid, 0) + 1

    formatted = []
    for s in students:
        sid = str(s["_id"])
        s_obj = serialize_doc(s)
        s_obj["enrollmentCount"] = count_map.get(sid, 0)
        s_last = s.get("lastActivity")
        s_obj["isOnline"] = bool(s_last and s_last >= active_window)
        formatted.append(s_obj)

    return formatted


def get_student_by_id(student_id: str) -> dict:
    """Detailed candidate profile, enrolled courses, test assessments, and login audit trail."""
    try:
        try:
            oid = ObjectId(student_id)
            query = {"$or": [{"_id": oid}, {"_id": str(student_id)}]}
        except Exception:
            oid = student_id
            query = {"_id": str(student_id)}

        student = users_col.find_one(query)
        if not student:
            return None

        # Fetch all enrollments for this student (supporting both ObjectId and string references)
        enroll_query = {"$or": [{"student": oid}, {"student": str(oid)}]}
        enrollments = list(enrollments_col.find(enroll_query).sort("createdAt", -1))
        for e in enrollments:
            c_ref = e.get("course")
            course_doc = None
            if c_ref:
                try:
                    course_doc = courses_col.find_one({"$or": [{"_id": c_ref}, {"_id": ObjectId(str(c_ref))}]})
                except Exception:
                    course_doc = courses_col.find_one({"_id": c_ref})
            e["course"] = course_doc or {}

        # Fetch student login history
        log_query = {"$or": [{"user": oid}, {"user": str(oid)}]}
        logins = list(logins_col.find(log_query).sort("loginAt", -1).limit(10))

        # Fetch student assessment submissions
        test_query = {"$or": [{"student_id": str(oid)}, {"student_id": oid}]}
        test_submissions = list(test_submissions_col.find(test_query).sort("submitted_at", -1))

        return {
            "student": serialize_doc(student),
            "enrollments": serialize_doc(enrollments),
            "loginHistory": serialize_doc(logins),
            "testSubmissions": serialize_doc(test_submissions)
        }
    except Exception as e:
        print(f"[ADMIN] Error fetching student details: {e}")
        return None


def update_student_status(student_id: str, new_status: str, owner_user: dict) -> dict:
    """Admin Student Approval: Toggles candidate status between active / suspended / inactive."""
    clean_status = (new_status or "").lower().strip()
    if clean_status not in ["active", "inactive", "suspended"]:
        raise ValueError("Invalid status. Must be active, inactive, or suspended.")

    try:
        oid = ObjectId(student_id)
        student = users_col.find_one({"_id": oid})
        if not student:
            raise ValueError("Student not found.")

        if student.get("role") == "owner":
            raise ValueError("Cannot modify Platform Owner account status.")

        users_col.update_one({"_id": oid}, {"$set": {"status": clean_status, "updatedAt": datetime.utcnow()}})
        student["status"] = clean_status

        record_activity(
            user=owner_user,
            action="STUDENT_STATUS_UPDATED",
            details=f"Updated student '{student.get('name')}' status to {clean_status.upper()}.",
            entity_type="User",
            entity_id=str(oid)
        )

        return serialize_doc(student)
    except Exception as e:
        raise ValueError(str(e))


def get_login_history(limit: int = 50, page: int = 1, search: str = None) -> dict:
    """Retrieves paginated login audit trail records."""
    query = {}
    if search and search.strip():
        term = search.strip()
        query["$or"] = [
            {"email": {"$regex": term, "$options": "i"}},
            {"name": {"$regex": term, "$options": "i"}},
            {"ipAddress": {"$regex": term, "$options": "i"}}
        ]

    total = logins_col.count_documents(query)
    skip = (page - 1) * limit
    events = list(logins_col.find(query).sort("loginAt", -1).skip(skip).limit(limit))

    for ev in events:
        if ev.get("user"):
            u = users_col.find_one({"_id": ev["user"]})
            if u:
                ev["userData"] = {"name": u.get("name"), "email": u.get("email"), "role": u.get("role")}

    return {
        "events": serialize_doc(events),
        "total": total,
        "page": page,
        "totalPages": max(1, (total + limit - 1) // limit)
    }


def get_activities(limit: int = 30) -> list:
    """Returns chronological timeline of platform activities."""
    activities = list(activities_col.find({}).sort("createdAt", -1).limit(limit))
    return serialize_doc(activities)


def get_all_enrollments(limit: int = 50, page: int = 1) -> dict:
    """Admin view: all student course enrollments."""
    total = enrollments_col.count_documents({})
    skip = (page - 1) * limit
    enrollments = list(enrollments_col.find({}).sort("createdAt", -1).skip(skip).limit(limit))

    for e in enrollments:
        s_ref = e.get("student")
        student_doc = None
        if s_ref:
            try:
                student_doc = users_col.find_one({"$or": [{"_id": s_ref}, {"_id": ObjectId(str(s_ref))}]})
            except Exception:
                student_doc = users_col.find_one({"_id": s_ref})
        e["student"] = student_doc or {}

        c_ref = e.get("course")
        course_doc = None
        if c_ref:
            try:
                course_doc = courses_col.find_one({"$or": [{"_id": c_ref}, {"_id": ObjectId(str(c_ref))}]})
            except Exception:
                course_doc = courses_col.find_one({"_id": c_ref})
        e["course"] = course_doc or {}

    return {
        "enrollments": serialize_doc(enrollments),
        "total": total,
        "page": page,
        "totalPages": max(1, (total + limit - 1) // limit)
    }
