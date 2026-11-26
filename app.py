import os
import sys
from datetime import datetime, timedelta
from flask import (
    Flask,
    request,
    jsonify,
    send_from_directory,
    redirect,
    make_response
)

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
if hasattr(sys.stderr, "reconfigure"):
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")

from config import (
    PORT,
    SECRET_KEY,
    UPLOAD_DIR,
    FRONTEND_DIR,
    ensure_single_owner
)

from routes.auth_routes import auth_bp
from routes.admin_routes import admin_bp
from routes.course_routes import course_bp, enrollment_bp
from routes.material_routes import material_bp
from routes.profile_routes import profile_bp
from routes.ats_routes import ats_bp
from routes.ai_routes import ai_bp
from routes.test_routes import test_bp

app = Flask(__name__, static_folder=None)
app.secret_key = SECRET_KEY

# Session Cookie Configuration
app.config["SESSION_COOKIE_HTTPONLY"] = True
app.config["SESSION_COOKIE_SAMESITE"] = "Lax"
app.config["SESSION_COOKIE_SECURE"] = False  # Local development
app.config["PERMANENT_SESSION_LIFETIME"] = timedelta(days=7)
app.config["MAX_CONTENT_LENGTH"] = 60 * 1024 * 1024  # 60 MB file upload limit


# CORS & Cache-Control Middleware
@app.after_request
def apply_headers(response):
    # CORS headers for local API and frontend requests
    origin = request.headers.get("Origin", "")
    if origin:
        response.headers["Access-Control-Allow-Origin"] = origin
        response.headers["Access-Control-Allow-Credentials"] = "true"
        response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, PATCH, DELETE, OPTIONS"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"

    # Prevent HTML, CSS, JS, and sensitive back-button page caching
    path = request.path
    if (
        path == "/"
        or path.endswith(".html")
        or path.endswith(".css")
        or path.endswith(".js")
        or path in ("/owner", "/admin", "/owner-login")
        or path.startswith("/pages/")
        or path.startswith("/css/")
        or path.startswith("/js/")
    ):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate, max-age=0, private"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"

    return response


# Register API Blueprints
app.register_blueprint(auth_bp, url_prefix="/api/auth")
app.register_blueprint(admin_bp, url_prefix="/api/admin")
app.register_blueprint(course_bp, url_prefix="/api/courses")
app.register_blueprint(enrollment_bp, url_prefix="/api/enrollments")
app.register_blueprint(material_bp, url_prefix="/api/materials")
app.register_blueprint(profile_bp, url_prefix="/api/profile")
app.register_blueprint(ats_bp, url_prefix="/api/ats")
app.register_blueprint(ai_bp, url_prefix="/api/ai")
app.register_blueprint(test_bp, url_prefix="/api/tests")

# Initialize single owner account and seed collections on startup (works for both gunicorn and python app.py)
try:
    ensure_single_owner()
    from services.course_service import seed_default_courses
    from services.material_service import seed_default_materials
    from services.test_service import seed_default_tests
    seed_default_courses()
    seed_default_materials()
    seed_default_tests()
except Exception as _init_err:
    print(f"[AUTH] Startup note: Database initialization deferred: {_init_err}")


# API Health Check Endpoint
@app.route("/api/test", methods=["GET"])
def health_check():
    return jsonify({
        "success": True,
        "message": "HireReady Full-Stack Python API is active and operational 🚀",
        "timestamp": datetime.utcnow().isoformat()
    }), 200


# Navigation Shortcuts & Redirects
@app.route("/", methods=["GET"])
def index():
    return redirect("/pages/login.html")


@app.route("/owner", methods=["GET"])
@app.route("/admin", methods=["GET"])
def owner_shortcut():
    return redirect("/pages/owner-dashboard.html")


@app.route("/owner-login", methods=["GET"])
def owner_login_shortcut():
    return redirect("/pages/owner-login.html")


# Serve Uploaded Files (Avatars, Materials, Resumes)
@app.route("/uploads/<path:filename>", methods=["GET"])
def serve_uploads(filename):
    return send_from_directory(UPLOAD_DIR, filename)


# Serve Frontend Static Directory & HTML Pages
@app.route("/<path:path>", methods=["GET"])
def serve_frontend(path):
    # Check if exact file exists in frontend
    full_path = os.path.join(FRONTEND_DIR, path)
    if os.path.exists(full_path) and os.path.isfile(full_path):
        return send_from_directory(FRONTEND_DIR, path)

    # API 404 fallback
    if path.startswith("api/"):
        return jsonify({"success": False, "message": f"API endpoint not found: {request.method} /{path}"}), 404

    # Default fallback to login
    return redirect("/pages/login.html")


if __name__ == "__main__":
    print("")
    print("=================================================")
    print(">> HIREREADY FULL-STACK PYTHON PLATFORM RUNNING")
    print(f">> Website & API:  http://localhost:{PORT}")
    print(f">> Health Check:   http://localhost:{PORT}/api/test")
    print(">> Frontend Path:  Static directory mounted")
    print("=================================================")
    print("")

    # Verify and ensure single owner exists in MongoDB
    ensure_single_owner()

    app.run(host="0.0.0.0", port=PORT, debug=False)
