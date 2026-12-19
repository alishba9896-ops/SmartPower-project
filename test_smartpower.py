"""
test_smartpower.py - automated checks for the 10 required test scenarios.
Run with:  python test_smartpower.py
Uses a temporary folder, so your real data/ files are never touched.
"""
import builtins
import contextlib
import io
import os
import tempfile
import unittest
from datetime import date, timedelta
from unittest import mock

import pandas as pd

TEMP = tempfile.mkdtemp(prefix="smartpower_test_")
os.environ["SMARTPOWER_DATA_DIR"] = os.path.join(TEMP, "data")
os.environ["SMARTPOWER_CHARTS_DIR"] = os.path.join(TEMP, "charts")

import anomaly_detection  # noqa: E402
import appliance_manager  # noqa: E402
import backup_planner  # noqa: E402
import bill_calculator  # noqa: E402
import consumption  # noqa: E402
import data_manager as dm  # noqa: E402
import prediction  # noqa: E402
import recommendations  # noqa: E402


def run_with_input(function, answers):
    """Run an interactive function with scripted keyboard input; return what it printed."""
    feed = iter(answers)
    buffer = io.StringIO()
    with mock.patch.object(builtins, "input", lambda prompt="": next(feed)):
        with contextlib.redirect_stdout(buffer):
            function()
    return buffer.getvalue()


def reset_storage():
    for path in (dm.appliances_path(), dm.readings_path(), dm.predictions_path(), dm.settings_path()):
        if os.path.exists(path):
            os.remove(path)
    dm.ensure_storage()


def add_appliances(rows):
    frame = pd.DataFrame(rows, columns=dm.APPLIANCE_COLUMNS)
    dm.save_appliances(frame)


def write_readings(values, source="real"):
    end = pd.Timestamp(date.today() - timedelta(days=1))
    dates = pd.date_range(end=end, periods=len(values))
    dm.save_readings(pd.DataFrame({"date": dates, "kwh": values, "source": source}))


