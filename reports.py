"""
reports.py
----------
Consumption reports and statistics (Pandas) with optional Matplotlib charts
saved as PNG files in reports/charts/.
"""
import os

import pandas as pd

import data_manager as dm
import ui
from ui import say as print
from consumption import build_consumption_table


def summary_statistics(readings):
    highest = readings.loc[readings["kwh"].idxmax()]
    lowest = readings.loc[readings["kwh"].idxmin()]
    return {
        "days": len(readings),
        "total": float(readings["kwh"].sum()),
        "average": float(readings["kwh"].mean()),
        "highest_date": highest["date"], "highest_kwh": float(highest["kwh"]),
        "lowest_date": lowest["date"], "lowest_kwh": float(lowest["kwh"]),
        "first": readings["date"].min(), "last": readings["date"].max(),
    }


def period_summary(readings, frequency):
    """Total / average / days recorded per week ('W') or month ('M')."""
    grouped = readings.assign(period=readings["date"].dt.to_period(frequency)).groupby("period")["kwh"]
    summary = grouped.agg(["sum", "mean", "count"]).reset_index()
    if frequency == "W":
        summary["Period"] = summary["period"].map(lambda p: f"Week of {p.start_time:%Y-%m-%d}")
    else:
        summary["Period"] = summary["period"].map(lambda p: p.strftime("%Y-%m"))
    return summary.rename(columns={"sum": "Total kWh", "mean": "Avg kWh/day", "count": "Days"})[
        ["Period", "Total kWh", "Avg kWh/day", "Days"]]


def print_comparisons(readings, stats):
    ui.subtitle("Consumption comparisons")
    last = readings["date"].max()
    recent = readings[readings["date"] > last - pd.Timedelta(days=7)]["kwh"]
    previous = readings[(readings["date"] <= last - pd.Timedelta(days=7))
                        & (readings["date"] > last - pd.Timedelta(days=14))]["kwh"]
    if len(recent) and len(previous):
        change = (recent.mean() - previous.mean()) / previous.mean() * 100 if previous.mean() > 0 else 0
        print(f"    Last 7 days vs previous 7 days : {recent.mean():.2f} vs {previous.mean():.2f} kWh/day ({change:+.1f}%)")
    else:
        print("    Last 7 days vs previous 7 days : not enough data")
    months = readings.assign(m=readings["date"].dt.to_period("M")).groupby("m")["kwh"].mean()
    if len(months) >= 2:
        current, before = months.iloc[-1], months.iloc[-2]
        change = (current - before) / before * 100 if before > 0 else 0
        print(f"    Latest month vs previous month : {current:.2f} vs {before:.2f} kWh/day ({change:+.1f}%)")
    weekend = readings[readings["date"].dt.dayofweek >= 5]["kwh"]
    weekday = readings[readings["date"].dt.dayofweek < 5]["kwh"]
    if len(weekend) and len(weekday):
        print(f"    Weekdays vs weekends           : {weekday.mean():.2f} vs {weekend.mean():.2f} kWh/day")
    above = int((readings["kwh"] > stats["average"]).sum())
    print(f"    Days above the overall average : {above} of {stats['days']}")


