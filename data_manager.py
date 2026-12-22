"""
data_manager.py
---------------
Shared helpers for SmartPower:
  * CSV storage (appliances, daily readings, predictions, settings)
  * safe loading of missing / corrupted files
  * validated console input helpers
  * the "Daily Electricity Record Management" menu
  * an example-data generator for exploring the application
"""
import json
import math
import os
import shutil
from contextvars import ContextVar, Token
from datetime import date, datetime, timedelta

import numpy as np
import pandas as pd

import ui
import supabase_storage as db
from ui import say as print

IMPORTANCE_LEVELS = ["Essential", "Important", "Optional"]
APPLIANCE_COLUMNS = ["name", "wattage", "quantity", "hours", "importance"]
READING_COLUMNS = ["date", "kwh", "source"]
PREDICTION_COLUMNS = ["generated_on", "target_date", "predicted_kwh", "data_note"]
VALID_SOURCES = ["real", "imported", "synthetic"]
MAX_DAILY_KWH = 1000.0  # sanity limit for one household day
_USER_SCOPE = ContextVar("smartpower_user_scope", default=None)


def set_user_scope(user_id, access_token=None):
    return _USER_SCOPE.set((user_id, access_token))


def reset_user_scope(token: Token):
    _USER_SCOPE.reset(token)


def _scope_values():
    scope = _USER_SCOPE.get()
    return scope if scope else (None, None)


def _database_scope():
    user_id, access_token = _scope_values()
    backend = os.environ.get("SMARTPOWER_STORAGE_BACKEND", "auto").strip().lower()
    if backend not in ("auto", "supabase", "filesystem"):
        raise ValueError("SMARTPOWER_STORAGE_BACKEND must be auto, supabase or filesystem.")
    if backend == "filesystem":
        return None
    if access_token:
        return user_id, access_token
    if backend == "supabase":
        raise db.SupabaseStorageError("Supabase storage requires a signed-in user.")
    return None


# --------------------------------------------------------------------------
# Paths (functions, so tests can redirect storage with environment variables)
# --------------------------------------------------------------------------
def base_dir():
    return os.path.dirname(os.path.abspath(__file__))


def data_dir():
    root = os.environ.get("SMARTPOWER_DATA_DIR", os.path.join(base_dir(), "data"))
    user_id, _ = _scope_values()
    if user_id:
        return os.path.join(root, "users", user_id)
    return root


def charts_dir():
    if _USER_SCOPE.get():
        return os.path.join(data_dir(), "charts")
    return os.environ.get("SMARTPOWER_CHARTS_DIR", os.path.join(base_dir(), "reports", "charts"))


def appliances_path():
    return os.path.join(data_dir(), "appliances.csv")


def readings_path():
    return os.path.join(data_dir(), "daily_readings.csv")


def predictions_path():
    return os.path.join(data_dir(), "predictions.csv")


def settings_path():
    return os.path.join(data_dir(), "settings.json")


def ensure_storage():
    """Create folders and empty CSV files (with headers) when they do not exist."""
    os.makedirs(charts_dir(), exist_ok=True)
    if _database_scope():
        return
    os.makedirs(data_dir(), exist_ok=True)
    for path, columns in [
        (appliances_path(), APPLIANCE_COLUMNS),
        (readings_path(), READING_COLUMNS),
        (predictions_path(), PREDICTION_COLUMNS),
    ]:
        if not os.path.exists(path):
            pd.DataFrame(columns=columns).to_csv(path, index=False)


# --------------------------------------------------------------------------
# Console input helpers
# --------------------------------------------------------------------------
def ask(prompt):
    return input(ui.prompt(prompt)).strip()


def print_header(title):
    ui.header(title)


def pause():
    try:
        input(ui.prompt("\nPress Enter to continue..."))
    except EOFError:
        pass


def read_text(prompt, allow_blank=False):
    while True:
        value = ask(prompt)
        if value or allow_blank:
            return value
        print("  Input cannot be empty.")


def read_number(prompt, low=None, high=None, low_inclusive=False,
                integer=False, allow_blank=False):
    """Read a number and keep asking until it is valid. Returns None for blank when allowed."""
    while True:
        text = ask(prompt)
        if text == "" and allow_blank:
            return None
        try:
            value = float(text.replace(",", ""))
        except ValueError:
            print("  Please enter a valid number.")
            continue
        if not math.isfinite(value):
            print("  Please enter a finite number.")
            continue
        if integer and value != int(value):
            print("  Please enter a whole number.")
            continue
        if low is not None and (value < low or (value == low and not low_inclusive)):
            print(f"  Value must be {'at least' if low_inclusive else 'greater than'} {low:g}.")
            continue
        if high is not None and value > high:
            print(f"  Value must not be greater than {high:g}.")
            continue
        return int(value) if integer else value