class SmartPowerTests(unittest.TestCase):
    def setUp(self):
        reset_storage()

    # 1. Adding and deleting appliances
    def test_01_add_and_delete_appliance(self):
        run_with_input(appliance_manager.add_appliance, ["Fridge", "150", "1", "24", "1"])
        stored = dm.load_appliances()
        self.assertEqual(len(stored), 1)
        self.assertEqual(stored.loc[0, "importance"], "Essential")
        run_with_input(appliance_manager.delete_appliance, ["1", "y"])
        self.assertTrue(dm.load_appliances().empty)

    # 2. Consumption calculation
    def test_02_consumption_formula(self):
        add_appliances([["Light", 10, 4, 5, "Optional"], ["AC", 1500, 1, 8, "Important"]])
        table = consumption.build_consumption_table(dm.load_appliances())
        self.assertAlmostEqual(table.loc[table.name == "Light", "daily_kwh"].iloc[0], 0.2)   # 10*4*5/1000
        self.assertAlmostEqual(table.loc[table.name == "AC", "daily_kwh"].iloc[0], 12.0)
        totals = consumption.total_consumption(table)
        self.assertAlmostEqual(totals["daily"], 12.2)
        self.assertAlmostEqual(totals["weekly"], 85.4)
        self.assertAlmostEqual(totals["monthly"], 366.0)
        self.assertEqual(table.loc[0, "name"], "AC")  # biggest consumer first

    # 3 + 4. Recording readings and persistence across a "restart"
    def test_03_04_readings_persist(self):
        today = date.today().strftime("%Y-%m-%d")
        run_with_input(dm.add_reading, [today, "12.5"])
        run_with_input(dm.add_reading, [today, "99", "n"])  # duplicate date, user declines replacement
        reloaded = dm.load_readings()  # fresh read from disk = what a restarted program sees
        self.assertEqual(len(reloaded), 1)
        self.assertAlmostEqual(reloaded["kwh"].iloc[0], 12.5)
        run_with_input(dm.add_reading, [today, "14", "y"])  # explicit update
        self.assertAlmostEqual(dm.load_readings()["kwh"].iloc[0], 14.0)

    # 5. Prediction
    def test_05_prediction_uses_history(self):
        rng = pd.Series(range(60)).map(lambda i: 10 + (2 if (i % 7) >= 5 else 0) + 0.02 * i)
        write_readings(rng.tolist())
        readings = dm.load_readings()
        series = prediction.to_calendar_series(readings)
        usable = prediction.build_feature_table(series).dropna()
        metrics = prediction.train_and_evaluate(usable)
        self.assertLess(metrics["mae"], 1.0)
        self.assertGreaterEqual(metrics["rmse"], metrics["mae"])
        text = run_with_input(prediction.run_prediction, [])
        self.assertIn("Next 7 days forecast", text)
        self.assertEqual(len(pd.read_csv(dm.predictions_path())), 7)

    # 6. Unusual consumption detection
    def test_06_detects_high_consumption(self):
        import numpy as np
        noise = np.random.default_rng(1).normal(0, 0.8, 60)
        values = (10 + noise).round(2).tolist()
        values[-2] = 25.0  # obvious spike
        write_readings(values)
        text = run_with_input(anomaly_detection.run_anomaly_detection, ["n"])
        self.assertIn("Confusion matrix", text)
        self.assertIn("Dates requiring attention", text)
        self.assertIn("! ", text)
        self.assertRegex(text, r"! \d{4}-\d\d-\d\d: 25\.00 kWh")

    def test_06b_spike_flagged_on_repeating_pattern(self):
        values = [10 + (i % 3) * 0.3 for i in range(60)]  # perfectly repeating -> tree may split on yesterday
        values[-2] = 25.0
        write_readings(values)
        text = run_with_input(anomaly_detection.run_anomaly_detection, ["n"])
        self.assertRegex(text, r"! \d{4}-\d\d-\d\d: 25\.00 kWh")

    # 7. Recommendations
    def test_07_recommendations_are_personal(self):
        add_appliances([["Air Conditioner", 1500, 1, 14, "Important"], ["LED Lights", 10, 6, 12, "Optional"],
                        ["Refrigerator", 150, 1, 24, "Essential"]])
        table = consumption.build_consumption_table(dm.load_appliances())
        recs, savings = recommendations.appliance_recommendations(table)
        titles = " ".join(r["title"] for r in recs)
        self.assertIn("Air Conditioner", titles)
        self.assertAlmostEqual(savings["Air Conditioner"], 1.5 * 6, places=2)  # (14-8) h x 1.5 kW
        self.assertTrue(all(r["reason"] for r in recs))

    # 8. Bill estimation
    def test_08_bill_estimate(self):
        add_appliances([["Heater", 1000, 1, 2, "Optional"]])  # 2 kWh/day
        run_with_input(bill_calculator.set_tariff, ["30", "PKR"])
        self.assertEqual(dm.load_settings()["tariff"], 30.0)
        text = run_with_input(bill_calculator.show_estimate, [])
        self.assertIn("60.00", text)    # 2 kWh x 30 per day
        self.assertIn("1,800.00", text)  # monthly
        self.assertIn("EXCLUDES taxes", text)

    # 9. Outage plan never exceeds capacity
    def test_09_outage_plan_respects_limits(self):
        add_appliances([["Fridge", 150, 1, 24, "Essential"], ["Lights", 10, 5, 6, "Essential"],
                        ["Fan", 75, 2, 12, "Important"], ["TV", 100, 1, 4, "Optional"],
                        ["Iron", 1000, 1, 1, "Optional"], ["Pump", 750, 1, 1, "Important"]])
        items = backup_planner.build_items(dm.load_appliances())
        idx = list(range(len(items)))
        for inverter, battery, hours in [(600, 3, 4), (1000, 2, 3), (400, 5, 2), (2000, 10, 4), (100, 1, 1)]:
            for candidates in ([i for i in idx if items[i]["importance"] == "Essential"], idx):
                plan = backup_planner.build_plan("t", items, candidates, inverter, battery, hours)
                self.assertLessEqual(plan["total_w"], inverter)
                self.assertLessEqual(plan["energy_kwh"], battery + 1e-9)
                self.assertTrue(backup_planner.plan_is_valid(plan))
        # exact optimality check against brute force for one scenario
        plan = backup_planner.build_plan("t", items, idx, 600, 3, 4)
        usable = min(600, 3 * 1000 / 4)
        from itertools import combinations
        best = 0
        for size in range(len(items) + 1):
            for combo in combinations(items, size):
                if sum(i["power_w"] for i in combo) <= usable:
                    best = max(best, sum(i["value"] for i in combo))
        self.assertEqual(sum(i["value"] for i in plan["selected"]), best)
        text = run_with_input(backup_planner.run_backup_planner, ["600", "3", "4"])
        self.assertIn("PLAN 1: ESSENTIAL-ONLY", text)
        self.assertIn("PLAN 2: OPTIMIZED", text)
        self.assertIn("does NOT guarantee electrical safety", text)

    # 10. Insufficient data and invalid inputs
    def test_10_insufficient_data_and_invalid_input(self):
        write_readings([10, 11, 12, 10, 9])
        self.assertIn("Not enough history", run_with_input(prediction.run_prediction, []))
        self.assertIn("Not enough history", run_with_input(anomaly_detection.run_anomaly_detection, []))

    def test_10b_validation_limits(self):
        feed = iter(["abc", "-5", "0", "nan", "25", "1.5", "8"])
        with mock.patch.object(builtins, "input", lambda p="": next(feed)), contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(dm.read_number("hours: ", low=0, high=24), 1.5)
        feed = iter(["2.5", "0", "3"])
        with mock.patch.object(builtins, "input", lambda p="": next(feed)), contextlib.redirect_stdout(io.StringIO()):
            self.assertEqual(dm.read_number("qty: ", low=0, integer=True), 3)

    def test_10c_corrupted_and_empty_files(self):
        with open(dm.appliances_path(), "w") as handle:
            handle.write("this,is\nnot,right,at,all\n\x00\x00")
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertTrue(dm.load_appliances().empty)
        with open(dm.readings_path(), "w") as handle:
            handle.write("")
        self.assertTrue(dm.load_readings().empty)
        with open(dm.readings_path(), "w") as handle:
            handle.write("date,kwh\n2020-01-01,-5\nnot-a-date,3\n2020-01-02,abc\n")
        with contextlib.redirect_stdout(io.StringIO()):
            self.assertTrue(dm.load_readings().empty)

    def test_10d_single_class_handled(self):
        write_readings([10.0] * 40)  # perfectly flat usage: only "Normal" exists
        text = run_with_input(anomaly_detection.run_anomaly_detection, [])
        self.assertIn("only contains one class", text)

    def test_example_readings_keep_their_source(self):
        with contextlib.redirect_stdout(io.StringIO()):
            dm.create_sample_dataset()
        readings = dm.load_readings()
        self.assertTrue((readings["source"] == "synthetic").all())
        self.assertIn("example records", run_with_input(prediction.run_prediction, []))

    def test_import_csv(self):
        path = os.path.join(TEMP, "import.csv")
        start = date.today() - timedelta(days=10)
        pd.DataFrame({"Date": [(start + timedelta(days=i)).isoformat() for i in range(5)] + ["bad"],
                      "kWh": [10, 11, 12, -3, 13, 9]}).to_csv(path, index=False)
        run_with_input(dm.import_readings, [path])
        stored = dm.load_readings()
        self.assertEqual(len(stored), 4)  # negative and bad-date rows skipped
        self.assertTrue((stored["source"] == "imported").all())


if __name__ == "__main__":
    unittest.main(verbosity=2)
