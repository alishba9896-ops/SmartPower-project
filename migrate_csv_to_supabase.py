
"""Migrate local per-account CSV/JSON files into Supabase tables.

Run after applying supabase/schema.sql:
    python migrate_csv_to_supabase.py
"""

import json
import os
import uuid
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import pandas as pd
from dotenv import load_dotenv

import data_manager as dm


ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / ".env")


def _request(path, service_key, method="GET", params=None, payload=None, prefer=None):
    base_url = os.environ.get("SUPABASE_URL", "").rstrip("/")

    if not base_url or not service_key:
        raise RuntimeError(
            "Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before migrating."
        )

    url = f"{base_url}/{path}"

    if params:
        url += "?" + urlencode(params, doseq=True)

    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Accept": "application/json",
    }

    data = None

    if payload is not None:
        headers["Content-Type"] = "application/json"
        data = json.dumps(payload, allow_nan=False).encode("utf-8")

    if prefer:
        headers["Prefer"] = prefer

    try:
        with urlopen(
            Request(url, data=data, headers=headers, method=method),
            timeout=20
        ) as response:
            body = response.read()

    except HTTPError as error:
        detail = error.read().decode("utf-8", errors="replace")

        raise RuntimeError(
            f"Supabase migration request failed (HTTP {error.code}): {detail}"
        ) from error

    except (URLError, TimeoutError, OSError) as error:
        raise RuntimeError(
            "Could not reach Supabase during migration."
        ) from error

    return json.loads(body.decode("utf-8")) if body else None


def _account_exists(user_id, service_key):
    """Check whether the local account exists in Supabase Auth."""

    try:
        user = _request(
            f"auth/v1/admin/users/{user_id}",
            service_key
        )

    except RuntimeError as error:
        message = str(error)

        if "HTTP 404" in message and "user_not_found" in message:
            return False

        raise RuntimeError(
            f"Could not verify Supabase account {user_id}: {error}"
        ) from error

    if isinstance(user, dict) and isinstance(user.get("user"), dict):
        user = user["user"]

    return isinstance(user, dict) and user.get("id") == user_id


def _delete_user_rows(table, user_id, service_key):
    _request(
        f"rest/v1/{table}",
        service_key,
        method="DELETE",
        params=[("user_id", f"eq.{user_id}")],
        prefer="return=minimal"
    )


def _insert_user_rows(table, rows, service_key, conflict_columns=None):
    if not rows:
        return

    params = (
        [("on_conflict", conflict_columns)]
        if conflict_columns else None
    )

    _request(
        f"rest/v1/{table}",
        service_key,
        method="POST",
        params=params,
        payload=rows,
        prefer="resolution=merge-duplicates,return=minimal"
    )


def migrate_account(user_id, service_key):

    if not _account_exists(user_id, service_key):
        raise RuntimeError(
            f"No Supabase Auth account exists for local data directory {user_id}."
        )

    # Load this user's local data.
    scope = dm.set_user_scope(user_id)

    try:
        appliances = dm.load_appliances()
        readings = dm.load_readings()
        settings = dm.load_settings()

        prediction_path = Path(dm.predictions_path())

        predictions = (
            pd.read_csv(prediction_path)
            if prediction_path.exists()
            else pd.DataFrame()
        )

    finally:
        dm.reset_user_scope(scope)

    # Prepare appliance records.
    appliance_rows = [
        {
            "user_id": user_id,
            "position": position,
            "name": str(row.name),
            "wattage": float(row.wattage),
            "quantity": int(row.quantity),
            "hours": float(row.hours),
            "importance": str(row.importance),
        }
        for position, row in enumerate(
            appliances.itertuples(index=False)
        )
    ]

    # Prepare electricity reading records.
    reading_rows = [
        {
            "user_id": user_id,
            "date": row.date.strftime("%Y-%m-%d"),
            "kwh": float(row.kwh),
            "source": str(row.source),
        }
        for row in readings.itertuples(index=False)
    ]

    # Replace this user's existing records.
    _delete_user_rows("appliances", user_id, service_key)

    _insert_user_rows(
        "appliances",
        appliance_rows,
        service_key,
        "user_id,position"
    )

    _delete_user_rows("daily_readings", user_id, service_key)

    _insert_user_rows(
        "daily_readings",
        reading_rows,
        service_key,
        "user_id,date"
    )

    _delete_user_rows("user_settings", user_id, service_key)

    _insert_user_rows(
        "user_settings",
        [{**settings, "user_id": user_id}],
        service_key,
        "user_id"
    )

    _delete_user_rows("predictions", user_id, service_key)

    # Prepare prediction records.
    prediction_rows = []

    if not predictions.empty:

        for row in predictions[
            dm.PREDICTION_COLUMNS
        ].itertuples(index=False):

            prediction_rows.append({
                "user_id": user_id,
                "generated_on": str(row.generated_on),
                "target_date": pd.Timestamp(
                    row.target_date
                ).strftime("%Y-%m-%d"),
                "predicted_kwh": float(row.predicted_kwh),
                "data_note": str(row.data_note),
            })

    _insert_user_rows(
        "predictions",
        prediction_rows,
        service_key
    )

    return (
        len(appliance_rows),
        len(reading_rows),
        len(prediction_rows)
    )


def main():

    service_key = os.environ.get(
        "SUPABASE_SERVICE_ROLE_KEY",
        ""
    )

    if not service_key:
        raise RuntimeError(
            "SUPABASE_SERVICE_ROLE_KEY is missing from .env."
        )

    accounts_dir = ROOT / "data" / "users"

    if not accounts_dir.is_dir():
        raise RuntimeError(
            f"No per-account local data directory found at {accounts_dir}."
        )

    directories = sorted(
        path for path in accounts_dir.iterdir()
        if path.is_dir()
    )

    if not directories:
        print("No per-account local data found; nothing to migrate.")
        return

    migrated = 0
    skipped = 0
    failed = 0

    print(f"\nFound {len(directories)} local account folders.")
    print("Checking accounts in Supabase...\n")

    for directory in directories:

        try:
            user_id = str(uuid.UUID(directory.name))

        except ValueError as error:
            raise RuntimeError(
                f"Unexpected account directory name: {directory.name}"
            ) from error

        print(f"Checking account: {user_id}")

        try:
            if not _account_exists(user_id, service_key):

                print(
                    f"SKIPPED: {user_id} "
                    "does not exist in Supabase Auth.\n"
                )

                skipped += 1
                continue

            appliance_count, reading_count, prediction_count = (
                migrate_account(user_id, service_key)
            )

            print(
                f"MIGRATED: {user_id}\n"
                f"  Appliances: {appliance_count}\n"
                f"  Readings: {reading_count}\n"
                f"  Predictions: {prediction_count}\n"
            )

            migrated += 1

        except Exception as error:

            print(
                f"FAILED: {user_id}\n"
                f"  Reason: {error}\n"
            )

            failed += 1

    print("=" * 45)
    print("MIGRATION SUMMARY")
    print("=" * 45)
    print(f"Successfully migrated: {migrated}")
    print(f"Skipped (no Supabase account): {skipped}")
    print(f"Failed: {failed}")
    print("=" * 45)

    print("\nLocal CSV/JSON files have not been deleted.")


if __name__ == "__main__":
    main()
