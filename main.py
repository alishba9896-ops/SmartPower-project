"""
main.py - SmartPower: AI-Based Household Electricity Monitoring and Management System
Run with:  python main.py
"""
import appliance_manager
import anomaly_detection
import backup_planner
import bill_calculator
import consumption
import data_manager as dm
import prediction
import recommendations
import reports
import ui
from ui import say as print

MENU_ITEMS = [
    ("1", "🔌", "Appliance Management"),
    ("2", "📊", "Electricity Consumption Calculator"),
    ("3", "📝", "Daily Electricity Record Management"),
    ("4", "🤖", "AI Electricity Demand Prediction"),
    ("5", "🔍", "Unusual Consumption Detection"),
    ("6", "💡", "Energy Saving Recommendations"),
    ("7", "💰", "Electricity Bill Estimation"),
    ("8", "🔋", "Power Outage Backup Planner"),
    ("9", "📈", "Consumption Reports and Statistics"),
    ("10", "🚪", "Exit"),
]

# value = (function, needs "press Enter" pause afterwards). Sub-menus handle their own loop.
ACTIONS = {
    "1": (appliance_manager.run_appliance_manager, False),
    "2": (consumption.run_consumption_calculator, True),
    "3": (dm.run_record_manager, False),
    "4": (prediction.run_prediction, True),
    "5": (anomaly_detection.run_anomaly_detection, True),
    "6": (recommendations.run_recommendations, True),
    "7": (bill_calculator.run_bill_estimator, False),
    "8": (backup_planner.run_backup_planner, True),
    "9": (reports.run_reports, True),
}


def main():
    dm.ensure_storage()
    try:
        ui.banner()
        while True:
            ui.menu(MENU_ITEMS)
            choice = dm.ask("Choose an option (1-10): ")
            if choice == "10":
                print()
                ui.typewriter("  " + ui.gradient("Thank you for using SmartPower. Stay efficient, stay powered!", bold=True), delay=0.02)
                print()
                return
            if choice not in ACTIONS:
                print("  Invalid choice. Please enter a number from 1 to 10.")
                continue
            action, needs_pause = ACTIONS[choice]
            try:
                action()
            except KeyboardInterrupt:
                print("\n  Action cancelled.")
            except Exception as error:  # keep the program alive; show what went wrong
                print(f"\n  Something went wrong: {error.__class__.__name__}: {error}")
            if needs_pause:
                dm.pause()
    except (EOFError, KeyboardInterrupt):
        print("\n\n  SmartPower closed. Your saved data is safe. Goodbye!")


if __name__ == "__main__":
    main()
