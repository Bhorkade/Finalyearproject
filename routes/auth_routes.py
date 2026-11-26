from flask import Blueprint, request, jsonify, session
from services.auth_service import (
    register_student,
    login_user,
    login_owner,
    logout_user,
    get_current_user
)
from config import serialize_doc

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    name = data.get("name", "")
    email = data.get("email", "")
    password = data.get("password", "")
    target_role = data.get("targetRole", "Software Engineer")
    ip_addr = request.remote_addr or "127.0.0.1"
    user_agent = request.headers.get("User-Agent", "Browser")

    try:
        user = register_student(name, email, password, target_role, ip_addr, user_agent)
        # Return token as user ID for API clients that store token
        return jsonify({
            "success": True,
            "message": "Account registered successfully! Welcome to HireReady.",
            "data": {
                "user": user,
                "token": user.get("_id")
            }
        }), 201
    except ValueError as e:
        return jsonify({"success": False, "message": str(e)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Registration failed: {str(e)}"}), 500


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = data.get("email", "")
    password = data.get("password", "")
    ip_addr = request.remote_addr or "127.0.0.1"
    user_agent = request.headers.get("User-Agent", "Browser")

    try:
        user = login_user(email, password, ip_addr, user_agent)
        return jsonify({
            "success": True,
            "message": f"Welcome back, {user.get('name')}!",
            "data": {
                "user": user,
                "token": user.get("_id")
            }
        }), 200
    except ValueError as e:
        return jsonify({"success": False, "message": str(e)}), 401
    except Exception as e:
        return jsonify({"success": False, "message": f"Login failed: {str(e)}"}), 500


@auth_bp.route("/owner-login", methods=["POST"])
def owner_login():
    data = request.get_json(silent=True) or {}
    email = data.get("email", "")
    password = data.get("password", "")
    ip_addr = request.remote_addr or "127.0.0.1"
    user_agent = request.headers.get("User-Agent", "Browser")

    try:
        owner = login_owner(email, password, ip_addr, user_agent)
        return jsonify({
            "success": True,
            "message": f"Owner administrative session authenticated. Welcome back, {owner.get('name')}!",
            "data": {
                "user": owner,
                "token": owner.get("_id")
            }
        }), 200
    except ValueError as e:
        return jsonify({"success": False, "message": str(e)}), 401
    except Exception as e:
        return jsonify({"success": False, "message": f"Owner authentication failed: {str(e)}"}), 500


@auth_bp.route("/logout", methods=["POST"])
def logout():
    user = get_current_user(request)
    ip_addr = request.remote_addr or "127.0.0.1"
    logout_user(user, ip_addr)
    return jsonify({
        "success": True,
        "message": "You have been logged out successfully.",
        "data": None
    }), 200


@auth_bp.route("/me", methods=["GET"])
def get_me():
    user = get_current_user(request)
    if not user:
        return jsonify({"success": False, "message": "Not authenticated"}), 401
    return jsonify({
        "success": True,
        "data": {
            "user": serialize_doc(user)
        }
    }), 200
