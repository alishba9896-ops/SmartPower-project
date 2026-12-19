"""
bill_calculator.py
------------------
Electricity bill estimation from the tariff per kWh (energy charge only).
"""
import data_manager as dm
import ui
from ui import say as print
from consumption import DAYS_PER_MONTH, DAYS_PER_WEEK, build_consumption_table

DISCLAIMER = ("This estimate covers the energy charge only (kWh x tariff). It EXCLUDES taxes, fixed charges, "
              "fuel adjustments, slab/tiered rates and other utility-specific charges unless you include them in the tariff.")


def set_tariff():
    settings = dm.load_settings()
    if settings["tariff"]:
        print(f"  Current tariff: {dm.format_money(settings['tariff'], settings)} per kWh")
    tariff = dm.read_number("Enter your tariff per kWh: ", low=0, high=10000)
    currency = dm.ask("Currency symbol or code (example: $, PKR, EUR; Enter to skip): ")
    settings["tariff"] = float(tariff)
    if currency or not settings["currency"]:
        settings["currency"] = currency
    dm.save_settings(settings)
    print(f"  Tariff saved: {dm.format_money(tariff, settings)} per kWh")


def show_estimate():
    settings = dm.load_settings()
    if not settings["tariff"]:
        print("  No tariff set yet. Please enter it first.")
        set_tariff()
        settings = dm.load_settings()
    tariff = settings["tariff"]
    appliances = dm.load_appliances()
    if appliances.empty:
        print("  No appliances registered. Add appliances first (menu option 1).")
        return
    with ui.spinner("Calculating your estimated bill", 0.8):
        table = build_consumption_table(appliances)
    table["daily_cost"] = table["daily_kwh"] * tariff
    table["weekly_cost"] = table["daily_cost"] * DAYS_PER_WEEK
    table["monthly_cost"] = table["daily_cost"] * DAYS_PER_MONTH
    display = table[["name", "daily_kwh", "daily_cost", "weekly_cost", "monthly_cost", "share_pct"]].rename(columns={
        "name": "Appliance", "daily_kwh": "Daily kWh", "daily_cost": "Daily cost",
        "weekly_cost": "Weekly cost", "monthly_cost": "Monthly cost", "share_pct": "Share %"})
    print(f"\n  Tariff used: {dm.format_money(tariff, settings)} per kWh\n")
    dm.print_table(display)
    daily = float(table["daily_cost"].sum())
    ui.subtitle("Estimated cost from registered appliances")
    print(f"    Daily  : {dm.format_money(daily, settings)}")
    print(f"    Weekly : {dm.format_money(daily * DAYS_PER_WEEK, settings)}")
    print(f"    Monthly: {dm.format_money(daily * DAYS_PER_MONTH, settings)}  ({DAYS_PER_MONTH}-day month)")

    # Compare with real meter readings when they exist (synthetic demo data is ignored here).
    readings = dm.load_readings()
    real = readings[readings["source"] != "synthetic"] if not readings.empty else readings
    if len(real) >= 7:
        average = float(real.tail(30)["kwh"].mean())
        print(f"\n  Based on your recent meter readings ({average:.2f} kWh/day average):")
        print(f"    Estimated monthly energy cost: {dm.format_money(average * DAYS_PER_MONTH * tariff, settings)}")
    print("\n  Note: " + DISCLAIMER)


def run_bill_estimator():
    while True:
        dm.print_header("ELECTRICITY BILL ESTIMATION")
        print("  1. Show bill estimate")
        print("  2. Set / change tariff per kWh")
        print("  3. Back to main menu")
        choice = dm.ask("Choose an option (1-3): ")
        if choice == "1":
            show_estimate()
        elif choice == "2":
            set_tariff()
        elif choice == "3":
            return
        else:
            print("  Invalid choice. Please enter 1, 2 or 3.")
