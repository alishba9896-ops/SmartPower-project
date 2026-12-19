"""
appliance_manager.py
--------------------
Add, view, update and delete household appliances (stored in data/appliances.csv).
"""
import pandas as pd

import data_manager as dm
import ui
from ui import say as print

MAX_WATTAGE = 100000
MAX_QUANTITY = 1000


def read_importance(current=None):
    """Ask for importance. If `current` is given, a blank answer keeps it."""
    suffix = f" [Enter = keep {current}]" if current else ""
    while True:
        text = dm.ask(f"Importance (1=Essential, 2=Important, 3=Optional){suffix}: ").strip().title()
        if text == "" and current:
            return current
        mapping = {"1": "Essential", "2": "Important", "3": "Optional"}
        if text in mapping:
            return mapping[text]
        if text in dm.IMPORTANCE_LEVELS:
            return text
        print("  Please choose 1, 2 or 3 (or type Essential / Important / Optional).")


def name_exists(appliances, name, ignore_index=None):
    for index, existing in appliances["name"].items():
        if index != ignore_index and existing.strip().lower() == name.strip().lower():
            return True
    return False


def show_appliances(appliances):
    """Print the appliance list with row numbers. Returns False when empty."""
    if appliances.empty:
        print("  No appliances registered yet.")
        return False
    table = appliances.copy()
    table.insert(0, "No.", range(1, len(table) + 1))
    table = table.rename(columns={"name": "Appliance", "wattage": "Watts", "quantity": "Qty",
                                  "hours": "Hours/day", "importance": "Importance"})
    table["Watts"] = table["Watts"].astype(float)
    table["Hours/day"] = table["Hours/day"].astype(float)
    dm.print_table(table)
    return True


def add_appliance():
    appliances = dm.load_appliances()
    while True:
        name = dm.read_text("Appliance name: ")
        if name_exists(appliances, name):
            print("  An appliance with that name already exists. Use Update to change it.")
            continue
        break
    wattage = dm.read_number("Wattage of ONE unit (W): ", low=0, high=MAX_WATTAGE)
    quantity = dm.read_number("Quantity: ", low=0, high=MAX_QUANTITY, integer=True)
    hours = dm.read_number("Daily usage hours (0-24): ", low=0, high=24)
    importance = read_importance()
    row = pd.DataFrame([{"name": name, "wattage": float(wattage), "quantity": int(quantity),
                         "hours": float(hours), "importance": importance}])
    appliances = row if appliances.empty else pd.concat([appliances, row], ignore_index=True)
    dm.save_appliances(appliances)
    print(f"  '{name}' was added and saved.")


def update_appliance():
    appliances = dm.load_appliances()
    if not show_appliances(appliances):
        return
    number = dm.read_number("Number of the appliance to update: ", low=1, high=len(appliances), low_inclusive=True, integer=True)
    index = number - 1
    current = appliances.loc[index]
    print("  Press Enter to keep the current value.")
    while True:
        name = dm.ask(f"Name [{current['name']}]: ") or current["name"]
        if name_exists(appliances, name, ignore_index=index):
            print("  Another appliance already uses that name.")
            continue
        break
    wattage = dm.read_number(f"Wattage per unit [{current['wattage']:g}]: ", low=0, high=MAX_WATTAGE, allow_blank=True)
    quantity = dm.read_number(f"Quantity [{int(current['quantity'])}]: ", low=0, high=MAX_QUANTITY,
                              integer=True, allow_blank=True)
    hours = dm.read_number(f"Daily hours [{current['hours']:g}]: ", low=0, high=24, allow_blank=True)
    importance = read_importance(current=current["importance"])
    appliances.loc[index, "name"] = name
    appliances.loc[index, "wattage"] = float(wattage if wattage is not None else current["wattage"])
    appliances.loc[index, "quantity"] = int(quantity if quantity is not None else current["quantity"])
    appliances.loc[index, "hours"] = float(hours if hours is not None else current["hours"])
    appliances.loc[index, "importance"] = importance
    dm.save_appliances(appliances)
    print("  Appliance updated and saved.")


def delete_appliance():
    appliances = dm.load_appliances()
    if not show_appliances(appliances):
        return
    number = dm.read_number("Number of the appliance to delete: ", low=1, high=len(appliances), low_inclusive=True, integer=True)
    name = appliances.loc[number - 1, "name"]
    if dm.confirm(f"  Delete '{name}'?"):
        dm.save_appliances(appliances.drop(index=number - 1).reset_index(drop=True))
        print("  Appliance deleted.")
    else:
        print("  No changes made.")


def run_appliance_manager():
    while True:
        dm.print_header("APPLIANCE MANAGEMENT")
        print("  1. Add an appliance")
        print("  2. View all appliances")
        print("  3. Update an appliance")
        print("  4. Delete an appliance")
        print("  5. Back to main menu")
        choice = dm.ask("Choose an option (1-5): ")
        if choice == "1":
            add_appliance()
        elif choice == "2":
            show_appliances(dm.load_appliances())
        elif choice == "3":
            update_appliance()
        elif choice == "4":
            delete_appliance()
        elif choice == "5":
            return
        else:
            print("  Invalid choice. Please enter a number from 1 to 5.")
