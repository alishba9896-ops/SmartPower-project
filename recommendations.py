"""
recommendations.py
------------------
Personalised energy-saving recommendations built from the household's own
appliance records and daily readings. Every recommendation has a reason and,
where possible, an estimated kWh saving.
"""
import calendar
import re

import pandas as pd

import data_manager as dm
import ui
from ui import say as print
from consumption import DAYS_PER_MONTH, build_consumption_table

# (label, name pattern, sensible max hours/day or None, practical tip). First match wins.
TYPE_RULES = [
    ("television", r"\b(tv|television)s?\b", 5,
     "Use the sleep timer and switch it off at the wall instead of leaving it on standby."),
    ("air conditioner", r"\b(ac|a/c|air ?con\w*)\b", 8,
     "Raise the thermostat a little, clean the filters and keep doors/windows closed while it runs."),
    ("lighting", r"\b(light|bulb|lamp|tube|led)s?\b", 8,
     "Switch lights off in empty rooms and use daylight; LED bulbs use far less power."),
    ("fan", r"\b(fan|exhaust)s?\b", 12,
     "Run fans only in occupied rooms and at a lower speed when possible."),
    ("water heater", r"\b(heater|geyser|boiler)s?\b", 3,
     "Use a timer, insulate the tank and heat only the water you need."),
    ("iron", r"\biron\b", 1,
     "Iron clothes in one batch and switch off just before the last items."),
    ("cooking appliance", r"\b(oven|microwave|toaster|cooker|kettle)s?\b", 2,
     "Cook in batches and use lids/right-sized containers to shorten run time."),
    ("washing machine", r"\bwash\w*", 2,
     "Run full loads on short/cold cycles where possible."),
    ("pump/motor", r"\b(pump|motor)s?\b", 2,
     "Use a timer or float switch so it runs only when needed."),
    ("computer", r"\b(computer|pc|laptop|desktop|monitor)s?\b", 8,
     "Enable sleep mode and switch off when idle."),
    ("charger", r"\bcharger\w*", 4,
     "Unplug chargers once the device is full."),
    ("refrigerator", r"\b(fridge|refrigerator|freezer)s?\b", None,
     "Keep door seals tight, let food cool before storing it and defrost regularly so the compressor works less."),
]


def classify_appliance(name):
    """Return (label, max_hours, tip) for the first matching appliance type, else None."""
    lowered = name.lower()
    for label, pattern, max_hours, tip in TYPE_RULES:
        if re.search(pattern, lowered):
            return label, max_hours, tip
    return None


def _reduction_fraction(importance):
    # Essential appliances are made more efficient rather than cut hard.
    return {"Optional": 0.30, "Important": 0.20, "Essential": 0.10}.get(importance, 0.10)


