"""
prediction.py
-------------
AI electricity demand prediction with Linear Regression (scikit-learn).

Features for every day:
    day_number   - days since the first reading (captures long-term trend)
    day_of_week  - 0=Monday ... 6=Sunday
    is_weekend   - 1 for Saturday/Sunday
    lag1         - consumption of the previous day
    roll7        - average of the previous 7 days (needs >= 3 known days)

Leakage control:
    * lag1 / roll7 only use days BEFORE the day being predicted (shift(1)).
    * Train/test split is chronological: the oldest ~80% trains the model,
      the newest ~20% tests it. No shuffling.
    * Missing days are left as gaps (never invented); rows lacking features are skipped.
"""
from datetime import datetime

import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error

import data_manager as dm
import ui
from ui import say as print

FEATURES = ["day_number", "day_of_week", "is_weekend", "lag1", "roll7"]
MIN_USABLE_ROWS = 14
FORECAST_DAYS = 7


def to_calendar_series(readings):
    """Daily series covering every calendar day between first and last reading (NaN = missing)."""
    series = readings.set_index("date")["kwh"].sort_index()
    return series.reindex(pd.date_range(series.index.min(), series.index.max(), freq="D"))


def build_feature_table(series):
    table = pd.DataFrame({"kwh": series})
    table["day_number"] = (table.index - series.index[0]).days
    table["day_of_week"] = table.index.dayofweek
    table["is_weekend"] = (table["day_of_week"] >= 5).astype(int)
    previous = table["kwh"].shift(1)
    table["lag1"] = previous
    table["roll7"] = previous.rolling(7, min_periods=3).mean()
    return table


def train_and_evaluate(usable):
    """Chronological split, fit on the past, test on the newest days."""
    n_rows = len(usable)
    n_test = max(5, int(round(n_rows * 0.2)))
    split = n_rows - n_test
    train, test = usable.iloc[:split], usable.iloc[split:]
    model = LinearRegression().fit(train[FEATURES], train["kwh"])
    predicted = model.predict(test[FEATURES])
    return {
        "n_train": len(train),
        "n_test": len(test),
        "mae": float(mean_absolute_error(test["kwh"], predicted)),
        "rmse": float(np.sqrt(mean_squared_error(test["kwh"], predicted))),
        # naive baseline "tomorrow = today": a useful yardstick for the model
        "naive_mae": float(mean_absolute_error(test["kwh"], test["lag1"])),
        "test_mean": float(test["kwh"].mean()),
    }


def assess_reliability(n_readings, n_usable, metrics):
    """Rate reliability from the amount of history and the test error."""
    levels = ["Low", "Moderate", "Good"]
    if n_usable < 30:
        level = 0
    elif n_usable < 60:
        level = 1
    else:
        level = 2
    error_pct = metrics["mae"] / metrics["test_mean"] * 100 if metrics["test_mean"] > 0 else float("inf")
    if error_pct > 20:
        level = max(level - 1, 0)
    notes = [f"History: {n_readings} readings ({n_usable} usable training/testing days)."]
    if n_usable < 30:
        notes.append("Less than about a month of usable history - treat forecasts as rough guidance.")
    elif n_usable < 60:
        notes.append("One to two months of history is acceptable; more data will improve stability.")
    else:
        notes.append("Two or more months of history gives the model a reasonable basis.")
    notes.append(f"Average test error is {error_pct:.1f}% of typical daily use.")
    if error_pct > 20:
        notes.append("The error is high, so reliability was lowered.")
    if metrics["mae"] > metrics["naive_mae"]:
        notes.append("The model did not beat the naive 'same as yesterday' baseline on the test period.")
    notes.append("The test measures one-day-ahead accuracy; the 7-day forecast reuses its own earlier "
                 "predictions, so later days are less certain.")
    return levels[level], notes