def read_date(prompt, default=None):
    """Read a YYYY-MM-DD date that is not in the future. Blank returns `default` if given."""
    while True:
        text = ask(prompt)
        if text == "" and default is not None:
            return pd.Timestamp(default).normalize()
        try:
            parsed = datetime.strptime(text, "%Y-%m-%d")
        except ValueError:
            print("  Please use the format YYYY-MM-DD (example: 2025-03-15).")
            continue
        if parsed.date() > date.today():
            print("  Readings cannot be recorded for a future date.")
            continue
        return pd.Timestamp(parsed).normalize()


def confirm(prompt):
    while True:
        answer = ask(prompt + " (y/n): ").lower()
        if answer in ("y", "yes"):
            return True
        if answer in ("n", "no"):
            return False
        print("  Please answer y or n.")


def print_table(df, indent="  "):
    """Print a DataFrame as a bordered, colour-coded table (floats with 2 decimals)."""
    ui.table(df, indent)


def format_money(value, settings=None):
    settings = settings if settings is not None else load_settings()
    return f"{settings.get('currency', '')} {value:,.2f}".strip()


# --------------------------------------------------------------------------
# Loading / saving CSV files
# --------------------------------------------------------------------------
def _backup_corrupted(path):
    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup = f"{path}.corrupted_{stamp}"
    try:
        shutil.copy(path, backup)
        return backup
    except OSError:
        return None


def _read_csv(path, required_columns):
    """Read a CSV. Returns an empty frame (and keeps a backup) if the file is unusable."""
    ensure_storage()
    name = os.path.basename(path)
    try:
        df = pd.read_csv(path)
    except pd.errors.EmptyDataError:
        return pd.DataFrame(columns=required_columns)
    except Exception as exc:  # corrupted / unreadable file
        backup = _backup_corrupted(path)
        print(f"  Warning: {name} could not be read ({exc.__class__.__name__}). "
              f"Starting with an empty table." + (f" A backup was saved as {os.path.basename(backup)}." if backup else ""))
        return pd.DataFrame(columns=required_columns)
    missing = [c for c in required_columns if c not in df.columns]
    if missing:
        backup = _backup_corrupted(path)
        print(f"  Warning: {name} is missing columns {missing}. Starting with an empty table."
              + (f" A backup was saved as {os.path.basename(backup)}." if backup else ""))
        return pd.DataFrame(columns=required_columns)
    return df


def load_appliances():
    scope = _database_scope()
    if scope:
        user_id, access_token = scope
        rows = db.load_appliances(user_id, access_token)
        raw = pd.DataFrame(rows, columns=APPLIANCE_COLUMNS)
    else:
        raw = _read_csv(appliances_path(), APPLIANCE_COLUMNS)
    if raw.empty:
        return pd.DataFrame(columns=APPLIANCE_COLUMNS)
    df = raw[APPLIANCE_COLUMNS].copy()
    df["name"] = df["name"].astype(str).str.strip()
    for column in ["wattage", "quantity", "hours"]:
        df[column] = pd.to_numeric(df[column], errors="coerce")
    df["importance"] = df["importance"].astype(str).str.strip().str.title()
    valid = (
        (df["name"] != "") & (df["name"].str.lower() != "nan")
        & (df["wattage"] > 0) & (df["quantity"] > 0) & (df["quantity"] % 1 == 0)
        & (df["hours"] > 0) & (df["hours"] <= 24)
        & df["importance"].isin(IMPORTANCE_LEVELS)
    )
    dropped = int((~valid).sum())
    if dropped:
        print(f"  Warning: {dropped} invalid appliance row(s) in appliances.csv were ignored.")
    df = df[valid].copy()
    df["quantity"] = df["quantity"].astype(int)
    return df.reset_index(drop=True)


def save_appliances(df):
    scope = _database_scope()
    if scope:
        user_id, access_token = scope
        rows = df[APPLIANCE_COLUMNS].to_dict("records")
        db.replace_appliances(user_id, access_token, rows)
        return
    ensure_storage()
    df[APPLIANCE_COLUMNS].to_csv(appliances_path(), index=False)