def appliance_recommendations(table):
    """Recommendations derived from appliance records. Returns (list, per-appliance savings dict)."""
    recs, savings = [], {}
    top_names = set(table.head(3)["name"])
    for row in table.itertuples():
        kw = row.wattage * row.quantity / 1000.0
        kind = classify_appliance(row.name)
        label, max_hours, tip = kind if kind else (None, None, None)
        excess_saving = 0.0
        if max_hours is not None and row.hours > max_hours:
            excess_saving = (row.hours - max_hours) * kw
        reduce_saving = row.daily_kwh * _reduction_fraction(row.importance) if row.name in top_names else 0.0

        if excess_saving > 0:
            recs.append({
                "title": f"Shorten the running time of '{row.name}'",
                "reason": f"It runs {row.hours:g} h/day, longer than the roughly {max_hours} h that is typical for a "
                          f"{label}. Cutting it to {max_hours} h saves {excess_saving:.2f} kWh/day. Tip: {tip}",
                "saving": excess_saving})
            savings[row.name] = max(savings.get(row.name, 0), excess_saving)
        if reduce_saving > 0 and reduce_saving > excess_saving and label != "refrigerator":
            pct = int(_reduction_fraction(row.importance) * 100)
            action = ("Reduce its usage" if row.importance != "Essential"
                      else "Make it more efficient (timers, maintenance, settings)")
            recs.append({
                "title": f"{action} for '{row.name}' (top consumer)",
                "reason": f"It uses {row.daily_kwh:.2f} kWh/day ({row.share_pct:.1f}% of your estimated total) and is "
                          f"rated {row.importance}. A {pct}% reduction saves {reduce_saving:.2f} kWh/day."
                          + (f" Tip: {tip}" if tip else ""),
                "saving": reduce_saving})
            savings[row.name] = max(savings.get(row.name, 0), reduce_saving)
        if label == "refrigerator" and row.name in top_names:
            recs.append({
                "title": f"Improve the efficiency of '{row.name}'",
                "reason": f"It is among your top consumers ({row.daily_kwh:.2f} kWh/day) but must stay on, "
                          f"so reducing hours is not advised. Tip: {tip}",
                "saving": None})
        # Optional appliances that are not top-3 still deserve a nudge when they use a noticeable amount.
        if (row.importance == "Optional" and row.name not in savings and row.daily_kwh >= 0.5
                and row.name not in top_names):
            cut_hours = min(1.0, row.hours)
            saving = cut_hours * kw
            recs.append({
                "title": f"Use the optional '{row.name}' one hour less per day",
                "reason": f"It is marked Optional and uses {row.daily_kwh:.2f} kWh/day; "
                          f"one hour less saves {saving:.2f} kWh/day.",
                "saving": saving})
            savings[row.name] = saving
    return recs, savings


def trend_recommendations(readings, estimated_daily):
    """Compare recent real consumption with history and with the appliance estimate."""
    recs = []
    if readings.empty:
        return recs
    ordered = readings.sort_values("date")
    last_day = ordered["date"].max()
    recent = ordered[ordered["date"] > last_day - pd.Timedelta(days=7)]["kwh"]
    earlier = ordered[ordered["date"] <= last_day - pd.Timedelta(days=7)]["kwh"]
    if len(recent) >= 3 and len(earlier) >= 10:
        recent_avg, earlier_avg = recent.mean(), earlier.mean()
        change = (recent_avg - earlier_avg) / earlier_avg * 100 if earlier_avg > 0 else 0
        if change >= 10:
            recs.append({
                "title": "Recent consumption is above your historical average",
                "reason": f"The last 7 days average {recent_avg:.2f} kWh/day versus {earlier_avg:.2f} kWh/day before "
                          f"({change:+.1f}%). Returning to the earlier level would save {recent_avg - earlier_avg:.2f} "
                          "kWh/day. Check for appliances left on or new heavy loads.",
                "saving": recent_avg - earlier_avg, "extra": True})
        elif change <= -10:
            recs.append({
                "title": "Good news: consumption has dropped recently",
                "reason": f"The last 7 days average {recent_avg:.2f} kWh/day, {abs(change):.1f}% below your earlier "
                          f"average of {earlier_avg:.2f} kWh/day. Keep up the current habits.",
                "saving": None, "extra": True})
    if estimated_daily > 0 and len(ordered) >= 7:
        actual = ordered.tail(30)["kwh"].mean()
        ratio = actual / estimated_daily
        if ratio > 1.25:
            recs.append({
                "title": "Your meter readings are higher than your appliance list explains",
                "reason": f"Readings average {actual:.2f} kWh/day but registered appliances explain only "
                          f"{estimated_daily:.2f} kWh/day. Some appliances may be missing or used longer than recorded.",
                "saving": None, "extra": True})
        elif ratio < 0.75:
            recs.append({
                "title": "Your appliance usage hours may be overestimated",
                "reason": f"Readings average {actual:.2f} kWh/day but your appliances add up to {estimated_daily:.2f} "
                          "kWh/day. Update the hours so recommendations stay accurate.",
                "saving": None, "extra": True})
    return recs