def forecast_next_days(model, series, days=FORECAST_DAYS):
    """Recursive forecast: each predicted day becomes history for the next day's features."""
    history = series.copy()
    results = []
    first_day = series.index[0]
    for _ in range(days):
        day = history.index[-1] + pd.Timedelta(days=1)
        window = history.iloc[-7:]
        roll7 = window.mean() if window.count() >= 3 else history.dropna().tail(7).mean()
        features = pd.DataFrame([{
            "day_number": (day - first_day).days,
            "day_of_week": day.dayofweek,
            "is_weekend": int(day.dayofweek >= 5),
            "lag1": history.iloc[-1],
            "roll7": roll7,
        }])[FEATURES]
        value = max(float(model.predict(features)[0]), 0.0)
        history.loc[day] = value
        results.append((day, value))
    return pd.DataFrame(results, columns=["date", "predicted_kwh"])


def run_prediction():
    dm.print_header("AI ELECTRICITY DEMAND PREDICTION (Linear Regression)")
    readings = dm.load_readings()
    if readings.empty:
        if not dm.offer_sample_data():
            return
        readings = dm.load_readings()
    dm.synthetic_warning(readings)

    series = to_calendar_series(readings)
    features = build_feature_table(series)
    usable = features.dropna(subset=FEATURES + ["kwh"])
    if len(usable) < MIN_USABLE_ROWS:
        print(f"\n  Not enough history for a reliable model.")
        print(f"  Usable days: {len(usable)} (need at least {MIN_USABLE_ROWS}); readings stored: {len(readings)}.")
        print("  Please record at least 3 weeks of CONSECUTIVE daily readings (menu option 3) or import a dataset.")
        return

    with ui.spinner("Training Linear Regression on your history", 1.3):
        metrics = train_and_evaluate(usable)
        level, notes = assess_reliability(len(readings), len(usable), metrics)

        # Final model: refit on every usable day so the forecast uses all the history.
        final_model = LinearRegression().fit(usable[FEATURES], usable["kwh"])
        forecast = forecast_next_days(final_model, series)

    ui.subtitle(f"Model evaluation (chronological split: {metrics['n_train']} training days -> "
                f"{metrics['n_test']} newest days for testing)")
    print(f"    MAE  (mean absolute error)    : {metrics['mae']:.2f} kWh")
    print(f"    RMSE (root mean squared error): {metrics['rmse']:.2f} kWh")
    print(f"    Naive baseline MAE (yesterday): {metrics['naive_mae']:.2f} kWh")

    ui.subtitle("Next 7 days forecast")
    table = forecast.copy()
    table["Day"] = table["date"].dt.strftime("%A")
    table["Date"] = table["date"].dt.strftime("%Y-%m-%d")
    table["Predicted kWh"] = table["predicted_kwh"].astype(float)
    dm.print_table(table[["Date", "Day", "Predicted kWh"]])
    print()
    ui.bars([(f"{d:%a %d %b}", v) for d, v in zip(forecast["date"], forecast["predicted_kwh"])], unit="kWh")
    total = forecast["predicted_kwh"].sum()
    print()
    ui.typewriter(f"  Expected total for the 7 days: {total:.2f} kWh (average {total / 7:.2f} kWh/day)", style="bold")
    settings = dm.load_settings()
    if settings["tariff"]:
        print(f"  Estimated energy cost at your tariff: {dm.format_money(total * settings['tariff'], settings)} "
              "(energy charge only)")

    print(f"\n  Reliability: {level.upper()}")
    for note in notes:
        print(f"    - {note}")

    has_synthetic = (readings["source"] == "synthetic").any()
    note = "includes SYNTHETIC demo data" if has_synthetic else "real/imported readings"
    dm.save_predictions(pd.DataFrame({
        "generated_on": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "target_date": forecast["date"].dt.strftime("%Y-%m-%d"),
        "predicted_kwh": forecast["predicted_kwh"].round(3),
        "data_note": note,
    }))
    print("\n  Predictions saved to data/predictions.csv")
