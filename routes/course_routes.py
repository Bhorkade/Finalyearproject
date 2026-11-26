from flask import Blueprint, request, jsonify
from services.auth_service import get_current_user
from services.course_service import (
    get_courses,
    get_course_by_id,
    create_course,
    update_course,
    delete_course,
    toggle_publish_course,
    enroll_student,
    get_student_enrollments,
    update_enrollment_progress
)

course_bp = Blueprint("courses", __name__)
enrollment_bp = Blueprint("enrollments", __name__)


def require_auth(req):
    user = get_current_user(req)
    if not user:
        return None, (jsonify({"success": False, "message": "Authentication required."}), 401)
    return user, None


def require_owner(req):
    user, err = require_auth(req)
    if err:
        return None, err
    if user.get("role") != "owner":
        return None, (jsonify({"success": False, "message": "Access denied: Owner privileges required."}), 403)
    return user, None


# -----------------------------------------------------------------------------
# COURSE CATALOG & CMS ENDPOINTS
# -----------------------------------------------------------------------------

@course_bp.route("", methods=["GET"])
def list_courses():
    user = get_current_user(request)
    is_owner = bool(user and user.get("role") == "owner")
    search = request.args.get("search")
    category = request.args.get("category")

    courses = get_courses(is_owner=is_owner, search=search, category=category)
    return jsonify({"success": True, "data": {"courses": courses, "count": len(courses)}}), 200


@course_bp.route("/<course_id>", methods=["GET"])
def get_one_course(course_id):
    user = get_current_user(request)
    is_owner = bool(user and user.get("role") == "owner")

    course = get_course_by_id(course_id, is_owner=is_owner)
    if not course:
        return jsonify({"success": False, "message": "Course not found"}), 404
    return jsonify({"success": True, "data": {"course": course}}), 200


@course_bp.route("", methods=["POST"])
def add_course():
    owner, err = require_owner(request)
    if err:
        return err
    try:
        data = request.get_json(silent=True) or {}
        new_course = create_course(data, owner)
        return jsonify({
            "success": True,
            "message": "Course published successfully!",
            "data": {"course": new_course}
        }), 201
    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to create course: {str(e)}"}), 500


@course_bp.route("/<course_id>", methods=["PUT"])
def edit_course(course_id):
    owner, err = require_owner(request)
    if err:
        return err
    try:
        data = request.get_json(silent=True) or {}
        updated = update_course(course_id, data, owner)
        return jsonify({
            "success": True,
            "message": "Course updated successfully!",
            "data": {"course": updated}
        }), 200
    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to update course: {str(e)}"}), 500


@course_bp.route("/<course_id>", methods=["DELETE"])
def remove_course(course_id):
    owner, err = require_owner(request)
    if err:
        return err
    try:
        delete_course(course_id, owner)
        return jsonify({
            "success": True,
            "message": "Course deleted successfully.",
            "data": None
        }), 200
    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to delete course: {str(e)}"}), 500


@course_bp.route("/<course_id>/publish", methods=["PATCH"])
def toggle_publish(course_id):
    owner, err = require_owner(request)
    if err:
        return err
    try:
        course = toggle_publish_course(course_id, owner)
        state_label = "published" if course.get("isPublished") else "moved to drafts"
        return jsonify({
            "success": True,
            "message": f"Course {state_label} successfully.",
            "data": {"course": course}
        }), 200
    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to toggle visibility: {str(e)}"}), 500


# -----------------------------------------------------------------------------
# STUDENT ENROLLMENT ENDPOINTS
# -----------------------------------------------------------------------------

@enrollment_bp.route("", methods=["POST"])
def enroll():
    user, err = require_auth(request)
    if err:
        return err
    try:
        data = request.get_json(silent=True) or {}
        course_id = data.get("courseId") or data.get("course")
        if not course_id:
            return jsonify({"success": False, "message": "courseId is required."}), 400

        enrollment = enroll_student(course_id, user)
        return jsonify({
            "success": True,
            "message": "Successfully enrolled in course!",
            "data": {"enrollment": enrollment}
        }), 201
    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Enrollment failed: {str(e)}"}), 500


@enrollment_bp.route("/my", methods=["GET"])
def my_enrollments():
    user, err = require_auth(request)
    if err:
        return err
    try:
        enrollments = get_student_enrollments(str(user["_id"]))
        return jsonify({
            "success": True,
            "data": {"enrollments": enrollments, "count": len(enrollments)}
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to retrieve enrollments: {str(e)}"}), 500


@enrollment_bp.route("/<enrollment_id>/progress", methods=["PATCH"])
def progress(enrollment_id):
    user, err = require_auth(request)
    if err:
        return err
    try:
        data = request.get_json(silent=True) or {}
        pct = data.get("progress", 0)
        completed = data.get("completedLessons")
        updated = update_enrollment_progress(enrollment_id, str(user["_id"]), pct, completed)
        return jsonify({
            "success": True,
            "message": "Learning progress updated.",
            "data": {"enrollment": updated}
        }), 200
    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to update progress: {str(e)}"}), 500
