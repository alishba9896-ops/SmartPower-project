"""
consumption.py
--------------
Electricity consumption calculator.

    Energy (kWh) = (Wattage x Quantity x Usage Hours) / 1000
"""
import pandas as pd

import data_manager as dm
import ui
from ui import say as print

DAYS_PER_WEEK = 7
DAYS_PER_MONTH = 30  # simple 30-day month used for estimates
CO2_KG_PER_KWH = 0.45  # approximate grid emission factor (kg CO2 per kWh); an estimate, not a measurement


def appliance_energy_kwh(wattage, quantity, hours):
    """Daily energy of one appliance entry in kWh."""
    return wattage * quantity * hours / 1000.0


def build_consumption_table(appliances):
    """Return the appliances with daily/weekly/monthly kWh and % share, biggest consumer first."""
    columns = ["name", "importance", "wattage", "quantity", "hours",
               "daily_kwh", "weekly_kwh", "monthly_kwh", "share_pct"]
    if appliances.empty:
        return pd.DataFrame(columns=columns)
    table = appliances.copy()
    table["daily_kwh"] = appliance_energy_kwh(table["wattage"], table["quantity"], table["hours"])
    table["weekly_kwh"] = table["daily_kwh"] * DAYS_PER_WEEK
    table["monthly_kwh"] = table["daily_kwh"] * DAYS_PER_MONTH
    total = table["daily_kwh"].sum()
    table["share_pct"] = table["daily_kwh"] / total * 100 if total > 0 else 0.0
    return table.sort_values("daily_kwh", ascending=False).reset_index(drop=True)[columns]


def total_consumption(table):
    daily = float(table["daily_kwh"].sum()) if not table.empty else 0.0
    return {"daily": daily, "weekly": daily * DAYS_PER_WEEK, "monthly": daily * DAYS_PER_MONTH}


def run_consumption_calculator():
    dm.print_header("ELECTRICITY CONSUMPTION CALCULATOR")
    appliances = dm.load_appliances()
    if appliances.empty:
        print("  No appliances registered. Add appliances first (menu option 1).")
        return
    with ui.spinner("Calculating electricity consumption", 0.7):
        table = build_consumption_table(appliances)
    display = table.rename(columns={
        "name": "Appliance", "importance": "Importance", "wattage": "Watts", "quantity": "Qty",
        "hours": "Hours/day", "daily_kwh": "Daily kWh", "weekly_kwh": "Weekly kWh",
        "monthly_kwh": "Monthly kWh", "share_pct": "Share %"})
    display["Watts"] = display["Watts"].astype(float)
    dm.print_table(display)
    totals = total_consumption(table)
    ui.subtitle("Estimated total consumption (from registered appliances)")
    print(f"    Daily  : {totals['daily']:10.2f} kWh")
    print(f"    Weekly : {totals['weekly']:10.2f} kWh   (daily x {DAYS_PER_WEEK})")
    print(f"    Monthly: {totals['monthly']:10.2f} kWh   (daily x {DAYS_PER_MONTH})")
    ui.subtitle("Highest-consuming appliances")
    for rank, row in enumerate(table.head(3).itertuples(), start=1):
        print(f"    {rank}. {row.name}: {row.daily_kwh:.2f} kWh/day ({row.share_pct:.1f}% of total)")
    ui.subtitle("Daily consumption by appliance")
    ui.bars([(r.name, r.daily_kwh) for r in table.head(8).itertuples()], unit="kWh/day")