def load_readings():
    """Load daily readings: columns date (Timestamp), kwh (float), source (real/imported/synthetic)."""
    scope = _database_scope()
    if scope:
        user_id, access_token = scope
        rows = db.load_readings(user_id, access_token)
        raw = pd.DataFrame(rows, columns=READING_COLUMNS)
    else:
        raw = _read_csv(readings_path(), ["date", "kwh"])
    if raw.empty:
        return pd.DataFrame({"date": pd.Series(dtype="datetime64[ns]"),
                             "kwh": pd.Series(dtype=float),
                             "source": pd.Series(dtype=str)})
    df = raw.copy()
    df["date"] = pd.to_datetime(df["date"], errors="coerce").dt.normalize()
    df["kwh"] = pd.to_numeric(df["kwh"], errors="coerce")
    if "source" not in df.columns:
        df["source"] = "real"
    df["source"] = df["source"].astype(str).str.strip().str.lower()
    df.loc[~df["source"].isin(VALID_SOURCES), "source"] = "real"
    valid = (df["date"].notna() & df["kwh"].notna() & (df["kwh"] >= 0)
             & (df["kwh"] <= MAX_DAILY_KWH) & (df["date"] <= pd.Timestamp(date.today())))
    dropped = int((~valid).sum())
    if dropped:
        print(f"  Warning: {dropped} invalid reading row(s) in daily_readings.csv were ignored.")
    df = df[valid][READING_COLUMNS]
    df = df.drop_duplicates("date", keep="last").sort_values("date").reset_index(drop=True)
    return df


def save_readings(df):
    scope = _database_scope()
    if scope:
        user_id, access_token = scope
        out = df[READING_COLUMNS].copy().sort_values("date")
        out["date"] = pd.to_datetime(out["date"]).dt.strftime("%Y-%m-%d")
        out["kwh"] = out["kwh"].astype(float).round(3)
        db.replace_readings(user_id, access_token, out.to_dict("records"))
        return
    ensure_storage()
    out = df[READING_COLUMNS].copy().sort_values("date")
    out["date"] = out["date"].dt.strftime("%Y-%m-%d")
    out["kwh"] = out["kwh"].astype(float).round(3)
    out.to_csv(readings_path(), index=False)


def save_predictions(new_rows):
    """Append prediction history to predictions.csv."""
    scope = _database_scope()
    if scope:
        user_id, access_token = scope
        rows = new_rows[PREDICTION_COLUMNS].copy()
        rows["generated_on"] = pd.to_datetime(rows["generated_on"]).dt.strftime("%Y-%m-%dT%H:%M:%S")
        rows["target_date"] = pd.to_datetime(rows["target_date"]).dt.strftime("%Y-%m-%d")
        db.append_predictions(user_id, access_token, rows.to_dict("records"))
        return
    ensure_storage()
    try:
        old = pd.read_csv(predictions_path())
    except Exception:
        old = pd.DataFrame(columns=PREDICTION_COLUMNS)
    combined = new_rows if old.empty else pd.concat([old, new_rows], ignore_index=True)
    combined[PREDICTION_COLUMNS].to_csv(predictions_path(), index=False)


def load_settings():
    defaults = {"tariff": None, "currency": "", "budget_kwh": None}
    scope = _database_scope()
    if scope:
        user_id, access_token = scope
        stored = db.load_settings(user_id, access_token)
        if stored:
            defaults.update({k: stored[k] for k in defaults if k in stored})
    else:
        try:
            with open(settings_path(), "r", encoding="utf-8") as handle:
                stored = json.load(handle)
            if isinstance(stored, dict):
                defaults.update({k: stored[k] for k in defaults if k in stored})
        except (OSError, ValueError):
            pass
    tariff = defaults["tariff"]
    if not isinstance(tariff, (int, float)) or isinstance(tariff, bool) or not math.isfinite(tariff) or tariff <= 0:
        defaults["tariff"] = None
    budget = defaults["budget_kwh"]
    if not isinstance(budget, (int, float)) or isinstance(budget, bool) or not math.isfinite(budget) or budget <= 0:
        defaults["budget_kwh"] = None
    return defaults


def save_settings(settings):
    scope = _database_scope()
    if scope:
        user_id, access_token = scope
        db.save_settings(user_id, access_token, settings)
        return
    ensure_storage()
    with open(settings_path(), "w", encoding="utf-8") as handle:
        json.dump(settings, handle, indent=2)


def erase_storage():
    """Erase the current user's records from the configured storage backend."""
    scope = _database_scope()
    if scope:
        user_id, access_token = scope
        db.erase_user_data(user_id, access_token)
        return
    for path in (appliances_path(), readings_path(), predictions_path(), settings_path()):
        if os.path.exists(path):
            os.remove(path)
    ensure_storage()


