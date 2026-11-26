import os
from datetime import datetime
from bson import ObjectId
from flask import Blueprint, request, jsonify
from werkzeug.utils import secure_filename
from services.auth_service import get_current_user, record_activity
from config import users_col, AVATAR_DIR, serialize_doc

profile_bp = Blueprint("profile", __name__)

ALLOWED_IMAGE_EXTS = {"jpg", "jpeg", "png", "webp"}


def require_auth(req):
    user = get_current_user(req)
    if not user:
        return None, (jsonify({"success": False, "message": "Authentication required."}), 401)
    return user, None


@profile_bp.route("", methods=["GET"])
def get_profile():
    user, err = require_auth(request)
    if err:
        return err
    return jsonify({"success": True, "data": {"user": serialize_doc(user)}}), 200


@profile_bp.route("", methods=["PUT"])
def update_profile():
    user, err = require_auth(request)
    if err:
        return err

    data = request.get_json(silent=True) or {}
    updates = {}

    allowed_fields = ["name", "phone", "location", "bio", "targetRole", "skills", "atsScore"]
    for field in allowed_fields:
        if field in data:
            if field == "skills" and isinstance(data["skills"], str):
                updates["skills"] = [s.strip() for s in data["skills"].split(",") if s.strip()]
            else:
                updates[field] = data[field]

    # Security: do not allow modifying role or password through profile update
    if updates:
        updates["updatedAt"] = datetime.utcnow()
        users_col.update_one({"_id": user["_id"]}, {"$set": updates})

        record_activity(
            user=user,
            action="PROFILE_UPDATED",
            details=f"{user.get('name')} updated their profile details."
        )

    updated_user = users_col.find_one({"_id": user["_id"]})
    return jsonify({
        "success": True,
        "message": "Profile updated successfully!",
        "data": {"user": serialize_doc(updated_user)}
    }), 200


@profile_bp.route("/avatar", methods=["POST"])
def upload_avatar():
    user, err = require_auth(request)
    if err:
        return err

    file = request.files.get("avatar")
    if not file or not file.filename:
        return jsonify({"success": False, "message": "No avatar image provided."}), 400

    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_IMAGE_EXTS:
        return jsonify({"success": False, "message": f"Unsupported image format. Allowed: {', '.join(ALLOWED_IMAGE_EXTS)}"}), 400

    unique_filename = f"avatar-{str(user['_id'])}-{int(datetime.utcnow().timestamp()*1000)}.{ext}"
    disk_path = os.path.join(AVATAR_DIR, unique_filename)
    file.save(disk_path)

    avatar_url = f"/uploads/avatars/{unique_filename}"
    users_col.update_one({"_id": user["_id"]}, {"$set": {"avatar": avatar_url, "updatedAt": datetime.utcnow()}})

    record_activity(
        user=user,
        action="AVATAR_UPDATED",
        details=f"{user.get('name')} uploaded a new profile avatar photo."
    )

    updated_user = users_col.find_one({"_id": user["_id"]})
    return jsonify({
        "success": True,
        "message": "Avatar uploaded successfully!",
        "data": {
            "avatar": avatar_url,
            "user": serialize_doc(updated_user)
        }
    }), 200