def budget_recommendations(readings, settings):
    """Relate the household's latest recorded month to its saved kWh budget."""
    budget = settings.get("budget_kwh")
    if not budget or readings.empty:
        return []

    last = readings["date"].max()
    month = readings[(readings["date"].dt.year == last.year) & (readings["date"].dt.month == last.month)]
    if month.empty:
        return []

    days_in_month = calendar.monthrange(last.year, last.month)[1]
    used = float(month["kwh"].sum())
    projected = float(month["kwh"].mean()) * days_in_month
    if projected <= budget:
        return []

    remaining_days = max(days_in_month - last.day, 0)
    if used >= budget:
        reason = (f"Your readings for {last.strftime('%B')} total {used:.2f} kWh against a "
                  f"{budget:.2f} kWh budget, and current average use projects to {projected:.2f} kWh.")
    elif remaining_days:
        daily_allowance = (budget - used) / remaining_days
        recent_average = float(month.tail(7)["kwh"].mean())
        reduction = max(recent_average - daily_allowance, 0.0)
        reason = (f"Your {len(month)} recorded days average {month['kwh'].mean():.2f} kWh/day, projecting "
                  f"{projected:.2f} kWh against your {budget:.2f} kWh budget. To stay within budget, keep use "
                  f"near {daily_allowance:.2f} kWh/day over the {remaining_days} remaining calendar days "
                  f"(about {reduction:.2f} kWh/day below your recent average).")
    else:
        reason = (f"Your latest recorded month totaled {used:.2f} kWh against a {budget:.2f} kWh budget "
                  f"(projection: {projected:.2f} kWh).")

    return [{
        "title": "Current usage is projected to exceed your monthly budget",
        "reason": reason,
        "saving": None,
        "extra": True,
    }]


def run_recommendations():
    dm.print_header("ENERGY SAVING RECOMMENDATIONS")
    appliances = dm.load_appliances()
    if appliances.empty:
        print("  No appliances registered. Add appliances first (menu option 1) so advice can be personalised.")
        return
    table = build_consumption_table(appliances)
    estimated_daily = float(table["daily_kwh"].sum())
    readings = dm.load_readings()
    dm.synthetic_warning(readings)

    with ui.spinner("Analysing your appliances and readings", 1.2):
        recs, savings = appliance_recommendations(table)
        recs += trend_recommendations(readings, estimated_daily)
        recs += budget_recommendations(readings, dm.load_settings())
    if not recs:
        print("  Your usage already looks efficient compared with the rules used here. "
              "Keep your records up to date for new advice.")
        return

    print(f"  Estimated household use from appliances: {estimated_daily:.2f} kWh/day\n")
    for number, rec in enumerate(recs, start=1):
        print(f"  {ui.paint(str(number) + '.', 'bcyan', 'bold')} {ui.paint(rec['title'], 'bold', 'white')}")
        print(f"     Why: {rec['reason']}")
        if rec["saving"] is not None and not rec.get("extra"):
            print(ui.paint(f"     Estimated saving: {rec['saving']:.2f} kWh/day (~{rec['saving'] * DAYS_PER_MONTH:.1f} kWh/month)", 'bgreen'))
        print()

    total = sum(savings.values())  # one best saving per appliance, so nothing is double counted
    if total > 0:
        ui.typewriter(f"  Combined appliance-based potential saving: {total:.2f} kWh/day "
                      f"(~{total * DAYS_PER_MONTH:.1f} kWh/month, {total / estimated_daily * 100:.1f}% of estimated use)", style="bold")
        settings = dm.load_settings()
        if settings["tariff"]:
            print(f"  At your tariff this is about {dm.format_money(total * DAYS_PER_MONTH * settings['tariff'], settings)} "
                  "per month (energy charge only).")
        else:
            print("  Set your tariff in 'Electricity Bill Estimation' to see the money saved.")
    print("  These are estimates based on your recorded appliances and hours.")
