from flask import Blueprint, request, jsonify
from services.auth_service import get_current_user
from services.admin_service import (
    get_admin_stats,
    get_student_directory,
    get_student_by_id,
    update_student_status,
    get_login_history,
    get_activities,
    get_all_enrollments
)
from config import users_col, serialize_doc
from datetime import datetime, timedelta

admin_bp = Blueprint("admin", __name__)


def require_owner(req):
    """Guard helper ensuring the caller has active Owner privileges."""
    user = get_current_user(req)
    if not user:
        return None, (jsonify({"success": False, "message": "Authentication required."}), 401)
    if user.get("role") != "owner":
        return None, (jsonify({"success": False, "message": "Access denied: Owner privileges required."}), 403)
    return user, None


@admin_bp.route("/stats", methods=["GET"])
def stats():
    owner, err = require_owner(request)
    if err:
        return err
    try:
        data = get_admin_stats()
        return jsonify({"success": True, "data": data}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to retrieve admin statistics: {str(e)}"}), 500


@admin_bp.route("/students", methods=["GET"])
def students():
    owner, err = require_owner(request)
    if err:
        return err
    try:
        search = request.args.get("search")
        status = request.args.get("status")
        list_data = get_student_directory(search=search, status=status)
        return jsonify({"success": True, "data": {"students": list_data, "count": len(list_data)}}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to retrieve students: {str(e)}"}), 500


@admin_bp.route("/students/<student_id>", methods=["GET"])
def student_details(student_id):
    owner, err = require_owner(request)
    if err:
        return err
    try:
        data = get_student_by_id(student_id)
        if not data:
            return jsonify({"success": False, "message": "Student not found"}), 404
        return jsonify({"success": True, "data": data}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to retrieve student details: {str(e)}"}), 500


@admin_bp.route("/students/<student_id>/status", methods=["PATCH"])
def change_student_status(student_id):
    owner, err = require_owner(request)
    if err:
        return err
    try:
        body = request.get_json(silent=True) or {}
        new_status = body.get("status", "")
        updated_student = update_student_status(student_id, new_status, owner)
        return jsonify({
            "success": True,
            "message": f"Student account status updated to {new_status}.",
            "data": {"student": updated_student}
        }), 200
    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to update status: {str(e)}"}), 500


@admin_bp.route("/login-history", methods=["GET"])
def login_history():
    owner, err = require_owner(request)
    if err:
        return err
    try:
        limit = int(request.args.get("limit", 50))
        page = int(request.args.get("page", 1))
        search = request.args.get("search")
        data = get_login_history(limit=limit, page=page, search=search)
        return jsonify({"success": True, "data": data}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to retrieve login history: {str(e)}"}), 500


@admin_bp.route("/active-users", methods=["GET"])
def active_users():
    owner, err = require_owner(request)
    if err:
        return err
    try:
        active_window = datetime.utcnow() - timedelta(minutes=30)
        users = list(users_col.find({"lastActivity": {"$gte": active_window}}).sort("lastActivity", -1))
        serialized = serialize_doc(users)
        return jsonify({"success": True, "data": {"activeUsers": serialized, "count": len(serialized)}}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to retrieve active users: {str(e)}"}), 500


@admin_bp.route("/activities", methods=["GET"])
def activities():
    owner, err = require_owner(request)
    if err:
        return err
    try:
        limit = int(request.args.get("limit", 30))
        acts = get_activities(limit=limit)
        return jsonify({"success": True, "data": {"activities": acts}}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to retrieve activities: {str(e)}"}), 500


@admin_bp.route("/enrollments", methods=["GET"])
def enrollments():
    owner, err = require_owner(request)
    if err:
        return err
    try:
        limit = int(request.args.get("limit", 50))
        page = int(request.args.get("page", 1))
        data = get_all_enrollments(limit=limit, page=page)
        return jsonify({"success": True, "data": data}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to retrieve enrollments: {str(e)}"}), 500
