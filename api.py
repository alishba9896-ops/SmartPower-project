"""
api.py
------
Flask REST API for the SmartPower React GUI.

Run:   python api.py          (API on http://127.0.0.1:5000)
If frontend/dist exists (after `npm run build`), this server also serves the GUI,
so http://127.0.0.1:5000 shows the full application.
"""
import functools
import json
import os
import re
import uuid
from urllib.error import HTTPError, URLError
from urllib.request import Request as URLRequest, urlopen

from dotenv import load_dotenv
from flask import Flask, g, jsonify, request, send_from_directory

import data_manager as dm
import sample_data
import services as sv

load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))

DIST = os.path.join(dm.base_dir(), "frontend", "dist")
app = Flask(__name__, static_folder=None)


class SupabaseAuthUnavailable(Exception):
    pass


def verify_supabase_access_token(token):
    supabase_url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    anon_key = os.environ.get("SUPABASE_ANON_KEY", "")
    if not supabase_url or not anon_key:
        raise SupabaseAuthUnavailable("Supabase authentication is not configured.")

    auth_request = URLRequest(
        f"{supabase_url}/auth/v1/user",
        headers={"apikey": anon_key, "Authorization": f"Bearer {token}", "Accept": "application/json"},
    )
    try:
        with urlopen(auth_request, timeout=5) as response:
            user = json.loads(response.read().decode("utf-8"))
    except HTTPError as error:
        if error.code in (400, 401, 403):
            return None
        raise SupabaseAuthUnavailable("Supabase authentication could not be reached.") from error
    except (URLError, TimeoutError, OSError, json.JSONDecodeError, UnicodeDecodeError) as error:
        raise SupabaseAuthUnavailable("Supabase authentication could not be reached.") from error

    user_id = user.get("id") if isinstance(user, dict) else None
    try:
        return str(uuid.UUID(user_id))
    except (ValueError, TypeError, AttributeError):
        return None


@app.before_request
def require_supabase_user():
    if not request.path.startswith("/api/") or request.path == "/api/health" or request.method == "OPTIONS":
        return None

    authorization = request.headers.get("Authorization", "")
    match = re.fullmatch(r"Bearer\s+(\S+)", authorization, flags=re.IGNORECASE)
    if not match:
        return jsonify(error="Sign in to access this resource."), 401

    try:
        user_id = verify_supabase_access_token(match.group(1))
    except SupabaseAuthUnavailable as error:
        app.logger.warning("Supabase auth unavailable: %s", error)
        return jsonify(error=str(error)), 503

    if not user_id:
        return jsonify(error="Your session is invalid or expired. Sign in again."), 401

    g.smartpower_user_scope = dm.set_user_scope(user_id, match.group(1))
    return None


@app.teardown_request
def clear_user_scope(_error=None):
    scope_token = getattr(g, "smartpower_user_scope", None)
    if scope_token is not None:
        dm.reset_user_scope(scope_token)


@app.after_request
def add_cors(response):
    # Allows the Vite dev server (another port) to call the API during development.
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
    return response


def endpoint(function):
    """Wrap a route: JSON in/out, friendly errors, never a crash page."""
    @functools.wraps(function)
    def wrapper(*args, **kwargs):
        try:
            result = function(*args, **kwargs)
            body, code = result if isinstance(result, tuple) else (result, 200)
            return jsonify(sv.jsonable(body)), code
        except sv.ValidationError as error:
            return jsonify(error=str(error)), 400
        except sv.ConflictError as error:
            return jsonify(error=str(error), conflict=True), 409
        except sv.NotFoundError as error:
            return jsonify(error=str(error)), 404
        except Exception as error:  # keep the server alive
            app.logger.exception("Unexpected error")
            return jsonify(error=f"Server error: {error.__class__.__name__}: {error}"), 500
    return wrapper


def body():
    return request.get_json(silent=True) or {}


@app.route("/api/health")
@endpoint
def health():
    return {"status": "ok", "app": "SmartPower"}