# --------------------------------------------------------------------------
# Synthetic demonstration data (always labelled source = "synthetic")
# --------------------------------------------------------------------------
def generate_synthetic_readings(days=90, base_kwh=None, seed=42):
    """
    Simulate `days` of daily kWh ending yesterday: base load + weekend uplift +
    slow upward trend + random noise + a few random spikes.
    This is DEMONSTRATION data only and is stored with source = 'synthetic'.
    """
    rng = np.random.default_rng(seed)
    base = base_kwh if base_kwh and base_kwh > 1 else 10.0
    dates = pd.date_range(end=pd.Timestamp(date.today() - timedelta(days=1)), periods=days)
    weekday_uplift = np.array([0, 0, 0, 0, 0.05, 0.12, 0.10]) * base  # Mon..Sun
    trend = np.linspace(0, 0.08 * base, days)
    noise = rng.normal(0, 0.06 * base, days)
    kwh = base + weekday_uplift[dates.day_of_week] + trend + noise
    spikes = rng.random(days) < 0.05
    kwh = np.where(spikes, kwh * rng.uniform(1.4, 1.7, days), kwh)
    kwh = np.clip(kwh, 0.5, None)
    return pd.DataFrame({"date": dates, "kwh": np.round(kwh, 2), "source": "synthetic"})


def _append_rows(df, new_rows):
    return new_rows.copy() if df.empty else pd.concat([df, new_rows], ignore_index=True)


def create_sample_dataset(days=90):
    readings = load_readings()
    appliances = load_appliances()
    base = None
    if not appliances.empty:
        base = float((appliances["wattage"] * appliances["quantity"] * appliances["hours"]).sum() / 1000)
    synthetic = generate_synthetic_readings(days, base)
    synthetic = synthetic[~synthetic["date"].isin(readings["date"])]
    save_readings(_append_rows(readings, synthetic))
    print(f"\n  Added {len(synthetic)} example reading(s) for exploring SmartPower.")
    print("  Example readings are not meter readings; use your own records for household-specific results.")
    print("  Remove them any time from: Daily Electricity Record Management > Remove example readings.")


def synthetic_warning(readings):
    if not readings.empty and (readings["source"] == "synthetic").any():
        count = int((readings["source"] == "synthetic").sum())
        print(f"\n  [i] {count} of {len(readings)} readings are example records, not meter readings.")
        print("      Use your own records for household-specific results.")


def offer_sample_data():
    """Used when a feature needs data and none exists. Returns True if sample data was created."""
    print("\n  No daily readings are stored yet.")
    print("  You can add real readings (menu option 3) or import a CSV file.")
    if confirm("  Add 90 days of example readings to explore the analysis features?"):
        create_sample_dataset()
        return True
    return False


# --------------------------------------------------------------------------
# Daily Electricity Record Management (menu option 3)
# --------------------------------------------------------------------------
def _find_date_column(columns):
    for column in columns:
        if column.strip().lower() in ("date", "day", "datetime"):
            return column
    return None


def _find_kwh_column(columns):
    names = ("kwh", "consumption", "usage", "energy", "energy_kwh", "consumption_kwh")
    for column in columns:
        if column.strip().lower() in names:
            return column
    return None


def add_reading():
    readings = load_readings()
    day = read_date("Date of reading (YYYY-MM-DD, Enter = today): ", default=date.today())
    kwh = read_number("Electricity used that day in kWh: ", low=0, high=MAX_DAILY_KWH, low_inclusive=True)
    existing = readings[readings["date"] == day]
    if not existing.empty:
        print(f"  A record already exists for {day:%Y-%m-%d}: {existing['kwh'].iloc[0]:.2f} kWh "
              f"(source: {existing['source'].iloc[0]}).")
        if not confirm("  Replace the existing record with the new value?"):
            print("  No changes made.")
            return
        readings.loc[readings["date"] == day, ["kwh", "source"]] = [kwh, "real"]
    else:
        row = pd.DataFrame([{"date": day, "kwh": kwh, "source": "real"}])
        readings = _append_rows(readings, row)
    save_readings(readings)
    print(f"  Saved: {day:%Y-%m-%d} = {kwh:.2f} kWh.")


def view_readings():
    readings = load_readings()
    if readings.empty:
        print("  No readings stored yet.")
        return
    text = ask("  How many of the latest records to show? (Enter = 30, 'all' = everything): ").lower()
    shown = readings
    if text != "all":
        try:
            count = int(text) if text else 30
            shown = readings.tail(max(count, 1))
        except ValueError:
            shown = readings.tail(30)
    table = shown.copy()
    table["date"] = table["date"].dt.strftime("%Y-%m-%d")
    table = table.rename(columns={"date": "Date", "kwh": "kWh", "source": "Source"})
    print_table(table)
    print(f"\n  Showing {len(shown)} of {len(readings)} stored readings.")
    synthetic_warning(readings)


