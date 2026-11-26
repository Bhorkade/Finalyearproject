import os
from datetime import datetime
from bson import ObjectId
from flask import Blueprint, request, jsonify
from services.auth_service import get_current_user, record_activity
from services.ats_service import extract_text_from_file, analyze_resume_text
from config import resumes_col, users_col, RESUME_DIR, serialize_doc

ats_bp = Blueprint("ats", __name__)


def require_auth(req):
    user = get_current_user(req)
    if not user:
        return None, (jsonify({"success": False, "message": "Authentication required."}), 401)
    return user, None


@ats_bp.route("/analyze", methods=["POST"])
def analyze_resume():
    user, err = require_auth(request)
    if err:
        return err

    file = request.files.get("resume")
    if not file or not file.filename:
        return jsonify({"success": False, "message": "Please upload a resume file (PDF or DOCX)."}), 400

    filename = file.filename
    ext = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if ext not in ["pdf", "docx"]:
        return jsonify({"success": False, "message": "Unsupported file format. Please upload a PDF (.pdf) or Word document (.docx)."}), 400

    file_bytes = file.read()
    file_size = len(file_bytes)

    job_description = request.form.get("jobDescription", "")

    # 1. Extract text using Python engines
    try:
        extracted_text = extract_text_from_file(file_bytes, filename)
    except Exception as parse_err:
        return jsonify({"success": False, "message": f"Failed to read resume document text: {str(parse_err)}"}), 422

    if not extracted_text or len(extracted_text.strip()) < 30:
        return jsonify({
            "success": False,
            "message": "The uploaded resume appears to be empty or contains only unscannable image layers. Please upload a text-based PDF or DOCX document."
        }), 422

    # 2. Run Deterministic Python ATS Scoring Engine
    analysis = analyze_resume_text(extracted_text, job_description)

    # 3. Save Resume to uploads/resumes for archival
    unique_filename = f"resume-{str(user['_id'])}-{int(datetime.utcnow().timestamp()*1000)}.{ext}"
    try:
        with open(os.path.join(RESUME_DIR, unique_filename), "wb") as f:
            f.write(file_bytes)
    except Exception as e:
        print(f"Failed to persist resume copy: {e}")

    # 4. Save Analysis Record to MongoDB
    analysis_doc = {
        "user": ObjectId(user["_id"]),
        "filename": filename,
        "fileType": ext,
        "fileSize": file_size,
        "atsScore": analysis["atsScore"],
        "categoryScores": analysis["categoryScores"],
        "strengths": analysis["strengths"],
        "issues": analysis["issues"],
        "suggestions": analysis["suggestions"],
        "skillsFound": analysis["skillsFound"],
        "jobMatch": analysis["jobMatch"],
        "extractedTextPreview": analysis["extractedSnippet"],
        "createdAt": datetime.utcnow(),
        "updatedAt": datetime.utcnow()
    }
    insert_res = resumes_col.insert_one(analysis_doc)
    analysis_doc["_id"] = insert_res.inserted_id

    # 5. Update Student Profile with Real Calculated ATS Score
    users_col.update_one({"_id": user["_id"]}, {"$set": {"atsScore": analysis["atsScore"], "updatedAt": datetime.utcnow()}})

    # 6. Record Activity Log
    ip_addr = request.remote_addr or "127.0.0.1"
    record_activity(
        user=user,
        action="RESUME_ANALYZED",
        details=f"{user.get('name')} ran an ATS scan on '{filename}' (Score: {analysis['atsScore']}/100).",
        entity_type="Resume",
        entity_id=str(analysis_doc["_id"]),
        ip_address=ip_addr
    )

    return jsonify({
        "success": True,
        "message": "Resume analysis completed successfully!",
        "data": {
            "analysis": serialize_doc(analysis_doc),
            "score": analysis["atsScore"],
            "categoryScores": analysis["categoryScores"],
            "skillsFound": analysis["skillsFound"],
            "strengths": analysis["strengths"],
            "issues": analysis["issues"],
            "suggestions": analysis["suggestions"],
            "jobMatch": analysis["jobMatch"],
            "wordCount": analysis["wordCount"],
            "filename": filename,
            "fileSize": file_size
        }
    }), 200


@ats_bp.route("/latest", methods=["GET"])
def latest_analysis():
    user, err = require_auth(request)
    if err:
        return err
    try:
        latest = resumes_col.find_one({"user": ObjectId(user["_id"])}, sort=[("createdAt", -1)])
        return jsonify({"success": True, "data": {"analysis": serialize_doc(latest)}}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to retrieve latest analysis: {str(e)}"}), 500


@ats_bp.route("/history", methods=["GET"])
def history():
    user, err = require_auth(request)
    if err:
        return err
    try:
        records = list(resumes_col.find({"user": ObjectId(user["_id"])}).sort("createdAt", -1).limit(10))
        return jsonify({"success": True, "data": {"history": serialize_doc(records), "count": len(records)}}), 200
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to retrieve history: {str(e)}"}), 500
