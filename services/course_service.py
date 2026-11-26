from datetime import datetime
from bson import ObjectId
from config import courses_col, enrollments_col, serialize_doc
from services.auth_service import record_activity

DEFAULT_SEEDED_COURSES = [
    {
        "_id": ObjectId("6abbcd447f492941b5a5cafe"),
        "title": "Full-Stack Web Development Masterclass 2026",
        "description": "Master modern web development with React 19, Next.js 15, Node.js microservices, TypeScript, PostgreSQL, and AWS deployment.",
        "category": "Development",
        "difficulty": "Intermediate",
        "duration": "32 Hours",
        "thumbnail": "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=600&q=80",
        "instructor": "Dr. Sarah Jenkins",
        "isPublished": True,
        "enrolledCount": 0,
        "modules": [
            {"title": "Modern Frontend Architecture", "lessons": [{"title": "React 19 Hooks & Server Components", "duration": "45m"}]},
            {"title": "Backend Microservices", "lessons": [{"title": "Scalable REST APIs with Flask & Node", "duration": "60m"}]}
        ]
    },
    {
        "_id": ObjectId("6abbcd447f492941b5a5cb05"),
        "title": "Data Structures & Algorithms for System Design & FAANG",
        "description": "Comprehensive roadmap covering dynamic programming, graph algorithms, and low-level system designs.",
        "category": "Algorithms",
        "difficulty": "All Levels",
        "duration": "45 Hours",
        "thumbnail": "https://images.unsplash.com/photo-1516116211223-4c7141467428?auto=format&fit=crop&w=600&q=80",
        "instructor": "Michael Chang",
        "isPublished": True,
        "enrolledCount": 0,
        "modules": [
            {"title": "Core Problem Solving", "lessons": [{"title": "Two Pointers and Sliding Window", "duration": "50m"}]}
        ]
    },
    {
        "_id": ObjectId("6abbcd447f492941b5a5cb09"),
        "title": "AI Engineering & LLM Application Mastery",
        "description": "Build production GenAI workflows, LangChain agents, Vector RAG pipelines, and fine-tune open-source models.",
        "category": "AI & ML",
        "difficulty": "Advanced",
        "duration": "28 Hours",
        "thumbnail": "https://images.unsplash.com/photo-1677442136019-21780efad99a?auto=format&fit=crop&w=600&q=80",
        "instructor": "Elena Rostova",
        "isPublished": True,
        "enrolledCount": 0,
        "modules": []
    },
    {
        "_id": ObjectId("6adef515d5a00a68529f534f"),
        "title": "Machine Learning Fundamentals & Neural Networks",
        "description": "From regression and gradient descent to deep learning models and PyTorch deployment.",
        "category": "Development",
        "difficulty": "Intermediate",
        "duration": "20 Hours",
        "thumbnail": "https://images.unsplash.com/photo-1516116211223-4c7141467428?auto=format&fit=crop&w=600&q=80",
        "instructor": "HireReady Faculty",
        "isPublished": True,
        "enrolledCount": 0,
        "modules": []
    }
]


def seed_default_courses():
    """Seeds default courses if courses collection is empty."""
    try:
        if courses_col.count_documents({}) == 0:
            for item in DEFAULT_SEEDED_COURSES:
                doc = dict(item)
                doc["createdAt"] = datetime.utcnow()
                doc["updatedAt"] = datetime.utcnow()
                courses_col.insert_one(doc)
            print("[COURSES] Seeded default courses into MongoDB")
    except Exception as e:
        print(f"[COURSES] Error seeding courses: {e}")


