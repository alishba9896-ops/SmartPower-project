"""
sample_data.py
--------------
DUMMY (synthetic) dataset for demonstrating SmartPower.

Everything produced here is simulated. It is stored with source = 'synthetic' and is
never presented as real household data.

Run this file to (re)create the CSV files in sample_data/:
    python sample_data.py
"""
import os
from datetime import date, timedelta

import numpy as np
import pandas as pd

import data_manager as dm

# name, watts per unit, quantity, hours/day, importance
DUMMY_APPLIANCES = [
    ("Refrigerator", 150, 1, 24, "Essential"),
    ("WiFi Router", 12, 1, 24, "Essential"),
    ("LED Lights", 10, 10, 6, "Essential"),
    ("Ceiling Fan", 75, 4, 10, "Important"),
    ("Air Conditioner", 1500, 1, 8, "Important"),
    ("Water Pump", 750, 1, 1, "Important"),
    ("Laptop", 65, 2, 6, "Important"),
    ("Television", 100, 1, 5, "Optional"),
    ("Washing Machine", 500, 1, 1, "Optional"),
    ("Iron", 1000, 1, 0.5, "Optional"),
    ("Microwave Oven", 1200, 1, 0.5, "Optional"),
    ("Water Dispenser", 100, 1, 8, "Optional"),
    ("Phone Chargers", 10, 4, 3, "Optional"),
]


def dummy_appliances():
    return pd.DataFrame(DUMMY_APPLIANCES, columns=dm.APPLIANCE_COLUMNS)


def dummy_readings(days=120, end=None, seed=7):
    """
    Simulated daily kWh for `days` days ending on `end` (default: yesterday).
    Pattern: base load + gentle seasonal wave + weekend uplift + slow trend + noise
    + a few random high-usage spikes, with 2-3 days missing (to show gap handling).
    """
    rng = np.random.default_rng(seed)
    end = end or (date.today() - timedelta(days=1))
    dates = pd.date_range(end=pd.Timestamp(end), periods=days)
    base = 21.0
    seasonal = 2.5 * np.sin(np.arange(days) / 30.0)
    weekend = np.where(dates.dayofweek >= 5, 2.2, 0.0)
    trend = np.linspace(0, 1.5, days)
    noise = rng.normal(0, 1.1, days)
    kwh = base + seasonal + weekend + trend + noise
    spikes = rng.random(days) < 0.04
    kwh = np.where(spikes, kwh * rng.uniform(1.35, 1.6, days), kwh)
    frame = pd.DataFrame({"date": dates, "kwh": np.round(np.clip(kwh, 3, None), 2), "source": "synthetic"})
    missing = rng.choice(np.arange(10, days - 2), size=min(3, max(days - 12, 0)), replace=False)
    return frame.drop(index=frame.index[missing]).reset_index(drop=True)


def write_sample_csv_files(folder=None):
    folder = folder or os.path.join(dm.base_dir(), "sample_data")
    os.makedirs(folder, exist_ok=True)
    dummy_appliances().to_csv(os.path.join(folder, "dummy_appliances.csv"), index=False)
    readings = dummy_readings(150, end=date(2026, 11, 28))
    out = readings[["date", "kwh"]].copy()
    out["date"] = out["date"].dt.strftime("%Y-%m-%d")
    out.to_csv(os.path.join(folder, "dummy_daily_readings.csv"), index=False)
    return folder


if __name__ == "__main__":
    print("Dummy dataset written to:", write_sample_csv_files())
