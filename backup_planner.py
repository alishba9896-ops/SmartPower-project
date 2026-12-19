"""
backup_planner.py
-----------------
Power outage backup planner (constraint satisfaction + 0/1 knapsack search).

Constraints for every plan
    1. total running power  <= inverter power (W)
    2. total energy over the backup duration <= battery energy (kWh)
       where energy = power (W) x hours / 1000

Because energy grows with power, constraint 2 is equivalent to a power cap of
battery_kWh x 1000 / hours. The planner therefore searches under
    usable_power = min(inverter_W, battery_kWh x 1000 / hours)
and then re-checks BOTH constraints on the final plan.

Plans
    1. Essential-only : 0/1 knapsack over Essential appliances only (maximises how many fit).
    2. Optimized      : 0/1 knapsack over all appliances. Values are Essential=10000,
                        Important=100, Optional=1, so higher-priority groups always win
                        before lower ones are considered (dynamic programming, exact optimum).

Appliances are assumed to run continuously for the whole backup period (conservative).
"""
import math

import pandas as pd

import data_manager as dm
import ui
from ui import say as print

IMPORTANCE_VALUE = {"Essential": 10000, "Important": 100, "Optional": 1}
SAFETY_NOTE = [
    "This plan is a planning aid ONLY and does NOT guarantee electrical safety or compatibility.",
    "Check separately: starting/surge power of motors and compressors (fridge, pump, AC can need 2-7x running watts),",
    "inverter efficiency losses, the battery's maximum depth of discharge, and cable/inverter compatibility.",
    "Leave a safety margin and follow the inverter/battery manufacturer's instructions.",
]


def build_items(appliances):
    items = []
    for row in appliances.itertuples():
        power = float(row.wattage) * int(row.quantity)
        items.append({
            "name": row.name, "importance": row.importance, "quantity": int(row.quantity),
            "power_w": power, "power_int": math.ceil(power),  # round UP so we never underestimate load
            "value": IMPORTANCE_VALUE[row.importance],
        })
    return items


def knapsack(items, capacity_w):
    """Exact 0/1 knapsack by dynamic programming. Returns indices of chosen items."""
    capacity = int(math.floor(capacity_w))
    count = len(items)
    best = [[0] * (capacity + 1) for _ in range(count + 1)]
    for i in range(1, count + 1):
        weight, value = items[i - 1]["power_int"], items[i - 1]["value"]
        for cap in range(capacity + 1):
            best[i][cap] = best[i - 1][cap]
            if weight <= cap and best[i - 1][cap - weight] + value > best[i][cap]:
                best[i][cap] = best[i - 1][cap - weight] + value
    chosen, cap = [], capacity
    for i in range(count, 0, -1):  # walk back to recover which items were taken
        if best[i][cap] != best[i - 1][cap]:
            chosen.append(i - 1)
            cap -= items[i - 1]["power_int"]
    return sorted(chosen)


def build_plan(title, all_items, candidate_indices, inverter_w, battery_kwh, hours):
    usable_w = min(inverter_w, battery_kwh * 1000.0 / hours)
    candidates = [all_items[i] for i in candidate_indices]
    picked_local = knapsack(candidates, usable_w) if candidates else []
    selected = [candidates[i] for i in picked_local]
    selected_names = {item["name"] for item in selected}
    total_w = sum(item["power_w"] for item in selected)
    energy = total_w * hours / 1000.0
    excluded = []
    for item in all_items:
        if item["name"] in selected_names:
            continue
        item_energy = item["power_w"] * hours / 1000.0
        if item["name"] not in {c["name"] for c in candidates}:
            reason = "Not part of this plan (only Essential appliances are considered)"
        elif item["power_w"] > inverter_w:
            reason = f"Needs {item['power_w']:.0f} W, more than the inverter limit of {inverter_w:.0f} W"
        elif item_energy > battery_kwh:
            reason = f"Needs {item_energy:.2f} kWh for {hours:g} h, more than the battery's {battery_kwh:.2f} kWh"
        elif item["power_w"] > usable_w - total_w:
            reason = (f"Not enough capacity left ({item['power_w']:.0f} W needed, "
                      f"{max(usable_w - total_w, 0):.0f} W free) after higher-priority appliances")
        else:
            reason = "Left out by the optimizer in favour of a more valuable combination"
        excluded.append({**item, "reason": reason})
    return {"title": title, "selected": selected, "excluded": excluded, "total_w": total_w,
            "energy_kwh": energy, "inverter_w": inverter_w, "battery_kwh": battery_kwh, "hours": hours,
            "usable_w": usable_w}