def get_courses(is_owner: bool = False, search: str = None, category: str = None) -> list:
    """Retrieves course list with optional search and category filters."""
    seed_default_courses()
    query = {}
    if not is_owner:
        query["isPublished"] = True

    if category and category.lower() != "all":
        query["category"] = {"$regex": f"^{category.strip()}$", "$options": "i"}

    if search and search.strip():
        term = search.strip()
        query["$or"] = [
            {"title": {"$regex": term, "$options": "i"}},
            {"description": {"$regex": term, "$options": "i"}},
            {"category": {"$regex": term, "$options": "i"}},
            {"tags": {"$in": [re_term := {"$regex": term, "$options": "i"}]}}
        ]

    courses = list(courses_col.find(query).sort("createdAt", -1))
    return serialize_doc(courses)


def get_course_by_id(course_id: str, is_owner: bool = False) -> dict:
    """Retrieves a single course by its ObjectId string."""
    try:
        query = {"_id": ObjectId(course_id)}
        if not is_owner:
            query["isPublished"] = True
        course = courses_col.find_one(query)
        return serialize_doc(course)
    except Exception:
        return None


def create_course(data: dict, owner_user: dict) -> dict:
    """Owner CMS: creates a new course record."""
    title = (data.get("title") or "").strip()
    description = (data.get("description") or "").strip()
    category = (data.get("category") or "Development").strip()

    if not title:
        raise ValueError("Course title is required.")
    if not description:
        raise ValueError("Course description is required.")

    now = datetime.utcnow()
    new_course = {
        "title": title,
        "description": description,
        "category": category,
        "difficulty": data.get("difficulty", "Intermediate"),
        "duration": data.get("duration", "20 Hours"),
        "thumbnail": data.get("thumbnail") or "https://images.unsplash.com/photo-1516116211223-4c7141467428?auto=format&fit=crop&w=600&q=80",
        "instructor": data.get("instructor") or owner_user.get("name", "HireReady Faculty"),
        "instructorRole": data.get("instructorRole") or "Senior Technical Architect",
        "rating": float(data.get("rating", 4.9)),
        "reviewsCount": int(data.get("reviewsCount", 120)),
        "isPublished": bool(data.get("isPublished", True)),
        "modules": data.get("modules", []),
        "tags": data.get("tags", []),
        "resourceLinks": data.get("resourceLinks", []),
        "createdAt": now,
        "updatedAt": now
    }

    res = courses_col.insert_one(new_course)
    new_course["_id"] = res.inserted_id

    record_activity(
        user=owner_user,
        action="COURSE_CREATED",
        details=f"Created new course '{title}' in category {category}.",
        entity_type="Course",
        entity_id=str(new_course["_id"])
    )

    return serialize_doc(new_course)


def update_course(course_id: str, data: dict, owner_user: dict) -> dict:
    """Owner CMS: updates existing course record."""
    try:
        oid = ObjectId(course_id)
    except Exception:
        raise ValueError("Invalid Course ID format.")

    course = courses_col.find_one({"_id": oid})
    if not course:
        raise ValueError("Course not found.")

    updates = {}
    for field in ["title", "description", "category", "difficulty", "duration", "thumbnail", "instructor", "instructorRole", "rating", "reviewsCount", "isPublished", "modules", "tags", "resourceLinks"]:
        if field in data:
            updates[field] = data[field]

    updates["updatedAt"] = datetime.utcnow()
    courses_col.update_one({"_id": oid}, {"$set": updates})

    updated = courses_col.find_one({"_id": oid})
    record_activity(
        user=owner_user,
        action="COURSE_UPDATED",
        details=f"Updated course details for '{updated.get('title')}'.",
        entity_type="Course",
        entity_id=str(oid)
    )

    return serialize_doc(updated)


def delete_course(course_id: str, owner_user: dict) -> bool:
    """Owner CMS: deletes a course and removes student enrollments."""
    try:
        oid = ObjectId(course_id)
    except Exception:
        raise ValueError("Invalid Course ID format.")

    course = courses_col.find_one({"_id": oid})
    if not course:
        raise ValueError("Course not found.")

    courses_col.delete_one({"_id": oid})
    enrollments_col.delete_many({"course": oid})

    record_activity(
        user=owner_user,
        action="COURSE_DELETED",
        details=f"Permanently deleted course '{course.get('title')}'.",
        entity_type="Course",
        entity_id=str(oid)
    )
    return True


