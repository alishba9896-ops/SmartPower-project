"""test_api.py - checks the REST API used by the React GUI (temporary data folder)."""
import os
import tempfile
import unittest

TEMP = tempfile.mkdtemp(prefix="smartpower_api_")
os.environ["SMARTPOWER_DATA_DIR"] = os.path.join(TEMP, "data")
os.environ["SMARTPOWER_CHARTS_DIR"] = os.path.join(TEMP, "charts")

import api  # noqa: E402
import data_manager as dm  # noqa: E402
import sample_data  # noqa: E402


def seed(client=None):
    """Fill storage with a 120-day household history (used only by the tests)."""
    dm.save_appliances(sample_data.example_appliances())
    dm.save_readings(sample_data.example_readings(120))


class ApiTests(unittest.TestCase):
    def setUp(self):
        for path in (dm.appliances_path(), dm.readings_path(), dm.predictions_path(), dm.settings_path()):
            if os.path.exists(path):
                os.remove(path)
        dm.ensure_storage()
        self.client = api.app.test_client()

    def test_appliance_crud_and_validation(self):
        good = {"name": "Fridge", "wattage": 150, "quantity": 1, "hours": 24, "importance": "Essential"}
        self.assertEqual(self.client.post("/api/appliances", json=good).status_code, 201)
        self.assertEqual(self.client.post("/api/appliances", json=good).status_code, 400)  # duplicate
        for bad in ({"wattage": -5}, {"quantity": 1.5}, {"hours": 25}, {"importance": "Vital"}, {"name": ""}):
            self.assertEqual(self.client.post("/api/appliances", json={**good, "name": "X", **bad}).status_code, 400)
        data = self.client.get("/api/appliances").get_json()
        self.assertEqual(len(data["appliances"]), 1)
        self.assertAlmostEqual(data["totals"]["daily"], 3.6)
        self.assertEqual(self.client.put("/api/appliances/0", json={**good, "wattage": 200}).status_code, 200)
        self.assertEqual(self.client.delete("/api/appliances/0").status_code, 200)
        self.assertEqual(self.client.delete("/api/appliances/0").status_code, 404)

    def test_readings_duplicate_and_import(self):
        self.assertEqual(self.client.post("/api/readings", json={"date": "2026-01-05", "kwh": 12}).status_code, 201)
        self.assertEqual(self.client.post("/api/readings", json={"date": "2026-01-05", "kwh": 13}).status_code, 409)
        self.assertEqual(self.client.post("/api/readings", json={"date": "2026-01-05", "kwh": 13, "overwrite": True}).status_code, 201)
        self.assertEqual(self.client.post("/api/readings", json={"date": "2026-01-06", "kwh": -1}).status_code, 400)
        self.assertEqual(self.client.post("/api/readings", json={"date": "2999-01-01", "kwh": 1}).status_code, 400)
        csv = "Date,kWh\n2026-02-01,10\n2026-02-02,11\nbad,5\n2026-02-03,-4\n"
        result = self.client.post("/api/readings/import", json={"csv": csv}).get_json()
        self.assertEqual((result["imported"], result["skipped_invalid"]), (2, 2))
        self.assertEqual(self.client.get("/api/readings").get_json()["count"], 3)

    def test_history_drives_every_feature(self):
        seed()
        self.assertGreater(self.client.get("/api/readings").get_json()["count"], 100)
        pred = self.client.get("/api/prediction").get_json()
        self.assertEqual(pred["status"], "ok")
        self.assertEqual(len(pred["forecast"]), 7)
        anomaly = self.client.get("/api/anomaly").get_json()
        self.assertEqual(anomaly["status"], "ok")
        self.assertEqual(len(anomaly["matrix"]), 3)
        check = self.client.post("/api/anomaly/check", json={"kwh": 60}).get_json()
        self.assertEqual(check["rule"], "High")
        recs = self.client.get("/api/recommendations").get_json()
        self.assertEqual(recs["status"], "ok")
        self.assertTrue(all(r["reason"] for r in recs["recommendations"]))
        self.assertEqual(self.client.put("/api/settings", json={"tariff": 30, "currency": "PKR"}).status_code, 200)
        bill = self.client.get("/api/bill").get_json()
        self.assertAlmostEqual(bill["totals"]["daily"], bill["tariff"] * self.client.get("/api/appliances").get_json()["totals"]["daily"], places=2)
        report = self.client.get("/api/reports").get_json()
        self.assertTrue(report["has_readings"])
        self.assertEqual(len(report["top_appliances"]), 5)
        self.assertGreater(report["co2"]["last30_kg"], 0)
        self.assertEqual(self.client.get("/api/dashboard").status_code, 200)

    def test_model_lab_compares_permitted_algorithms(self):
        self.assertEqual(self.client.get("/api/models").get_json()["status"], "no_data")
        seed()
        lab = self.client.get("/api/models").get_json()
        self.assertEqual(lab["status"], "ok")
        names = [r["model"] for r in lab["forecasting"]["rows"]]
        for expected in ("Linear Regression", "KNN Regressor (k=5)", "Decision Tree Regressor", "ANN (MLP 16-8)"):
            self.assertIn(expected, names)
        self.assertEqual(sum(1 for r in lab["forecasting"]["rows"] if r["best"]), 1)
        self.assertEqual(len(lab["classification"]["rows"]), 3)
        self.assertIn("kwh", lab["tree_rules"])

    def test_budget_export_and_erase(self):
        seed()
        self.assertEqual(self.client.put("/api/settings", json={"budget_kwh": 650}).status_code, 200)
        dash = self.client.get("/api/dashboard").get_json()
        self.assertEqual(dash["budget"]["budget"], 650)
        self.assertGreater(dash["budget"]["projected"], 0)
        self.assertEqual(self.client.put("/api/settings", json={"budget_kwh": -3}).status_code, 400)
        exported = self.client.get("/api/export").get_json()
        self.assertEqual(len(exported["appliances"]), 13)
        self.assertGreater(len(exported["readings"]), 100)
        self.assertEqual(self.client.delete("/api/data").status_code, 200)
        self.assertEqual(self.client.get("/api/readings").get_json()["count"], 0)
        self.assertEqual(self.client.get("/api/appliances").get_json()["appliances"], [])

    def test_backup_never_exceeds_limits(self):
        seed()
        for inverter, battery, hours in [(800, 3, 4), (3000, 10, 5), (300, 1, 2), (50, 0.2, 1)]:
            res = self.client.post("/api/backup", json={"inverter_w": inverter, "battery_kwh": battery, "hours": hours}).get_json()
            for plan in res["plans"]:
                self.assertLessEqual(plan["total_w"], inverter)
                self.assertLessEqual(plan["energy_kwh"], battery + 1e-9)
                self.assertTrue(plan["valid"])
        self.assertEqual(self.client.post("/api/backup", json={"inverter_w": 0, "battery_kwh": 1, "hours": 1}).status_code, 400)
        self.assertIn("does NOT guarantee electrical safety", " ".join(res["safety_notes"]))

    def test_insufficient_data_is_safe(self):
        self.assertEqual(self.client.get("/api/prediction").get_json()["status"], "no_data")
        for day in range(1, 6):
            self.client.post("/api/readings", json={"date": f"2026-03-0{day}", "kwh": 10 + day})
        self.assertEqual(self.client.get("/api/prediction").get_json()["status"], "insufficient")
        self.assertEqual(self.client.get("/api/anomaly").get_json()["status"], "insufficient")
        self.assertEqual(self.client.get("/api/unknown").status_code, 404)


if __name__ == "__main__":
    unittest.main(verbosity=2)