def plan_is_valid(plan):
    """Independent check that a plan respects both limits."""
    return (plan["total_w"] <= plan["inverter_w"] + 1e-9
            and plan["energy_kwh"] <= plan["battery_kwh"] + 1e-9)


def print_plan(plan, all_items):
    ui.subtitle(plan["title"])
    if plan["selected"]:
        table = pd.DataFrame([{"Appliance": i["name"], "Importance": i["importance"], "Qty": i["quantity"],
                               "Total watts": i["power_w"],
                               "Energy kWh": i["power_w"] * plan["hours"] / 1000.0} for i in plan["selected"]])
        dm.print_table(table)
    else:
        print("  No appliance can be supported with these limits.")
    if plan["excluded"]:
        print("\n  Excluded appliances:")
        for item in plan["excluded"]:
            print(f"    - {item['name']} ({item['importance']}): {item['reason']}")
    print()
    ui.meter("Inverter", plan["total_w"], plan["inverter_w"], "W")
    ui.meter("Battery", plan["energy_kwh"], plan["battery_kwh"], "kWh")
    print()
    remaining_w = plan["inverter_w"] - plan["total_w"]
    remaining_kwh = plan["battery_kwh"] - plan["energy_kwh"]
    print(f"\n  Total selected power  : {plan['total_w']:.0f} W of {plan['inverter_w']:.0f} W inverter "
          f"({plan['total_w'] / plan['inverter_w'] * 100:.0f}% used)")
    print(f"  Energy required       : {plan['energy_kwh']:.2f} kWh for {plan['hours']:g} h "
          f"of {plan['battery_kwh']:.2f} kWh battery")
    print(f"  Remaining capacity    : {remaining_w:.0f} W inverter headroom, {remaining_kwh:.2f} kWh battery energy")
    if plan["total_w"] > 0:
        runtime = plan["battery_kwh"] * 1000.0 / plan["total_w"]
        print(f"  Max runtime at this load (ideal, no losses): {runtime:.1f} h")
    essentials = [i for i in all_items if i["importance"] == "Essential"]
    covered = sum(1 for i in plan["selected"] if i["importance"] == "Essential")
    if essentials:
        print(f"  Essential appliances covered: {covered} of {len(essentials)}")
    print(f"  Limits respected: {'YES' if plan_is_valid(plan) else 'NO (internal error)'}")


def run_backup_planner():
    dm.print_header("POWER OUTAGE BACKUP PLANNER")
    appliances = dm.load_appliances()
    if appliances.empty:
        print("  No appliances registered. Add appliances first (menu option 1).")
        return
    inverter_w = dm.read_number("Available inverter power (W): ", low=0, high=1_000_000)
    battery_kwh = dm.read_number("Available battery energy (kWh): ", low=0, high=100_000)
    hours = dm.read_number("Backup duration required (hours): ", low=0, high=720)

    items = build_items(appliances)
    essential_idx = [i for i, item in enumerate(items) if item["importance"] == "Essential"]
    all_idx = list(range(len(items)))
    usable = min(inverter_w, battery_kwh * 1000 / hours)
    binding = "inverter power" if inverter_w <= battery_kwh * 1000 / hours else "battery energy"
    print(f"\n  Usable load limit: {usable:.0f} W (limited by {binding}).")

    with ui.spinner("Searching the best appliance combinations (knapsack)", 1.2):
        plan_essential = build_plan("PLAN 1: ESSENTIAL-ONLY", items, essential_idx, inverter_w, battery_kwh, hours)
        plan_optimized = build_plan("PLAN 2: OPTIMIZED (Essential > Important > Optional)", items, all_idx,
                                    inverter_w, battery_kwh, hours)
    if not essential_idx:
        print("  Note: no appliances are marked Essential, so Plan 1 is empty.")
    for plan in (plan_essential, plan_optimized):
        print_plan(plan, items)

    all_essentials_fit = len(plan_essential["selected"]) == len(essential_idx) and bool(essential_idx)
    if essential_idx and not all_essentials_fit:
        shortfall = sum(items[i]["power_w"] for i in essential_idx) - usable
        print(f"\n  WARNING: your Essential appliances together need more than the available limit "
              f"(short by about {shortfall:.0f} W or {shortfall * hours / 1000:.2f} kWh). "
              "Consider a larger inverter/battery or a shorter duration.")
    ui.subtitle("IMPORTANT SAFETY NOTES")
    for line in SAFETY_NOTE:
        print(f"   * {line}")
