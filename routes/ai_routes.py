from flask import Blueprint, request, jsonify
from services.auth_service import get_current_user
from services.ai_service import (
    chat_with_career_coach,
    evaluate_mock_interview,
    execute_code_sandbox,
    get_ai_status
)

ai_bp = Blueprint("ai", __name__)


@ai_bp.route("/status", methods=["GET"])
def ai_status():
    return jsonify({
        "success": True,
        "data": get_ai_status()
    }), 200


@ai_bp.route("/chat", methods=["POST"])
def ai_chat():
    user = get_current_user(request)
    data = request.get_json(silent=True) or {}
    message = data.get("message", "")
    history = data.get("history") or []
    context = data.get("context") or {}

    response = chat_with_career_coach(
        message,
        user_context=user,
        history=history,
        page_context=context
    )
    return jsonify({
        "success": True,
        "data": response
    }), 200


@ai_bp.route("/interview-evaluate", methods=["POST"])
def interview_evaluate():
    user = get_current_user(request)
    data = request.get_json(silent=True) or {}
    question = data.get("question", "")
    answer = data.get("answer", "")
    role = user.get("targetRole", "Software Engineer") if user else "Software Engineer"

    result = evaluate_mock_interview(question, answer, target_role=role)
    return jsonify({
        "success": True,
        "message": "AI interview evaluation completed.",
        "data": result
    }), 200


@ai_bp.route("/execute-code", methods=["POST"])
def execute_code():
    data = request.get_json(silent=True) or {}
    language = data.get("language", "python")
    code = data.get("code", "")
    stdin = data.get("stdin", "")

    result = execute_code_sandbox(language, code, stdin_input=stdin)
    return jsonify({
        "success": True,
        "data": result
    }), 200
