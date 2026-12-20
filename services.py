"""
services.py
-----------
Pure (no console input/output) versions of SmartPower's features. The Flask API (api.py)
calls these functions and the React GUI shows the results. They reuse the same algorithms
as the console app: prediction.py, anomaly_detection.py, recommendations.py,
backup_planner.py, reports.py, consumption.py.
"""
import calendar
import io
import math
import os
from datetime import date, datetime

import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import accuracy_score, confusion_matrix, precision_recall_fscore_support
from sklearn.tree import DecisionTreeClassifier

import anomaly_detection as ad
import backup_planner as bp
import bill_calculator
import consumption as cons
import data_manager as dm
import models
import prediction
import recommendations as rec
import reports


class ValidationError(Exception):
    pass


class ConflictError(Exception):
    pass


class NotFoundError(Exception):
    pass


def jsonable(obj):
    """Convert numpy / pandas values into plain JSON-safe Python values (NaN -> None)."""
    if isinstance(obj, dict):
        return {str(k): jsonable(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [jsonable(v) for v in obj]
    if isinstance(obj, (pd.Timestamp, datetime, date)):
        return obj.strftime("%Y-%m-%d")
    if isinstance(obj, np.bool_):
        return bool(obj)
    if isinstance(obj, np.integer):
        return int(obj)
    if isinstance(obj, (float, np.floating)):
        value = float(obj)
        return None if math.isnan(value) or math.isinf(value) else round(value, 4)
    return obj


# --------------------------------------------------------------------------
# Validation helpers
# --------------------------------------------------------------------------
def _number(payload, key, label, low=None, high=None, low_inclusive=False, integer=False):
    raw = payload.get(key)
    if isinstance(raw, bool) or raw is None or raw == "":
        raise ValidationError(f"{label} is required and must be a number.")
    try:
        value = float(raw)
    except (TypeError, ValueError):
        raise ValidationError(f"{label} must be a number.")
    if not math.isfinite(value):
        raise ValidationError(f"{label} must be a finite number.")
    if integer and value != int(value):
        raise ValidationError(f"{label} must be a whole number.")
    if low is not None and (value < low or (value == low and not low_inclusive)):
        raise ValidationError(f"{label} must be {'at least' if low_inclusive else 'greater than'} {low:g}.")
    if high is not None and value > high:
        raise ValidationError(f"{label} must not be greater than {high:g}.")
    return int(value) if integer else value


def _date(raw, label="Date"):
    try:
        parsed = datetime.strptime(str(raw), "%Y-%m-%d")
    except ValueError:
        raise ValidationError(f"{label} must use the format YYYY-MM-DD.")
    if parsed.date() > date.today():
        raise ValidationError("Readings cannot be recorded for a future date.")
    return pd.Timestamp(parsed).normalize()


# --------------------------------------------------------------------------
# Appliances
# --------------------------------------------------------------------------
def list_appliances():
    df = dm.load_appliances()
    if df.empty:
        return {"appliances": [], "totals": {"daily": 0, "weekly": 0, "monthly": 0}}
    df = df.copy()
    df["id"] = range(len(df))
    df["daily_kwh"] = cons.appliance_energy_kwh(df["wattage"], df["quantity"], df["hours"])
    total = float(df["daily_kwh"].sum())
    df["share_pct"] = df["daily_kwh"] / total * 100 if total > 0 else 0.0
    df["weekly_kwh"] = df["daily_kwh"] * cons.DAYS_PER_WEEK
    df["monthly_kwh"] = df["daily_kwh"] * cons.DAYS_PER_MONTH
    return {"appliances": df.to_dict("records"),
            "totals": {"daily": total, "weekly": total * 7, "monthly": total * cons.DAYS_PER_MONTH}}


def _clean_appliance(payload, df, ignore_id=None):
    name = str(payload.get("name", "")).strip()
    if not name or len(name) > 60:
        raise ValidationError("Appliance name is required (up to 60 characters).")
    for index, existing in df["name"].items():
        if index != ignore_id and existing.strip().lower() == name.lower():
            raise ValidationError("An appliance with that name already exists.")
    importance = str(payload.get("importance", "")).strip().title()
    if importance not in dm.IMPORTANCE_LEVELS:
        raise ValidationError("Importance must be Essential, Important or Optional.")
    return {"name": name,
            "wattage": float(_number(payload, "wattage", "Wattage", low=0, high=100000)),
            "quantity": int(_number(payload, "quantity", "Quantity", low=0, high=1000, integer=True)),
            "hours": float(_number(payload, "hours", "Daily usage hours", low=0, high=24)),
            "importance": importance}


def add_appliance(payload):
    df = dm.load_appliances()
    row = _clean_appliance(payload, df)
    new = pd.DataFrame([row])
    dm.save_appliances(new if df.empty else pd.concat([df, new], ignore_index=True))
    return row


def update_appliance(index, payload):
    df = dm.load_appliances()
    if index < 0 or index >= len(df):
        raise NotFoundError("Appliance not found.")
    row = _clean_appliance(payload, df, ignore_id=index)
    for key, value in row.items():
        df.loc[index, key] = value
    dm.save_appliances(df)
    return row


def delete_appliance(index):
    df = dm.load_appliances()
    if index < 0 or index >= len(df):
        raise NotFoundError("Appliance not found.")
    dm.save_appliances(df.drop(index=index).reset_index(drop=True))
    return {"deleted": True}


# --------------------------------------------------------------------------
# Daily readings
# --------------------------------------------------------------------------
def list_readings():
    df = dm.load_readings()
    rows = [] if df.empty else df.assign(date=df["date"].dt.strftime("%Y-%m-%d")).to_dict("records")
    return {"readings": rows, "count": len(df)}


def save_reading(payload, overwrite=False):
    day = _date(payload.get("date"))
    kwh = _number(payload, "kwh", "Electricity reading (kWh)", low=0, high=dm.MAX_DAILY_KWH, low_inclusive=True)
    df = dm.load_readings()
    match = df["date"] == day
    if match.any() and not overwrite:
        raise ConflictError(f"A record for {day:%Y-%m-%d} already exists ({df.loc[match, 'kwh'].iloc[0]:.2f} kWh). "
                            "Confirm to replace it.")
    if match.any():
        df.loc[match, ["kwh", "source"]] = [kwh, "real"]
    else:
        df = dm._append_rows(df, pd.DataFrame([{"date": day, "kwh": kwh, "source": "real"}]))
    dm.save_readings(df)
    return {"date": f"{day:%Y-%m-%d}", "kwh": kwh, "source": "real"}


def delete_reading(day_text):
    day = _date(day_text)
    df = dm.load_readings()
    match = df["date"] == day
    if not match.any():
        raise NotFoundError("No record exists for that date.")
    dm.save_readings(df[~match])
    return {"deleted": True}


def import_readings(payload):
    text = payload.get("csv")
    if not isinstance(text, str) or not text.strip():
        raise ValidationError("No CSV content was received.")
    try:
        incoming = pd.read_csv(io.StringIO(text))
    except Exception:
        raise ValidationError("The file could not be read as CSV.")
    date_col, kwh_col = dm._find_date_column(incoming.columns), dm._find_kwh_column(incoming.columns)
    if date_col is None or kwh_col is None:
        raise ValidationError("The CSV needs a 'date' column and a 'kwh' (or consumption/usage/energy) column.")
    frame = pd.DataFrame({"date": pd.to_datetime(incoming[date_col], errors="coerce").dt.normalize(),
                          "kwh": pd.to_numeric(incoming[kwh_col], errors="coerce")})
    valid = (frame["date"].notna() & frame["kwh"].notna() & (frame["kwh"] >= 0) & (frame["kwh"] <= dm.MAX_DAILY_KWH)
             & (frame["date"] <= pd.Timestamp(date.today())))
    skipped = int((~valid).sum())
    frame = frame[valid].drop_duplicates("date", keep="last")
    frame["source"] = "imported"
    if frame.empty:
        raise ValidationError("No valid rows were found in the file.")
    df = dm.load_readings()
    duplicate = frame["date"].isin(df["date"])
    if bool(payload.get("overwrite")):
        df = df[~df["date"].isin(frame["date"])]
    else:
        frame = frame[~duplicate]
    dm.save_readings(dm._append_rows(df, frame))
    return {"imported": len(frame), "skipped_invalid": skipped}


def export_all():
    """Everything SmartPower stores, as one JSON-friendly dictionary (privacy: data portability)."""
    readings = dm.load_readings()
    return {"appliances": dm.load_appliances().to_dict("records"),
            "readings": [] if readings.empty else
            readings.assign(date=readings["date"].dt.strftime("%Y-%m-%d"))[["date", "kwh"]].to_dict("records"),
            "settings": dm.load_settings(), "exported_on": datetime.now().strftime("%Y-%m-%d %H:%M")}


def erase_all():
    """Delete every stored record (privacy: right to erase)."""
    for path in (dm.appliances_path(), dm.readings_path(), dm.predictions_path(), dm.settings_path()):
        if os.path.exists(path):
            os.remove(path)
    dm.ensure_storage()
    return {"erased": True}


# --------------------------------------------------------------------------
# Tariff and bill
# --------------------------------------------------------------------------
def get_settings():
    return dm.load_settings()


def set_settings(payload):
    settings = dm.load_settings()
    if payload.get("tariff") not in (None, ""):
        settings["tariff"] = float(_number(payload, "tariff", "Tariff", low=0, high=10000))
    elif "budget_kwh" not in payload:
        raise ValidationError("Tariff is required and must be a number.")
    if "currency" in payload:
        settings["currency"] = str(payload.get("currency", "")).strip()[:8]
    if payload.get("budget_kwh") not in (None, ""):
        settings["budget_kwh"] = float(_number(payload, "budget_kwh", "Monthly budget (kWh)", low=0, high=1_000_000))
    dm.save_settings(settings)
    return settings


def bill_result():
    settings = dm.load_settings()
    table = cons.build_consumption_table(dm.load_appliances())
    out = {"tariff": settings["tariff"], "currency": settings["currency"], "disclaimer": bill_calculator.DISCLAIMER}
    if settings["tariff"] is None or table.empty:
        out.update({"rows": [], "totals": None})
        return out
    tariff = settings["tariff"]
    table["daily_cost"] = table["daily_kwh"] * tariff
    table["weekly_cost"] = table["daily_cost"] * 7
    table["monthly_cost"] = table["daily_cost"] * cons.DAYS_PER_MONTH
    daily = float(table["daily_cost"].sum())
    out["rows"] = table[["name", "daily_kwh", "daily_cost", "weekly_cost", "monthly_cost", "share_pct"]].to_dict("records")
    out["totals"] = {"daily": daily, "weekly": daily * 7, "monthly": daily * cons.DAYS_PER_MONTH}
    readings = dm.load_readings()
    real = readings
    out["from_readings"] = None
    if len(real) >= 7:
        average = float(real.tail(30)["kwh"].mean())
        out["from_readings"] = {"average_kwh": average, "monthly_cost": average * cons.DAYS_PER_MONTH * tariff}
    return out


# --------------------------------------------------------------------------
# Linear regression prediction
# --------------------------------------------------------------------------
def prediction_result():
    readings = dm.load_readings()
    if readings.empty:
        return {"status": "no_data"}
    series = prediction.to_calendar_series(readings)
    usable = prediction.build_feature_table(series).dropna(subset=prediction.FEATURES + ["kwh"])
    if len(usable) < prediction.MIN_USABLE_ROWS:
        return {"status": "insufficient", "usable": len(usable), "needed": prediction.MIN_USABLE_ROWS,
                "readings": len(readings)}
    metrics = prediction.train_and_evaluate(usable)
    level, notes = prediction.assess_reliability(len(readings), len(usable), metrics)
    model = LinearRegression().fit(usable[prediction.FEATURES], usable["kwh"])
    forecast = prediction.forecast_next_days(model, series)
    dm.save_predictions(pd.DataFrame({
        "generated_on": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "target_date": forecast["date"].dt.strftime("%Y-%m-%d"),
        "predicted_kwh": forecast["predicted_kwh"].round(3),
        "data_note": f"{len(readings)} readings, {len(usable)} usable days"}))
    settings = dm.load_settings()
    total = float(forecast["predicted_kwh"].sum())
    history = readings.tail(30)
    return {
        "status": "ok", "metrics": metrics, "reliability": level, "notes": notes,
        "readings": len(readings), "usable": len(usable),
        "forecast": [{"date": d, "day": d.strftime("%A"), "kwh": v}
                     for d, v in zip(forecast["date"], forecast["predicted_kwh"])],
        "total": total, "average": total / 7,
        "cost": total * settings["tariff"] if settings["tariff"] else None, "currency": settings["currency"],
        "history": [{"date": d, "kwh": v} for d, v in zip(history["date"], history["kwh"])],
        "coefficients": dict(zip(prediction.FEATURES, [round(float(c), 4) for c in model.coef_])),
    }


# --------------------------------------------------------------------------
# Decision tree anomaly detection
# --------------------------------------------------------------------------
def _anomaly_context():
    readings = dm.load_readings()
    if readings.empty:
        return {"status": "no_data"}, None
    features = ad.build_feature_table(readings)
    if len(features) < ad.MIN_ROWS:
        return {"status": "insufficient", "usable": len(features), "needed": ad.MIN_ROWS, "readings": len(readings)}, None
    split = int(len(features) * ad.TRAIN_FRACTION)
    train, test = features.iloc[:split].copy(), features.iloc[split:].copy()
    thresholds = ad.compute_thresholds(train["kwh"])
    for part in (train, test):
        part["label"] = part["kwh"].map(lambda v: ad.label_consumption(v, thresholds))
    if train["label"].nunique() < 2:
        return {"status": "single_class", "only_class": train["label"].iloc[0], "thresholds": thresholds}, None
    tree = DecisionTreeClassifier(max_depth=3, min_samples_leaf=2, class_weight="balanced", random_state=42)
    tree.fit(train[ad.FEATURES], train["label"])
    return None, {"readings": readings, "features": features, "train": train, "test": test,
                  "thresholds": thresholds, "tree": tree}


def anomaly_result():
    problem, ctx = _anomaly_context()
    if problem:
        return problem
    tree, test, thresholds, features = ctx["tree"], ctx["test"], ctx["thresholds"], ctx["features"]
    predicted = tree.predict(test[ad.FEATURES])
    precision, recall, _, support = precision_recall_fscore_support(
        test["label"], predicted, labels=ad.CLASSES, zero_division=0)
    matrix = confusion_matrix(test["label"], predicted, labels=ad.CLASSES)
    recent = features.tail(30).copy()
    recent["category"] = tree.predict(recent[ad.FEATURES])
    recent["confidence"] = tree.predict_proba(recent[ad.FEATURES]).max(axis=1) * 100
    recent["rule"] = recent["kwh"].map(lambda v: ad.label_consumption(v, thresholds))
    recent["period"] = np.where(recent.index.isin(test.index), "test", "training")
    days = [{"date": d, "kwh": r.kwh, "category": r.category, "confidence": r.confidence, "rule": r.rule,
             "period": r.period, "attention": r.category == "High" or r.rule == "High"}
            for d, r in recent.iterrows()]
    return {
        "status": "ok",
        "thresholds": thresholds, "train_days": len(ctx["train"]), "test_days": len(test),
        "accuracy": float(accuracy_score(test["label"], predicted)),
        "classes": [{"name": c, "precision": float(p), "recall": float(r), "support": int(s)}
                    for c, p, r, s in zip(ad.CLASSES, precision, recall, support)],
        "matrix": matrix.tolist(), "labels": ad.CLASSES,
        "importance": dict(zip(ad.FEATURES, [round(float(v), 3) for v in tree.feature_importances_])),
        "days": days, "attention": [d for d in days if d["attention"]],
    }


def check_reading(payload):
    value = _number(payload, "kwh", "Reading (kWh)", low=0, high=dm.MAX_DAILY_KWH, low_inclusive=True)
    problem, ctx = _anomaly_context()
    if problem:
        return problem
    history = ctx["readings"].sort_values("date")["kwh"]
    row = pd.DataFrame([{"kwh": value, "prev_day_kwh": float(history.iloc[-1]),
                         "rolling_avg_7": float(history.tail(7).mean())}])[ad.FEATURES]
    return {"status": "ok", "category": ctx["tree"].predict(row)[0],
            "confidence": float(ctx["tree"].predict_proba(row).max() * 100),
            "rule": ad.label_consumption(value, ctx["thresholds"]), "thresholds": ctx["thresholds"]}


# --------------------------------------------------------------------------
# Recommendations
# --------------------------------------------------------------------------
def recommendations_result():
    appliances = dm.load_appliances()
    if appliances.empty:
        return {"status": "no_appliances"}
    table = cons.build_consumption_table(appliances)
    estimated = float(table["daily_kwh"].sum())
    readings = dm.load_readings()
    items, savings = rec.appliance_recommendations(table)
    items = items + rec.trend_recommendations(readings, estimated)
    settings = dm.load_settings()
    items += rec.budget_recommendations(readings, settings)
    total = sum(savings.values())
    return {"status": "ok", "estimated_daily": estimated, "recommendations": items,
            "total_saving_day": total, "total_saving_month": total * cons.DAYS_PER_MONTH,
            "money_per_month": total * cons.DAYS_PER_MONTH * settings["tariff"] if settings["tariff"] else None,
            "currency": settings["currency"],
            }


# --------------------------------------------------------------------------
# Backup planner
# --------------------------------------------------------------------------
def _plan_json(plan, items):
    hours = plan["hours"]
    essentials = [i for i in items if i["importance"] == "Essential"]
    return {
        "title": plan["title"],
        "selected": [{**i, "energy_kwh": i["power_w"] * hours / 1000.0} for i in plan["selected"]],
        "excluded": plan["excluded"], "total_w": plan["total_w"], "energy_kwh": plan["energy_kwh"],
        "remaining_w": plan["inverter_w"] - plan["total_w"],
        "remaining_kwh": plan["battery_kwh"] - plan["energy_kwh"],
        "max_runtime_h": plan["battery_kwh"] * 1000 / plan["total_w"] if plan["total_w"] > 0 else None,
        "essentials_covered": sum(1 for i in plan["selected"] if i["importance"] == "Essential"),
        "essentials_total": len(essentials), "valid": bp.plan_is_valid(plan),
    }


def backup_result(payload):
    appliances = dm.load_appliances()
    if appliances.empty:
        raise ValidationError("Add appliances first so a backup plan can be created.")
    inverter = _number(payload, "inverter_w", "Inverter power (W)", low=0, high=1_000_000)
    battery = _number(payload, "battery_kwh", "Battery energy (kWh)", low=0, high=100_000)
    hours = _number(payload, "hours", "Backup duration (hours)", low=0, high=720)
    items = bp.build_items(appliances)
    essential_idx = [i for i, item in enumerate(items) if item["importance"] == "Essential"]
    plan1 = bp.build_plan("Plan 1: Essential-only", items, essential_idx, inverter, battery, hours)
    plan2 = bp.build_plan("Plan 2: Optimized (Essential > Important > Optional)", items,
                          list(range(len(items))), inverter, battery, hours)
    usable = min(inverter, battery * 1000 / hours)
    shortfall = None
    if essential_idx and len(plan1["selected"]) < len(essential_idx):
        shortfall = sum(items[i]["power_w"] for i in essential_idx) - usable
    return {"usable_w": usable, "binding": "inverter power" if inverter <= battery * 1000 / hours else "battery energy",
            "inverter_w": inverter, "battery_kwh": battery, "hours": hours,
            "plans": [_plan_json(plan1, items), _plan_json(plan2, items)],
            "essential_shortfall_w": shortfall, "safety_notes": bp.SAFETY_NOTE}


# --------------------------------------------------------------------------
# Reports and dashboard
# --------------------------------------------------------------------------
def _comparisons(readings, stats):
    last = readings["date"].max()
    recent = readings[readings["date"] > last - pd.Timedelta(days=7)]["kwh"]
    previous = readings[(readings["date"] <= last - pd.Timedelta(days=7))
                        & (readings["date"] > last - pd.Timedelta(days=14))]["kwh"]
    out = {"last7_avg": None, "prev7_avg": None, "week_change_pct": None, "month_change_pct": None,
           "weekday_avg": None, "weekend_avg": None,
           "days_above_average": int((readings["kwh"] > stats["average"]).sum())}
    if len(recent) and len(previous) and previous.mean() > 0:
        out.update(last7_avg=float(recent.mean()), prev7_avg=float(previous.mean()),
                   week_change_pct=float((recent.mean() - previous.mean()) / previous.mean() * 100))
    months = readings.assign(m=readings["date"].dt.to_period("M")).groupby("m")["kwh"].mean()
    if len(months) >= 2 and months.iloc[-2] > 0:
        out["month_change_pct"] = float((months.iloc[-1] - months.iloc[-2]) / months.iloc[-2] * 100)
    weekend, weekday = readings[readings["date"].dt.dayofweek >= 5]["kwh"], readings[readings["date"].dt.dayofweek < 5]["kwh"]
    if len(weekend) and len(weekday):
        out.update(weekday_avg=float(weekday.mean()), weekend_avg=float(weekend.mean()))
    return out


def reports_result():
    readings = dm.load_readings()
    table = cons.build_consumption_table(dm.load_appliances())
    top = table.head(5)[["name", "importance", "daily_kwh", "monthly_kwh", "share_pct"]].to_dict("records") if not table.empty else []
    if readings.empty:
        return {"has_readings": False, "top_appliances": top}
    stats = reports.summary_statistics(readings)
    names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    weekday = readings.assign(d=readings["date"].dt.dayofweek).groupby("d")["kwh"].mean()

    def periods(freq, keep):
        frame = reports.period_summary(readings, freq).tail(keep)
        return [{"period": r["Period"], "total": r["Total kWh"], "average": r["Avg kWh/day"], "days": r["Days"]}
                for _, r in frame.iterrows()]

    return {"has_readings": True,
            "stats": stats, "history": [{"date": d, "kwh": v} for d, v in zip(readings.tail(60)["date"], readings.tail(60)["kwh"])],
            "weekly": periods("W", 8), "monthly": periods("M", 12),
            "comparisons": _comparisons(readings, stats),
            "weekday_average": [{"day": names[i], "kwh": float(v)} for i, v in weekday.items()],
            "co2": {"last30_kg": float(readings.tail(30)["kwh"].sum() * cons.CO2_KG_PER_KWH),
                    "factor": cons.CO2_KG_PER_KWH},
            "top_appliances": top}


def _budget_status(readings, settings):
    """Month-to-date use against the household's monthly kWh budget, plus a month-end projection."""
    budget = settings.get("budget_kwh")
    if not budget or readings.empty:
        return None
    last = readings["date"].max()
    month = readings[(readings["date"].dt.year == last.year) & (readings["date"].dt.month == last.month)]
    days_in_month = calendar.monthrange(last.year, last.month)[1]
    used = float(month["kwh"].sum())
    average = float(month["kwh"].mean()) if len(month) else 0.0
    projected = average * days_in_month
    return {"budget": float(budget), "used": used, "days_recorded": len(month), "days_in_month": days_in_month,
            "projected": projected, "month": last.strftime("%B %Y"), "over": projected > budget}


def dashboard_result():
    appliances = list_appliances()
    readings = dm.load_readings()
    settings = dm.load_settings()
    daily = appliances["totals"]["daily"]
    out = {"appliance_count": len(appliances["appliances"]), "estimated_daily": daily,
           "estimated_monthly": daily * cons.DAYS_PER_MONTH, "reading_count": len(readings),
           "tariff": settings["tariff"], "currency": settings["currency"],
           "monthly_cost": daily * cons.DAYS_PER_MONTH * settings["tariff"] if settings["tariff"] else None,
           "last_reading": None, "avg_7": None, "history": [], "top": [],
           "budget": _budget_status(readings, settings), "forecast_total": None, "forecast": [],
           "attention_count": 0, "co2_month_kg": None}
    if not readings.empty:
        last = readings.iloc[-1]
        out["last_reading"] = {"date": last["date"], "kwh": last["kwh"]}
        out["avg_7"] = float(readings.tail(7)["kwh"].mean())
        out["history"] = [{"date": d, "kwh": v} for d, v in zip(readings.tail(30)["date"], readings.tail(30)["kwh"])]
        out["co2_month_kg"] = float(readings.tail(30)["kwh"].sum() * cons.CO2_KG_PER_KWH)
        try:  # AI summaries are optional on the dashboard: never let them break the page
            forecast = prediction_result()
            if forecast.get("status") == "ok":
                out["forecast_total"] = forecast["total"]
                out["forecast"] = [{"date": f["date"], "kwh": f["kwh"]} for f in forecast["forecast"]]
            tendency = anomaly_result()
            if tendency.get("status") == "ok":
                out["attention_count"] = len(tendency["attention"])
        except Exception:
            app_logger_note = "dashboard AI summary skipped"  # noqa: F841
    top = sorted(appliances["appliances"], key=lambda a: a["daily_kwh"], reverse=True)[:5]
    out["top"] = [{"name": a["name"], "daily_kwh": a["daily_kwh"]} for a in top]
    return out


# --------------------------------------------------------------------------
# Model lab: permitted algorithms compared on identical data
# --------------------------------------------------------------------------
def model_lab_result():
    readings = dm.load_readings()
    if readings.empty:
        return {"status": "no_data"}
    series = prediction.to_calendar_series(readings)
    usable = prediction.build_feature_table(series).dropna(subset=prediction.FEATURES + ["kwh"])
    if len(usable) < prediction.MIN_USABLE_ROWS:
        return {"status": "insufficient", "usable": len(usable), "needed": prediction.MIN_USABLE_ROWS,
                "readings": len(readings)}
    out = {"status": "ok", "forecasting": models.compare_forecasters(usable), "features": prediction.FEATURES,
           "split": "chronological 80% train / 20% test, scalers fitted on training data only"}
    problem, ctx = _anomaly_context()
    if ctx:
        out["classification"] = models.compare_classifiers(ctx["train"], ctx["test"])
        out["tree_rules"] = models.tree_rules(ctx["tree"])
        out["thresholds"] = ctx["thresholds"]
    else:
        out["classification"] = None
        out["classification_note"] = "Not enough varied history to compare classifiers yet."
    return out
