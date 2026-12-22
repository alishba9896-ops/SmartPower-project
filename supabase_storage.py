"""Supabase PostgREST storage, authenticated with the current user's access token."""

import json
import os
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen


class SupabaseStorageError(RuntimeError):
    """Raised when a Supabase database operation fails."""


def _request(path, access_token, method="GET", params=None, payload=None, prefer=None):
    supabase_url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    anon_key = os.environ.get("SUPABASE_ANON_KEY", "")
    if not supabase_url or not anon_key:
        raise SupabaseStorageError("Supabase database storage requires SUPABASE_URL and SUPABASE_ANON_KEY.")

    url = f"{supabase_url}/rest/v1/{path}"
    if params:
        url += "?" + urlencode(params, doseq=True)
    headers = {
        "apikey": anon_key,
        "Authorization": f"Bearer {access_token}",
        "Accept": "application/json",
    }
    data = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload, allow_nan=False).encode("utf-8")
    if prefer:
        headers["Prefer"] = prefer

    try:
        with urlopen(Request(url, data=data, headers=headers, method=method), timeout=15) as response:
            body = response.read()
    except HTTPError as error:
        try:
            detail = error.read().decode("utf-8", errors="replace")
        except OSError:
            detail = ""
        suffix = f": {detail}" if detail else ""
        raise SupabaseStorageError(
            f"Supabase database request failed (HTTP {error.code}){suffix}"
        ) from error
    except (URLError, TimeoutError, OSError) as error:
        raise SupabaseStorageError("Supabase database could not be reached.") from error

    if not body:
        return None
    try:
        return json.loads(body.decode("utf-8"))
    except (json.JSONDecodeError, UnicodeDecodeError) as error:
        raise SupabaseStorageError("Supabase returned an invalid database response.") from error


def _user_filter(user_id):
    return [("user_id", f"eq.{user_id}")]


def load_appliances(user_id, access_token):
    return _request(
        "appliances",
        access_token,
        params=[
            ("select", "position,name,wattage,quantity,hours,importance"),
            *_user_filter(user_id),
            ("order", "position.asc"),
        ],
    )


def replace_appliances(user_id, access_token, rows):
    _request("rpc/replace_user_appliances", access_token, method="POST",
             payload={"p_rows": rows})


def load_readings(user_id, access_token):
    return _request(
        "daily_readings",
        access_token,
        params=[
            ("select", "date,kwh,source"),
            *_user_filter(user_id),
            ("order", "date.asc"),
        ],
    )


def replace_readings(user_id, access_token, rows):
    _request("rpc/replace_user_readings", access_token, method="POST",
             payload={"p_rows": rows})


def append_predictions(user_id, access_token, rows):
    if not rows:
        return
    records = [{**row, "user_id": user_id} for row in rows]
    _request("predictions", access_token, method="POST", payload=records,
             prefer="return=minimal")


def load_settings(user_id, access_token):
    rows = _request(
        "user_settings",
        access_token,
        params=[
            ("select", "tariff,currency,budget_kwh"),
            *_user_filter(user_id),
            ("limit", "1"),
        ],
    )
    return rows[0] if rows else None


def save_settings(user_id, access_token, settings):
    row = {**settings, "user_id": user_id}
    _request("user_settings", access_token, method="POST",
             params=[("on_conflict", "user_id")], payload=row,
             prefer="resolution=merge-duplicates,return=minimal")


def erase_user_data(user_id, access_token):
    _request("rpc/erase_user_data", access_token, method="POST",
             payload={"p_user_id": user_id})