def update_reading():
    readings = load_readings()
    if readings.empty:
        print("  No readings stored yet.")
        return
    day = read_date("Date of the record to update (YYYY-MM-DD): ")
    match = readings["date"] == day
    if not match.any():
        print("  No record exists for that date.")
        return
    print(f"  Current value: {readings.loc[match, 'kwh'].iloc[0]:.2f} kWh")
    kwh = read_number("New value in kWh: ", low=0, high=MAX_DAILY_KWH, low_inclusive=True)
    readings.loc[match, ["kwh", "source"]] = [kwh, "real"]
    save_readings(readings)
    print("  Record updated.")


def delete_reading():
    readings = load_readings()
    if readings.empty:
        print("  No readings stored yet.")
        return
    day = read_date("Date of the record to delete (YYYY-MM-DD): ")
    match = readings["date"] == day
    if not match.any():
        print("  No record exists for that date.")
        return
    if confirm(f"  Delete the record for {day:%Y-%m-%d} ({readings.loc[match, 'kwh'].iloc[0]:.2f} kWh)?"):
        save_readings(readings[~match])
        print("  Record deleted.")
    else:
        print("  No changes made.")


def import_readings():
    path = read_text("Path of the CSV file to import (needs a date column and a kWh column): ")
    path = os.path.expanduser(path.strip('"').strip("'"))
    if not os.path.isfile(path):
        print("  File not found.")
        return
    try:
        incoming = pd.read_csv(path)
    except Exception as exc:
        print(f"  The file could not be read as CSV ({exc.__class__.__name__}).")
        return
    date_col = _find_date_column(incoming.columns)
    kwh_col = _find_kwh_column(incoming.columns)
    if date_col is None or kwh_col is None:
        print("  Could not find the required columns. Expected a 'date' column and a 'kwh' column "
              "(or consumption/usage/energy).")
        return
    frame = pd.DataFrame({
        "date": pd.to_datetime(incoming[date_col], errors="coerce").dt.normalize(),
        "kwh": pd.to_numeric(incoming[kwh_col], errors="coerce"),
    })
    valid = (frame["date"].notna() & frame["kwh"].notna() & (frame["kwh"] >= 0)
             & (frame["kwh"] <= MAX_DAILY_KWH) & (frame["date"] <= pd.Timestamp(date.today())))
    skipped = int((~valid).sum())
    frame = frame[valid].drop_duplicates("date", keep="last")
    frame["source"] = "imported"
    if frame.empty:
        print("  No valid rows were found in the file.")
        return
    readings = load_readings()
    duplicates = frame["date"].isin(readings["date"])
    overwrite = False
    if duplicates.any():
        print(f"  {int(duplicates.sum())} imported date(s) already exist in your records.")
        overwrite = confirm("  Overwrite the existing records with the imported values? (n = keep existing)")
    if not overwrite:
        frame = frame[~duplicates]
    else:
        readings = readings[~readings["date"].isin(frame["date"])]
    save_readings(_append_rows(readings, frame))
    print(f"  Imported {len(frame)} reading(s). Skipped {skipped} invalid row(s).")


def remove_synthetic():
    readings = load_readings()
    count = int((readings["source"] == "synthetic").sum()) if not readings.empty else 0
    if count == 0:
        print("  There are no example readings stored.")
        return
    if confirm(f"  Remove all {count} example readings (manual and imported records are kept)?"):
        save_readings(readings[readings["source"] != "synthetic"])
        print("  Example readings removed.")


def run_record_manager():
    while True:
        print_header("DAILY ELECTRICITY RECORD MANAGEMENT")
        print("  1. Add a daily reading")
        print("  2. View readings")
        print("  3. Update a reading")
        print("  4. Delete a reading")
        print("  5. Import readings from a CSV file")
        print("  6. Add example readings")
        print("  7. Remove example readings")
        print("  8. Back to main menu")
        choice = ask("Choose an option (1-8): ")
        if choice == "1":
            add_reading()
        elif choice == "2":
            view_readings()
        elif choice == "3":
            update_reading()
        elif choice == "4":
            delete_reading()
        elif choice == "5":
            import_readings()
        elif choice == "6":
            create_sample_dataset()
        elif choice == "7":
            remove_synthetic()
        elif choice == "8":
            return
        else:
            print("  Invalid choice. Please enter a number from 1 to 8.")