def save_charts(readings, table):
    """Save PNG charts. Matplotlib is imported here so the app still runs without it."""
    try:
        import matplotlib
        matplotlib.use("Agg")  # file output only, no window needed
        import matplotlib.pyplot as plt
    except ImportError:
        print("  Matplotlib is not installed, so charts cannot be created (pip install matplotlib).")
        return
    folder = dm.charts_dir()
    os.makedirs(folder, exist_ok=True)
    saved = []
    if not readings.empty:
        ordered = readings.sort_values("date")
        fig, ax = plt.subplots(figsize=(10, 4.5))
        ax.plot(ordered["date"], ordered["kwh"], marker="o", markersize=3, label="Daily kWh")
        ax.plot(ordered["date"], ordered["kwh"].rolling(7, min_periods=1).mean(), linewidth=2, label="7-day average")
        title = "Daily electricity consumption"
        if (ordered["source"] == "synthetic").any():
            title += " (includes SYNTHETIC demo data)"
        ax.set(title=title, xlabel="Date", ylabel="kWh")
        ax.legend()
        fig.autofmt_xdate()
        fig.tight_layout()
        path = os.path.join(folder, "daily_consumption.png")
        fig.savefig(path, dpi=120)
        plt.close(fig)
        saved.append(path)
        weekday = ordered.assign(d=ordered["date"].dt.dayofweek).groupby("d")["kwh"].mean()
        fig, ax = plt.subplots(figsize=(7, 4))
        ax.bar([["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i] for i in weekday.index], weekday.values)
        ax.set(title="Average consumption by day of week", ylabel="kWh")
        fig.tight_layout()
        path = os.path.join(folder, "weekday_average.png")
        fig.savefig(path, dpi=120)
        plt.close(fig)
        saved.append(path)
    if not table.empty:
        top = table.head(5).iloc[::-1]
        fig, ax = plt.subplots(figsize=(8, 4))
        ax.barh(top["name"], top["daily_kwh"])
        ax.set(title="Top appliances by daily consumption", xlabel="kWh per day")
        fig.tight_layout()
        path = os.path.join(folder, "top_appliances.png")
        fig.savefig(path, dpi=120)
        plt.close(fig)
        saved.append(path)
    for path in saved:
        print(f"  Saved chart: {os.path.relpath(path, dm.base_dir())}")


def run_reports():
    dm.print_header("CONSUMPTION REPORTS AND STATISTICS")
    readings = dm.load_readings()
    appliances = dm.load_appliances()
    with ui.spinner("Crunching statistics with Pandas", 1.0):
        table = build_consumption_table(appliances)

    if readings.empty:
        print("  No daily readings stored yet, so reading-based statistics are unavailable.")
        if dm.confirm("  Create a clearly labelled SYNTHETIC sample dataset for demonstration?"):
            dm.create_sample_dataset()
            readings = dm.load_readings()

    if not readings.empty:
        dm.synthetic_warning(readings)
        stats = summary_statistics(readings)
        print(f"\n  Period covered      : {stats['first']:%Y-%m-%d} to {stats['last']:%Y-%m-%d} ({stats['days']} readings)")
        print(f"  Total consumed      : {stats['total']:.2f} kWh")
        print(f"  Average per day     : {stats['average']:.2f} kWh")
        print(f"  Highest day         : {stats['highest_date']:%Y-%m-%d} ({stats['highest_kwh']:.2f} kWh)")
        print(f"  Lowest day          : {stats['lowest_date']:%Y-%m-%d} ({stats['lowest_kwh']:.2f} kWh)")

        print(f"\n  Trend (last 30 days): {ui.sparkline(readings.tail(30)['kwh'])}")
        ui.subtitle("Daily consumption history (latest 14 days)")
        history = readings.tail(14).copy()
        history["date"] = history["date"].dt.strftime("%Y-%m-%d")
        dm.print_table(history.rename(columns={"date": "Date", "kwh": "kWh", "source": "Source"}))

        ui.subtitle("Weekly summary (latest 6 weeks)")
        dm.print_table(period_summary(readings, "W").tail(6))
        ui.subtitle("Monthly summary")
        dm.print_table(period_summary(readings, "M"))
        print_comparisons(readings, stats)

    if not table.empty:
        ui.subtitle("Top 5 electricity-consuming appliances")
        top = table.head(5)[["name", "importance", "daily_kwh", "monthly_kwh", "share_pct"]].rename(columns={
            "name": "Appliance", "importance": "Importance", "daily_kwh": "Daily kWh",
            "monthly_kwh": "Monthly kWh", "share_pct": "Share %"})
        dm.print_table(top)
    else:
        print("\n  No appliances registered, so the appliance ranking is unavailable.")

    if (not readings.empty or not table.empty) and dm.confirm("\n  Save charts as PNG images?"):
        save_charts(readings, table)
