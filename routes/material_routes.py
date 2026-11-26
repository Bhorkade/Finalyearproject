from flask import Blueprint, request, jsonify, send_file
from services.auth_service import get_current_user
from services.material_service import (
    get_materials,
    get_material_by_id,
    upload_material,
    record_download,
    update_material,
    toggle_publish_material,
    delete_material
)

material_bp = Blueprint("materials", __name__)


def require_owner(req):
    user = get_current_user(req)
    if not user:
        return None, (jsonify({"success": False, "message": "Authentication required."}), 401)
    if user.get("role") != "owner":
        return None, (jsonify({"success": False, "message": "Access denied: Owner privileges required."}), 403)
    return user, None


@material_bp.route("", methods=["GET"])
def list_materials():
    user = get_current_user(request)
    is_owner = bool(user and user.get("role") == "owner")
    search = request.args.get("search")
    category = request.args.get("category")
    course_id = request.args.get("course")

    materials = get_materials(is_owner=is_owner, search=search, category=category, course_id=course_id)
    return jsonify({"success": True, "data": {"materials": materials, "count": len(materials)}}), 200


@material_bp.route("/<material_id>", methods=["GET"])
def get_one_material(material_id):
    user = get_current_user(request)
    is_owner = bool(user and user.get("role") == "owner")

    material = get_material_by_id(material_id, is_owner=is_owner)
    if not material:
        return jsonify({"success": False, "message": "Study material not found"}), 404
    return jsonify({"success": True, "data": {"material": material}}), 200


@material_bp.route("/<material_id>/download", methods=["GET"])
def download_file(material_id):
    try:
        disk_path, orig_filename = record_download(material_id)
        return send_file(disk_path, as_attachment=True, download_name=orig_filename)
    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 404
    except Exception as e:
        return jsonify({"success": False, "message": f"Download failed: {str(e)}"}), 500


@material_bp.route("", methods=["POST"])
def add_material():
    owner, err = require_owner(request)
    if err:
        return err

    file = request.files.get("file")
    data = request.form.to_dict()

    try:
        new_mat = upload_material(file, data, owner)
        return jsonify({
            "success": True,
            "message": "Study material uploaded successfully!",
            "data": {"material": new_mat}
        }), 201
    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to upload material: {str(e)}"}), 500


@material_bp.route("/<material_id>", methods=["PUT"])
def edit_material(material_id):
    owner, err = require_owner(request)
    if err:
        return err
    try:
        data = request.get_json(silent=True) or request.form.to_dict()
        updated = update_material(material_id, data, owner)
        return jsonify({
            "success": True,
            "message": "Study material updated successfully!",
            "data": {"material": updated}
        }), 200
    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to update material: {str(e)}"}), 500


@material_bp.route("/<material_id>/publish", methods=["PATCH"])
def toggle_publish(material_id):
    owner, err = require_owner(request)
    if err:
        return err
    try:
        mat = toggle_publish_material(material_id, owner)
        state_label = "published" if mat.get("isPublished") else "moved to drafts"
        return jsonify({
            "success": True,
            "message": f"Study material {state_label} successfully.",
            "data": {"material": mat}
        }), 200
    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to toggle visibility: {str(e)}"}), 500


@material_bp.route("/<material_id>", methods=["DELETE"])
def remove_material(material_id):
    owner, err = require_owner(request)
    if err:
        return err
    try:
        delete_material(material_id, owner)
        return jsonify({
            "success": True,
            "message": "Study material deleted successfully.",
            "data": None
        }), 200
    except ValueError as ve:
        return jsonify({"success": False, "message": str(ve)}), 400
    except Exception as e:
        return jsonify({"success": False, "message": f"Failed to delete material: {str(e)}"}), 500
