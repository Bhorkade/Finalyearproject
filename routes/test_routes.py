from flask import Blueprint, request, jsonify
from services.auth_service import get_current_user
from services.test_service import (
    get_all_tests,
    get_test_details,
    create_test,
    update_test,
    delete_test,
    submit_test,
    get_test_submissions,
    get_student_test_history
)

test_bp = Blueprint("tests", __name__)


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


@test_bp.route("", methods=["GET"])
@test_bp.route("/", methods=["GET"])
def list_tests():
    user = get_current_user(request)
    try:
        tests = get_all_tests(user=user)
        return jsonify({"success": True, "data": {"tests": tests, "count": len(tests)}}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to retrieve assessments: {str(e)}"}), 500


@test_bp.route("/<test_id>", methods=["GET"])
def get_test(test_id):
    user = get_current_user(request)
    try:
        test = get_test_details(test_id, user=user)
        if not test:
            return jsonify({"success": False, "message": "Assessment not found."}), 404
        return jsonify({"success": True, "data": {"test": test}}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to retrieve test details: {str(e)}"}), 500


@test_bp.route("", methods=["POST"])
@test_bp.route("/", methods=["POST"])
def schedule_test():
    owner, err = require_owner(request)
    if err:
        return err

    data = request.get_json() or {}
    try:
        new_test = create_test(data, admin_user=owner)
        return jsonify({
            "success": True,
            "message": "Assessment scheduled and published successfully!",
            "data": {"test": new_test}
        }), 201
    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to schedule assessment: {str(e)}"}), 500


@test_bp.route("/<test_id>", methods=["PUT"])
def edit_test(test_id):
    owner, err = require_owner(request)
    if err:
        return err

    data = request.get_json() or {}
    try:
        updated = update_test(test_id, data, admin_user=owner)
        if not updated:
            return jsonify({"success": False, "message": "Assessment not found."}), 404
        return jsonify({
            "success": True,
            "message": "Assessment updated successfully!",
            "data": {"test": updated}
        }), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to update assessment: {str(e)}"}), 500


@test_bp.route("/<test_id>", methods=["DELETE"])
def remove_test(test_id):
    owner, err = require_owner(request)
    if err:
        return err

    try:
        success = delete_test(test_id)
        if not success:
            return jsonify({"success": False, "message": "Assessment not found."}), 404
        return jsonify({"success": True, "message": "Assessment and submissions deleted successfully."}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to delete assessment: {str(e)}"}), 500


@test_bp.route("/<test_id>/submit", methods=["POST"])
def submit_student_test(test_id):
    user, err = require_auth(request)
    if err:
        return err

    data = request.get_json() or {}
    answers = data.get("answers", {})
    time_spent = data.get("time_spent_seconds", 0)

    try:
        result = submit_test(test_id, student_user=user, answers=answers, time_spent_seconds=time_spent)
        return jsonify({
            "success": True,
            "message": "Assessment submitted and graded successfully!",
            "data": {"result": result}
        }), 200
    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to submit assessment: {str(e)}"}), 500


@test_bp.route("/<test_id>/submissions", methods=["GET"])
def view_test_submissions(test_id):
    owner, err = require_owner(request)
    if err:
        return err

    try:
        data = get_test_submissions(test_id)
        return jsonify({"success": True, "data": data}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to retrieve submissions: {str(e)}"}), 500


@test_bp.route("/student/history", methods=["GET"])
def student_history():
    user, err = require_auth(request)
    if err:
        return err

    try:
        student_id = user.get("_id") or user.get("id")
        history = get_student_test_history(student_id)
        return jsonify({"success": True, "data": {"history": history, "count": len(history)}}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to retrieve test history: {str(e)}"}), 500