@app.route("/config.js")
def frontend_config():
    config = {
        "supabaseUrl": os.environ.get("SUPABASE_URL", ""),
        "supabaseAnonKey": os.environ.get("SUPABASE_ANON_KEY", ""),
    }
    return app.response_class(
        f"window.SMARTPOWER_CONFIG = {json.dumps(config)};",
        mimetype="application/javascript",
        headers={"Cache-Control": "no-store"},
    )


@app.route("/api/dashboard")
@endpoint
def dashboard():
    return sv.dashboard_result()


# ---- appliances ----
@app.route("/api/appliances", methods=["GET"])
@endpoint
def appliances_list():
    return sv.list_appliances()


@app.route("/api/appliances", methods=["POST"])
@endpoint
def appliances_add():
    return sv.add_appliance(body()), 201


@app.route("/api/appliances/<int:index>", methods=["PUT"])
@endpoint
def appliances_update(index):
    return sv.update_appliance(index, body())


@app.route("/api/appliances/<int:index>", methods=["DELETE"])
@endpoint
def appliances_delete(index):
    return sv.delete_appliance(index)


# ---- readings ----
@app.route("/api/readings", methods=["GET"])
@endpoint
def readings_list():
    return sv.list_readings()


@app.route("/api/readings", methods=["POST"])
@endpoint
def readings_save():
    payload = body()
    return sv.save_reading(payload, overwrite=bool(payload.get("overwrite"))), 201


@app.route("/api/readings/<day>", methods=["DELETE"])
@endpoint
def readings_delete(day):
    return sv.delete_reading(day)


@app.route("/api/readings/import", methods=["POST"])
@endpoint
def readings_import():
    return sv.import_readings(body())


@app.route("/api/export")
@endpoint
def export_route():
    return sv.export_all()


@app.route("/api/data", methods=["DELETE"])
@endpoint
def erase_route():
    return sv.erase_all()


@app.route("/api/sample-data", methods=["POST"])
@endpoint
def load_sample_data_route():
    if not dm.load_appliances().empty or not dm.load_readings().empty:
        raise sv.ConflictError("Demo data can only be loaded into an empty workspace.")

    appliances = sample_data.example_appliances()
    readings = sample_data.example_readings(days=120)
    dm.save_appliances(appliances)
    dm.save_readings(readings)
    return {
        "status": "ok",
        "appliance_count": len(appliances),
        "reading_count": len(readings),
    }, 201


# ---- AI features ----
@app.route("/api/prediction")
@endpoint
def prediction_route():
    return sv.prediction_result()


@app.route("/api/models")
@endpoint
def models_route():
    return sv.model_lab_result()


@app.route("/api/anomaly")
@endpoint
def anomaly_route():
    return sv.anomaly_result()


@app.route("/api/anomaly/check", methods=["POST"])
@endpoint
def anomaly_check():
    return sv.check_reading(body())


@app.route("/api/recommendations")
@endpoint
def recommendations_route():
    return sv.recommendations_result()


@app.route("/api/backup", methods=["POST"])
@endpoint
def backup_route():
    return sv.backup_result(body())


# ---- bill and reports ----
@app.route("/api/settings", methods=["GET"])
@endpoint
def settings_get():
    return sv.get_settings()


@app.route("/api/settings", methods=["PUT"])
@endpoint
def settings_put():
    return sv.set_settings(body())


@app.route("/api/bill")
@endpoint
def bill_route():
    return sv.bill_result()


@app.route("/api/reports")
@endpoint
def reports_route():
    return sv.reports_result()


# ---- serve the built React app when it exists ----
@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def frontend(path):
    if path.startswith("api/"):
        return jsonify(error="Unknown API route."), 404
    if os.path.isdir(DIST):
        target = os.path.join(DIST, path)
        if path and os.path.isfile(target):
            return send_from_directory(DIST, path)
        return send_from_directory(DIST, "index.html")
    return jsonify(message="SmartPower API is running. Build the frontend (npm run build) or start it with "
                           "npm run dev inside the frontend folder."), 200


if __name__ == "__main__":
    dm.ensure_storage()
    host = os.environ.get("HOST", "127.0.0.1")
    port = int(os.environ.get("PORT", "5000"))
    print(f"SmartPower API running at http://{host}:{port}")
    app.run(host=host, port=port, debug=False)
