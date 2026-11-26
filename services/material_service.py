import os
import re
from datetime import datetime
from bson import ObjectId
from werkzeug.utils import secure_filename
from config import materials_col, courses_col, MATERIAL_DIR, serialize_doc
from services.auth_service import record_activity

ALLOWED_EXTENSIONS = {
    "pdf", "docx", "doc", "pptx", "ppt", "txt", "zip", "rar", "md", "json", "csv", "epub"
}

DEFAULT_SEEDED_MATERIALS = [
    {
        "_id": ObjectId("6ad0e8785f2acbab8f2bd82c"),
        "title": "Data Structures & Algorithms Comprehensive Roadmap 2026",
        "description": "Master Dynamic Programming, Graphs, Sliding Window, Two Pointers, and Binary Trees with 150+ categorized LeetCode problem breakdowns.",
        "category": "Algorithms & DSA",
        "fileUrl": "/uploads/materials/mat-starter-1792075896763-176-DSA_Comprehensive_Roadmap_2026.pdf",
        "fileName": "Top_100_Technical_Interview_Questions.pdf",
        "fileSize": 102400,
        "downloads": 12,
        "isPublished": True
    },
    {
        "_id": ObjectId("6ad0e8785f2acbab8f2bd830"),
        "title": "Top 100 Technical Interview Questions & Model Answers",
        "description": "Core software engineering interview cheat sheets with STAR method answers.",
        "category": "Interview Cheatsheets",
        "fileUrl": "/uploads/materials/mat-starter-1792075896994-20-Top_100_Technical_Interview_Questions.pdf",
        "fileName": "Top_100_Technical_Interview_Questions.pdf",
        "fileSize": 102400,
        "downloads": 45,
        "isPublished": True
    }
]


def seed_default_materials():
    """Seeds default study materials if collection is empty."""
    try:
        if materials_col.count_documents({}) == 0:
            for item in DEFAULT_SEEDED_MATERIALS:
                doc = dict(item)
                doc["createdAt"] = datetime.utcnow()
                doc["updatedAt"] = datetime.utcnow()
                materials_col.insert_one(doc)
            print("[MATERIALS] Seeded default study materials into MongoDB")
    except Exception as e:
        print(f"[MATERIALS] Error seeding materials: {e}")


def get_materials(is_owner: bool = False, search: str = None, category: str = None, course_id: str = None) -> list:
    """Lists study materials with filtering."""
    seed_default_materials()
    query = {}
    if not is_owner:
        query["isPublished"] = True

    if category and category.lower() != "all":
        query["category"] = {"$regex": f"^{category.strip()}$", "$options": "i"}

    if course_id and course_id.lower() != "all":
        try:
            query["course"] = ObjectId(course_id)
        except Exception:
            pass

    if search and search.strip():
        term = search.strip()
        query["$or"] = [
            {"title": {"$regex": term, "$options": "i"}},
            {"description": {"$regex": term, "$options": "i"}},
            {"category": {"$regex": term, "$options": "i"}},
            {"fileName": {"$regex": term, "$options": "i"}},
            {"tags": {"$in": [{"$regex": term, "$options": "i"}]}}
        ]

    materials = list(materials_col.find(query).sort("createdAt", -1))
    for m in materials:
        if m.get("course"):
            c = courses_col.find_one({"_id": m["course"]})
            m["courseData"] = serialize_doc(c) if c else None

    return serialize_doc(materials)


def get_material_by_id(material_id: str, is_owner: bool = False) -> dict:
    """Retrieves single study material by ID."""
    try:
        oid = ObjectId(material_id)
        query = {"_id": oid}
        if not is_owner:
            query["isPublished"] = True
        mat = materials_col.find_one(query)
        if mat and mat.get("course"):
            c = courses_col.find_one({"_id": mat["course"]})
            mat["courseData"] = serialize_doc(c) if c else None
        return serialize_doc(mat)
    except Exception:
        return None


