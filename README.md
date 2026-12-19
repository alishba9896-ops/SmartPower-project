# SmartPower - AI-Based Household Electricity Monitoring and Management

Python backend + React GUI + colourful console version. Team: Alishba (245191), Minahil (245177).
Instructor: Sir Mustajab Hussain.

## Option A - Web GUI (React + Flask)
    pip install -r requirements.txt
    python api.py
Open http://127.0.0.1:5000  (the built GUI in frontend/dist is served by Flask - no Node.js needed).

### Developing the React frontend (needs Node.js 18+)
    cd frontend
    npm install
    npm run dev        # http://localhost:5173  (calls the Flask API on :5000 through a proxy)
    npm run build      # rebuilds frontend/dist
Keep `python api.py` running in another terminal while using `npm run dev`.

## Option B - Console app
    python main.py

## Dummy dataset (for demonstration)
- In the GUI: click **Load dummy dataset** on the Dashboard / Readings page (13 appliances + ~120 days of readings).
- In the console: menu 3 > option 6.
- Ready-made CSV files: `sample_data/dummy_appliances.csv`, `sample_data/dummy_daily_readings.csv`
  (import the readings file with the GUI "Import CSV" button or console menu 3 > option 5).
- Regenerate them with `python sample_data.py`.
All dummy readings are marked `synthetic` and shown with a warning. They are never real household data.
Remove them any time (GUI: "Remove dummy data", console: menu 3 > option 7).

## Tests
    python test_smartpower.py     # 15 console/logic tests
    python test_api.py            # 5 API tests (every endpoint, validation, dummy data)

## AI concepts
- Linear Regression (prediction.py) - 7-day demand forecast, chronological split, MAE/RMSE.
- Decision Tree (anomaly_detection.py) - Low/Normal/High, accuracy/precision/recall/confusion matrix.
- Knapsack search (backup_planner.py) - exact 0/1 knapsack under inverter and battery limits.

## Structure
main.py (console) | api.py (Flask REST API) | services.py (JSON-ready feature functions) |
appliance_manager.py, consumption.py, data_manager.py, prediction.py, anomaly_detection.py,
recommendations.py, bill_calculator.py, backup_planner.py, reports.py, ui.py, sample_data.py |
frontend/ (React + Vite + Recharts) | data/ (CSV storage) | sample_data/ | reports/charts/

## REST API (JSON)
GET /api/dashboard, /api/appliances, /api/readings, /api/prediction, /api/anomaly, /api/recommendations,
/api/bill, /api/reports, /api/settings | POST /api/appliances, /api/readings, /api/readings/import, /api/sample,
/api/anomaly/check, /api/backup | PUT /api/appliances/<id>, /api/settings | DELETE /api/appliances/<id>,
/api/readings/<date>, /api/sample

## Limits
Bill estimates are energy charge only. Outage plans do NOT guarantee electrical safety: check surge power,
inverter efficiency, battery discharge limits and compatibility separately.
Console colours/animations turn off automatically when piped; force plain text with SMARTPOWER_PLAIN=1.
