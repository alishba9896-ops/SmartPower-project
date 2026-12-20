"""
api.py
------
Flask REST API for the SmartPower React GUI.

Run:   python api.py          (API on http://127.0.0.1:5000)
If frontend/dist exists (after `npm run build`), this server also serves the GUI,
so http://127.0.0.1:5000 shows the full application.
"""
import functools
import os

from flask import Flask, jsonify, request, send_from_directory

import data_manager as dm
import services as sv

DIST = os.path.join(dm.base_dir(), "frontend", "dist")
app = Flask(__name__, static_folder=None)


@app.after_request
def add_cors(response):
    # Allows the Vite dev server (another port) to call the API during development.
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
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