def toggle_publish_course(course_id: str, owner_user: dict) -> dict:
    """Owner CMS: toggles public visibility status."""
    try:
        oid = ObjectId(course_id)
    except Exception:
        raise ValueError("Invalid Course ID format.")

    course = courses_col.find_one({"_id": oid})
    if not course:
        raise ValueError("Course not found.")

    next_status = not course.get("isPublished", True)
    courses_col.update_one({"_id": oid}, {"$set": {"isPublished": next_status, "updatedAt": datetime.utcnow()}})
    course["isPublished"] = next_status

    record_activity(
        user=owner_user,
        action="COURSE_VISIBILITY_TOGGLED",
        details=f"Set course '{course.get('title')}' visibility to {'Published' if next_status else 'Draft'}.",
        entity_type="Course",
        entity_id=str(oid)
    )

    return serialize_doc(course)


def enroll_student(course_id: str, student_user: dict) -> dict:
    """Enrolls an authenticated student in a course."""
    try:
        c_oid = ObjectId(course_id)
        s_oid = ObjectId(student_user["_id"])
    except Exception:
        raise ValueError("Invalid identifier format.")

    course = courses_col.find_one({"_id": c_oid, "isPublished": True})
    if not course:
        raise ValueError("Course not found or is currently private.")

    existing = enrollments_col.find_one({"student": s_oid, "course": c_oid})
    if existing:
        # Already enrolled; return existing
        existing["course"] = course
        return serialize_doc(existing)

    new_enrollment = {
        "student": s_oid,
        "course": c_oid,
        "progress": 0,
        "completedLessons": [],
        "status": "in-progress",
        "enrolledAt": datetime.utcnow(),
        "createdAt": datetime.utcnow(),
        "updatedAt": datetime.utcnow()
    }

    res = enrollments_col.insert_one(new_enrollment)
    new_enrollment["_id"] = res.inserted_id
    new_enrollment["course"] = course

    record_activity(
        user=student_user,
        action="COURSE_ENROLLED",
        details=f"{student_user.get('name')} enrolled in '{course.get('title')}'.",
        entity_type="Enrollment",
        entity_id=str(new_enrollment["_id"])
    )

    return serialize_doc(new_enrollment)


def get_student_enrollments(student_id: str) -> list:
    """Fetches all courses in which a student is enrolled with populated course details."""
    try:
        s_oid = ObjectId(student_id)
    except Exception:
        return []

    enrollments = list(enrollments_col.find({"student": s_oid}).sort("enrolledAt", -1))
    for e in enrollments:
        course = courses_col.find_one({"_id": e.get("course")})
        e["course"] = course or {}

    return serialize_doc(enrollments)


def update_enrollment_progress(enrollment_id: str, student_id: str, progress: int, completed_lessons: list = None) -> dict:
    """Updates student lesson completion progress."""
    try:
        e_oid = ObjectId(enrollment_id)
        s_oid = ObjectId(student_id)
    except Exception:
        raise ValueError("Invalid identifier format.")

    enrollment = enrollments_col.find_one({"_id": e_oid, "student": s_oid})
    if not enrollment:
        raise ValueError("Enrollment record not found.")

    clean_progress = min(100, max(0, int(progress)))
    status = "completed" if clean_progress >= 100 else "in-progress"

    updates = {
        "progress": clean_progress,
        "status": status,
        "updatedAt": datetime.utcnow()
    }
    if completed_lessons is not None:
        updates["completedLessons"] = completed_lessons

    enrollments_col.update_one({"_id": e_oid}, {"$set": updates})
    updated = enrollments_col.find_one({"_id": e_oid})
    course = courses_col.find_one({"_id": updated.get("course")})
    updated["course"] = course or {}

    return serialize_doc(updated)