def upload_material(file_storage, data: dict, owner_user: dict) -> dict:
    """Owner CMS: uploads and persists a new study material resource."""
    if not file_storage or not file_storage.filename:
        raise ValueError("A file must be selected for upload.")

    title = (data.get("title") or "").strip()
    if not title:
        raise ValueError("Material title is required.")

    orig_name = file_storage.filename
    ext = orig_name.rsplit(".", 1)[-1].lower() if "." in orig_name else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError(f"Unsupported file format '.{ext}'. Allowed: {', '.join(ALLOWED_EXTENSIONS)}")

    # Clean base filename and create unique disk name
    base = secure_filename(orig_name.rsplit(".", 1)[0])[:35]
    unique_name = f"mat-{base}-{int(datetime.utcnow().timestamp()*1000)}.{ext}"
    disk_path = os.path.join(MATERIAL_DIR, unique_name)

    file_storage.save(disk_path)
    file_size = os.path.getsize(disk_path)

    course_oid = None
    if data.get("course"):
        try:
            course_oid = ObjectId(data["course"])
        except Exception:
            pass

    tags = data.get("tags")
    if isinstance(tags, str):
        tags = [t.strip() for t in tags.split(",") if t.strip()]
    elif not isinstance(tags, list):
        tags = []

    now = datetime.utcnow()
    new_doc = {
        "title": title,
        "description": (data.get("description") or "").strip(),
        "category": (data.get("category") or "General").strip(),
        "course": course_oid,
        "fileUrl": f"/uploads/materials/{unique_name}",
        "fileName": orig_name,
        "fileType": ext,
        "fileSize": file_size,
        "uploadedBy": ObjectId(owner_user["_id"]),
        "uploaderName": owner_user.get("name", "HireReady Faculty"),
        "isPublished": True if str(data.get("isPublished", "true")).lower() in ("true", "1") else False,
        "downloadsCount": 0,
        "tags": tags,
        "createdAt": now,
        "updatedAt": now
    }

    res = materials_col.insert_one(new_doc)
    new_doc["_id"] = res.inserted_id

    record_activity(
        user=owner_user,
        action="MATERIAL_UPLOADED",
        details=f"Uploaded study material '{title}' ({orig_name}).",
        entity_type="StudyMaterial",
        entity_id=str(new_doc["_id"])
    )

    return serialize_doc(new_doc)


def record_download(material_id: str) -> tuple[str, str]:
    """Increments the download counter and returns (disk_path, original_filename)."""
    try:
        oid = ObjectId(material_id)
        mat = materials_col.find_one({"_id": oid})
        if not mat:
            raise ValueError("Study material not found.")

        materials_col.update_one({"_id": oid}, {"$inc": {"downloadsCount": 1}})

        # Extract filename from fileUrl
        file_url = mat.get("fileUrl", "")
        basename = os.path.basename(file_url)
        disk_path = os.path.join(MATERIAL_DIR, basename)

        if not os.path.exists(disk_path):
            raise ValueError("The requested material file is missing from storage.")

        return disk_path, mat.get("fileName", basename)
    except Exception as e:
        raise ValueError(str(e))


def update_material(material_id: str, data: dict, owner_user: dict) -> dict:
    """Owner CMS: updates metadata of a study material."""
    try:
        oid = ObjectId(material_id)
    except Exception:
        raise ValueError("Invalid Material ID format.")

    mat = materials_col.find_one({"_id": oid})
    if not mat:
        raise ValueError("Study material not found.")

    updates = {}
    for f in ["title", "description", "category"]:
        if f in data:
            updates[f] = data[f]

    if "course" in data:
        try:
            updates["course"] = ObjectId(data["course"]) if data["course"] else None
        except Exception:
            pass

    if "tags" in data:
        tags = data["tags"]
        if isinstance(tags, str):
            updates["tags"] = [t.strip() for t in tags.split(",") if t.strip()]
        elif isinstance(tags, list):
            updates["tags"] = tags

    updates["updatedAt"] = datetime.utcnow()
    materials_col.update_one({"_id": oid}, {"$set": updates})
    updated = materials_col.find_one({"_id": oid})

    record_activity(
        user=owner_user,
        action="MATERIAL_UPDATED",
        details=f"Updated details for study material '{updated.get('title')}'.",
        entity_type="StudyMaterial",
        entity_id=str(oid)
    )

    return serialize_doc(updated)


def toggle_publish_material(material_id: str, owner_user: dict) -> dict:
    """Owner CMS: toggles public visibility."""
    try:
        oid = ObjectId(material_id)
    except Exception:
        raise ValueError("Invalid Material ID format.")

    mat = materials_col.find_one({"_id": oid})
    if not mat:
        raise ValueError("Study material not found.")

    next_status = not mat.get("isPublished", True)
    materials_col.update_one({"_id": oid}, {"$set": {"isPublished": next_status, "updatedAt": datetime.utcnow()}})
    mat["isPublished"] = next_status

    record_activity(
        user=owner_user,
        action="MATERIAL_VISIBILITY_TOGGLED",
        details=f"Set material '{mat.get('title')}' visibility to {'Published' if next_status else 'Draft'}.",
        entity_type="StudyMaterial",
        entity_id=str(oid)
    )

    return serialize_doc(mat)


def delete_material(material_id: str, owner_user: dict) -> bool:
    """Owner CMS: deletes material record and removes file from disk."""
    try:
        oid = ObjectId(material_id)
    except Exception:
        raise ValueError("Invalid Material ID format.")

    mat = materials_col.find_one({"_id": oid})
    if not mat:
        raise ValueError("Study material not found.")

    # Remove file from disk
    file_url = mat.get("fileUrl", "")
    if file_url:
        basename = os.path.basename(file_url)
        disk_path = os.path.join(MATERIAL_DIR, basename)
        if os.path.exists(disk_path):
            try:
                os.remove(disk_path)
            except Exception as e:
                print(f"Failed to remove file from disk: {e}")

    materials_col.delete_one({"_id": oid})

    record_activity(
        user=owner_user,
        action="MATERIAL_DELETED",
        details=f"Permanently deleted study material '{mat.get('title')}'.",
        entity_type="StudyMaterial",
        entity_id=str(oid)
    )
    return True
