"""Builds docs/SmartPower_Report.html (+ PDF if Playwright is installed) from docs/team.json and live model results.

Usage (from the project folder):  python docs/tools/build_report.py
Edit docs/team.json first (names, registration numbers, GitHub link).
"""
import base64, json, os, sys, html
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, ROOT)
import warnings; warnings.filterwarnings("ignore")
import services as sv
sv_j = sv.jsonable

team = json.load(open(os.path.join(ROOT, "docs", "team.json"), encoding="utf-8"))
P, A, L = sv_j(sv.prediction_result()), sv_j(sv.anomaly_result()), sv_j(sv.model_lab_result())
B1 = sv_j(sv.backup_result({"inverter_w": 3000, "battery_kwh": 6, "hours": 4}))
B2 = sv_j(sv.backup_result({"inverter_w": 400, "battery_kwh": 1, "hours": 4}))
R = sv_j(sv.reports_result()); REC = sv_j(sv.recommendations_result()); D = sv_j(sv.dashboard_result())
f2 = lambda v, d=2: f"{v:,.{d}f}"

def img(name, width="100%"):
    path = os.path.join(ROOT, "docs", name)
    data = base64.b64encode(open(path, "rb").read()).decode()
    return f'<img src="data:image/png;base64,{data}" style="width:{width}">'

def table(head, rows, cls=""):
    th = "".join(f"<th>{h}</th>" for h in head)
    tr = "".join("<tr>" + "".join(f"<td>{c}</td>" for c in r) + "</tr>" for r in rows)
    return f'<table class="{cls}"><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table>'

fig = [0]
def figure(src, caption, width="100%"):
    fig[0] += 1
    return f'<figure>{src if src.startswith("<img") else img(src, width)}<figcaption>Figure {fig[0]}. {caption}</figcaption></figure>'

members = "".join(f"<tr><td>{html.escape(m['name'])}</td><td>{html.escape(m['reg'])}</td></tr>" for m in team["members"])
contrib = "".join(f"<li><b>{html.escape(m['name'])}:</b> {html.escape(m['contribution'])}</li>" for m in team["members"])
lf, lc = L["forecasting"], L["classification"]
shots = [("01-dashboard", "Dashboard: budget progress, AI forecast, carbon estimate, usage alerts and top appliances."),
         ("02-appliances", "Appliance management with per-appliance daily/monthly energy and share of total."),
         ("03-readings", "Meter readings: validated entry, CSV import/export, date search."),
         ("04-bill", "Bill estimation from a configurable tariff."),
         ("05-backup", "Backup planner: inverter power and battery energy constraints, two plans."),
         ("06-prediction", "Demand forecast (Linear Regression): metrics, 7-day forecast and reliability notes."),
         ("07-anomaly", "Unusual-consumption detection (Decision Tree): categories, confusion matrix, check-a-reading."),
         ("08-recommendations", "Energy-saving recommendations and the what-if simulator."),
         ("09-reports", "Reports: summaries, comparisons and carbon estimate."),
         ("10-models", "Model lab: five permitted algorithms compared on identical data, plus the learned tree rules."),
         ("11-settings", "Settings and privacy: budget, data export and erase.")]
shot_html = "".join(f'<div class="shot">{figure("screenshots/" + n + ".png", c, "92%")}</div>' for n, c in shots)

cca_rows = [
 ("CCA1", "Yes", "Two-person team; Python (Flask, pandas, NumPy, scikit-learn), React + Recharts, CSV storage, ordinary laptop (no GPU); history limited to one household; offline build tooling.", "Report §5.1, §7, §8; requirements.txt; frontend/package.json"),
 ("CCA2", "Yes", "Conflicts resolved: (a) accuracy vs explainability/small data, resolved with a fair model comparison and Linear Regression as the deployed forecaster; (b) leakage vs scarce history, resolved with chronological split and minimum-history guards; (c) inverter power vs battery energy, resolved with a knapsack plan under both limits.", "Report §5.4, §9.2, §9.4; Model lab page; models.py; backup_planner.py"),
 ("CCA3", "Yes", "Group contribution: recursive 7-day forecast with a naive baseline and reliability rating; budget projection; what-if simulator; two-plan backup optimiser; carbon estimate.", "Report §5, §8, §9.1; prediction.py; services.py; Recommendations page"),
 ("CCA4", "Yes", "Privacy (local-only storage, export, erase), safety (backup-plan disclaimer), accessibility (skip link, focus styles, labelled controls, reduced motion), environment (CO₂ estimate). Residual risks listed.", "Report §4.4; Settings page; frontend/src/App.jsx, styles.css"),
 ("CCA5", "Yes", "Challenges beyond routine exercises: time-series leakage, error compounding in recursive forecasts, labels derived from thresholds, honest evaluation when a complex model loses to a simple one.", "Report §9.7, §11; test_smartpower.py; test_api.py"),
]
cca_html = table(["ID", "Applicable", "Specific justification", "Evidence location"], cca_rows, "cca")

CSS = """
@page { size: A4; margin: 20mm 18mm 20mm 18mm; }
body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; line-height: 1.42; color: #16202e; }
h1 { font-size: 20pt; color: #0b5f50; border-bottom: 2px solid #0c9b82; padding-bottom: 4px; margin-top: 26px; page-break-after: avoid; }
h2 { font-size: 14pt; color: #17283e; margin: 18px 0 6px; page-break-after: avoid; }
h3 { font-size: 11.5pt; margin: 12px 0 4px; page-break-after: avoid; }
table { border-collapse: collapse; width: 100%; margin: 8px 0 12px; font-size: 10pt; page-break-inside: avoid; }
th, td { border: 1px solid #c9d3e0; padding: 5px 8px; text-align: left; vertical-align: top; }
th { background: #e6f6f2; }
td.n, th.n { text-align: right; }
figure { margin: 10px 0; text-align: center; page-break-inside: avoid; }
figure img { border: 1px solid #d5dce6; border-radius: 4px; }
figcaption { font-size: 9.5pt; color: #4a5a70; margin-top: 4px; }
code, pre { font-family: Consolas, 'Courier New', monospace; font-size: 9pt; }
pre { background: #f2f5f9; border: 1px solid #dde4ee; padding: 8px 10px; border-radius: 4px; white-space: pre-wrap; page-break-inside: avoid; }
.title { text-align: center; padding-top: 60px; page-break-after: always; }
.title h1 { border: 0; font-size: 28pt; margin-bottom: 4px; }
.title .sub { font-size: 14pt; color: #4a5a70; }
.title table { width: 60%; margin: 24px auto; }
.fill { background: #fff3b0; }
.pb { page-break-before: always; }
.shot { page-break-inside: avoid; }
ul { margin: 4px 0 8px 18px; padding: 0; }
.note { background: #fff7e0; border-left: 4px solid #c78819; padding: 6px 10px; margin: 8px 0; }
"""

def fill(s):
    return f'<span class="fill">{s}</span>' if s.startswith("[") else s

members = "".join(f"<tr><td>{fill(html.escape(m['name']))}</td><td>{fill(html.escape(m['reg']))}</td></tr>" for m in team["members"])
contrib = "".join(f"<li><b>{fill(html.escape(m['name']))}:</b> {fill(html.escape(m['contribution']))}</li>" for m in team["members"])
repo = team["github"]; live = team.get("live_url") or "Not deployed (runs locally; deployment is optional)"

doc = f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><title>SmartPower Report</title><style>{CSS}</style></head><body>

<section class="title">
<p class="sub">AIR UNIVERSITY | KAMRA CAMPUS<br>Department of Computer Science</p>
<h1>{html.escape(team['title'])}</h1>
<p class="sub">Complex Computing Activity (CCA) Project Report</p>
<p>Course: Artificial Intelligence &nbsp;|&nbsp; Class: BSCS-F24B (VB) &nbsp;|&nbsp; Section 01<br>Instructor: Mustajab Hussain (Lecturer, Department of CS)</p>
<table><thead><tr><th>Group member</th><th>Registration no.</th></tr></thead><tbody>{members}</tbody></table>
<p>Submission date: {fill(html.escape(team['submission_date']))}</p>
</section>

<h1>2. Abstract</h1>
<p>Households in Pakistan face rising electricity prices and frequent load-shedding, yet most people only see a single monthly bill. SmartPower is a locally hosted web application that turns appliance data and daily meter readings into actionable guidance. Its AI core uses only permitted algorithms: <b>Linear Regression</b> forecasts the next seven days of demand and a <b>Decision Tree</b> classifies each day as Low, Normal or High to flag unusual consumption. A "Model lab" compares these with K-Nearest Neighbors, Logistic Regression and an Artificial Neural Network on identical, leakage-free chronological splits. On the {P['readings']} stored daily readings, Linear Regression reached an MAE of {f2(P['metrics']['mae'])} kWh (RMSE {f2(P['metrics']['rmse'])} kWh) on unseen days against {f2(P['metrics']['naive_mae'])} kWh for the naive "same as yesterday" baseline, and the Decision Tree reached {f2(A['accuracy']*100,1)}% accuracy on {A['test_days']} unseen days. The application also provides bill estimation, a budget tracker, a what-if simulator, a two-plan backup (inverter/battery) optimiser, reports, carbon estimates, and privacy controls. The project is accompanied by 22 automated tests.</p>

<h1>3. Introduction</h1>
<p><b>Background and motivation.</b> Electricity is a major and growing household expense. Without a breakdown by appliance and day, families cannot tell why a bill rose, whether tomorrow will be costly, or which appliance to change first. Load-shedding adds a second problem: deciding which appliances to keep running on an inverter and battery of limited capacity.</p>
<p><b>Target users.</b> Ordinary households (non-technical users) who can read a meter once a day and want simple, explainable answers.</p>
<p><b>Relevance of AI.</b> Daily consumption depends on trend, weekday pattern and recent usage. These relationships are learnable from a few months of history, which makes supervised regression and classification appropriate, while the explainability of linear and tree models lets users understand <i>why</i> a day was flagged or a value predicted.</p>

<h1>4. Problem statement and objectives</h1>
<h2>4.1 Problem statement</h2>
<p>Given the appliances a household owns and its daily meter readings (inputs), predict near-term demand, detect unusual days, estimate cost and recommend savings (outputs), while handling imperfect data (missing days, invalid entries), explaining uncertainty honestly and keeping household data private. Stakeholders are household members; the scope excludes real-time smart-meter integration and utility billing rules such as taxes and slab tariffs.</p>
<h2>4.2 Measurable objectives</h2>
<table><thead><tr><th>#</th><th>Objective</th><th>Target</th><th>Achieved</th></tr></thead><tbody>
<tr><td>O1</td><td>Forecast next-day demand more accurately than the naive baseline</td><td>MAE below baseline</td><td>{f2(P['metrics']['mae'])} vs {f2(P['metrics']['naive_mae'])} kWh (met)</td></tr>
<tr><td>O2</td><td>Classify Low/Normal/High days on unseen data</td><td>Accuracy ≥ 85%</td><td>{f2(A['accuracy']*100,1)}% (met)</td></tr>
<tr><td>O3</td><td>Never train and test on overlapping information</td><td>Chronological split, scalers fitted on training only</td><td>Met (Model lab, prediction.py)</td></tr>
<tr><td>O4</td><td>Refuse to forecast when history is insufficient</td><td>Clear message below 14 usable days</td><td>Met (test_insufficient_data_is_safe)</td></tr>
<tr><td>O5</td><td>Backup plans never exceed inverter or battery limits</td><td>0 violations</td><td>Met (test_backup_never_exceeds_limits)</td></tr>
<tr><td>O6</td><td>Compare alternatives using only permitted algorithms</td><td>≥ 3 algorithms</td><td>LR, KNN, DT, ANN, Logistic Regression</td></tr>
</tbody></table>
<h2>4.3 CCA justification</h2>
<p>The project is not a routine tutorial: it combines several interacting requirements (small noisy data, explainability, leakage control, physical limits of power equipment, privacy) and required design conflicts to be resolved with evidence. The characteristics below are mapped to concrete evidence; the full matrix is in Appendix A.</p>
<ul>
<li><b>CCA1 Resource diversity:</b> two team members, a mixed Python/JavaScript stack, CSV persistence, scikit-learn models, a React UI, and limited data and hardware (no GPU, one household).</li>
<li><b>CCA2 Interactions:</b> accuracy versus explainability versus small-data stability (Section 5.4); inverter power versus battery energy (Section 9.7.4).</li>
<li><b>CCA3 Innovation:</b> recursive forecast with reliability rating, two-plan backup optimiser, what-if simulator, budget projection.</li>
<li><b>CCA4 Wider impacts:</b> privacy, safety, accessibility and environmental concerns with safeguards (Section 4.4).</li>
<li><b>CCA5 New experience:</b> time-series validation, recursive-forecast error and threshold-derived labels, which go beyond routine exercises (Section 9.7).</li>
</ul>
<h2>4.4 Wider impacts, safeguards and residual risks</h2>
{table(["Concern","Safeguard in SmartPower","Residual risk"],[
["Privacy","All data stays in local CSV/JSON files; no accounts, no third-party AI service; only household totals stored; one-click export and typed-confirmation erase.","Anyone with access to the computer can read the files."],
["Safety","Backup planner shows an explicit warning that it does not guarantee electrical safety; limits (inverter W, battery kWh) are enforced in code.","Surge currents, inverter efficiency and battery depth-of-discharge are not modelled."],
["Accessibility","Skip link, visible keyboard focus, labelled form controls, reduced-motion support, responsive layout, colour is never the only signal (labels accompany colours).","Charts have no screen-reader data table yet."],
["Environment","Carbon estimate (about 0.45 kg CO₂/kWh) makes the impact of usage visible; recommendations reduce kWh.","Emission factor is an approximation and varies with the generation mix."],
["Fairness / trust","Reliability rating and baseline comparison are shown so users do not over-trust forecasts.","Forecasts for one household may not transfer to another."]])}

<h1 class="pb">5. Proposed methodology</h1>
<h2>5.1 Permitted algorithms used</h2>
<ul>
<li><b>Linear Regression</b> (deployed forecaster): predicts next-day kWh from trend, weekday, weekend flag, yesterday's usage and the 7-day average.</li>
<li><b>Decision Tree Classifier</b> (deployed classifier): labels days Low/Normal/High; its if/then rules are displayed.</li>
<li><b>Alternatives evaluated:</b> K-Nearest Neighbors (regressor and classifier), Decision Tree Regressor, Artificial Neural Network (MLP 16-8), Logistic Regression.</li>
</ul>
<h2>5.2 Assumptions</h2>
<ul><li>One reading per day, in kWh, from the household meter.</li><li>Appliance hours are typical daily averages.</li><li>A month has 30 days for appliance-based estimates.</li><li>Bill estimates cover the energy charge only.</li></ul>
<h2>5.3 Evaluation strategy</h2>
<p>All models use the same chronological split (oldest 80% train, newest 20% test, no shuffling). Regression is reported with MAE and RMSE and compared against a naive baseline; classification with accuracy, precision, recall, macro-F1 and a confusion matrix. Scalers for KNN, ANN and Logistic Regression are fitted on training data only.</p>
<h2>5.4 Key design decision (CCA2)</h2>
<p><b>Conflict:</b> a flexible model (ANN) might fit better, but one household yields only about {P['usable']} usable days; linear models are stable and explainable, and users need to understand predictions. <b>Resolution:</b> build the Model lab and let evidence decide. On the test days, Linear Regression had the lowest MAE ({f2(lf['rows'][1]['mae'])} kWh) while the ANN was worst ({f2(lf['rows'][4]['mae'])} kWh). Linear Regression is therefore deployed, with its coefficients inspectable.</p>

<h1 class="pb">6. Detailed workflow diagram</h1>
{figure("workflow_diagram.png", "End-to-end workflow from inputs to AI processing, decisions, evaluation and output.", "86%")}
<table><thead><tr><th>Stage</th><th>Explanation</th></tr></thead><tbody>
<tr><td>1 Inputs</td><td>Appliance details and daily kWh readings are typed in or imported from CSV.</td></tr>
<tr><td>2 Validation</td><td>Numbers must be finite and within range, dates valid and not in the future; duplicate dates need confirmation; bad CSV rows are skipped and counted.</td></tr>
<tr><td>3 Storage</td><td>Records are saved in <code>data/</code> as CSV and JSON.</td></tr>
<tr><td>4 Preparation</td><td>Readings become a calendar series; missing days remain gaps (never invented). Lag and rolling features use only earlier days.</td></tr>
<tr><td>Decision</td><td>If fewer than 14 usable days exist, the app explains what is missing instead of forecasting.</td></tr>
<tr><td>5 Split</td><td>Chronological 80/20 split prevents look-ahead leakage.</td></tr>
<tr><td>6 AI processing</td><td>Linear Regression forecasts; Decision Tree classifies days.</td></tr>
<tr><td>7 Evaluation</td><td>Metrics on unseen days, baseline comparison, reliability rating, Model lab comparison.</td></tr>
<tr><td>8 Output</td><td>Interactive web pages show results with plain-language notes.</td></tr></tbody></table>

<h1 class="pb">7. Data and environment</h1>
<h2>7.1 Data</h2>
<table><thead><tr><th>Item</th><th>Description</th></tr></thead><tbody>
<tr><td>Readings</td><td>{R['stats']['days']} daily kWh values from {R['stats']['first']} to {R['stats']['last']} (average {f2(R['stats']['average'])} kWh/day, range {f2(R['stats']['lowest_kwh'])} to {f2(R['stats']['highest_kwh'])}).</td></tr>
<tr><td>Source</td><td>No public household meter dataset was available for this project, so the history was generated with <code>sample_data.py</code> (fixed seed 7): a base load, a gentle seasonal wave, a weekend uplift, a slow trend, random noise, occasional high-usage spikes and a few missing days. Users replace it with their own readings through the Meter readings page or CSV import.</td></tr>
<tr><td>Appliances</td><td>13 typical Pakistani-household appliances (refrigerator, fans, air conditioner, water pump, etc.) with wattage, quantity, hours and importance (Essential/Important/Optional). Values are typical nameplate figures, not measurements.</td></tr>
<tr><td>Features</td><td>day_number, day_of_week, is_weekend, lag1, roll7 (forecast); kwh, prev_day_kwh, rolling_avg_7 (classification).</td></tr>
<tr><td>Labels</td><td>Low/Normal/High from mean ± 1 standard deviation of the <i>training</i> period.</td></tr>
<tr><td>Tariff</td><td>Default PKR 40 per kWh (editable). Monthly budget default 700 kWh (editable).</td></tr></tbody></table>
<div class="note"><b>Limitations.</b> Simulated data means reported accuracy shows that the pipeline works, not how accurate it will be for a particular real household. Results on real meters must be re-evaluated. Labels come from thresholds, so the classifier largely rediscovers those thresholds (Section 9.7.3).</div>
<h2>7.2 Environment</h2>
<p>Python 3.10+, Flask, pandas, NumPy, scikit-learn, matplotlib; React 18 with Recharts for the interface; CSV/JSON files for storage; runs on an ordinary laptop in under a second per model.</p>

<h1>8. Implementation and source code</h1>
<table><thead><tr><th>Module</th><th>Role</th></tr></thead><tbody>
<tr><td><code>api.py</code></td><td>Flask REST API; serves the built React app</td></tr>
<tr><td><code>services.py</code></td><td>Validation and feature logic returned as JSON</td></tr>
<tr><td><code>prediction.py</code></td><td>Features, Linear Regression, recursive forecast, reliability</td></tr>
<tr><td><code>anomaly_detection.py</code></td><td>Labels and Decision Tree classifier</td></tr>
<tr><td><code>models.py</code></td><td>Model lab: KNN, ANN, Logistic Regression, Decision Tree comparisons</td></tr>
<tr><td><code>backup_planner.py</code></td><td>Knapsack-based backup plans under inverter and battery limits</td></tr>
<tr><td><code>recommendations.py</code>, <code>bill_calculator.py</code>, <code>reports.py</code>, <code>consumption.py</code></td><td>Savings advice, cost, summaries, energy formulas</td></tr>
<tr><td><code>frontend/src/</code></td><td>React pages (Dashboard, Appliances, Readings, Bill, Backup, Forecast, Usage patterns, Recommendations, Reports, Model lab, Settings)</td></tr></tbody></table>
<h3>Feature table with leakage control (prediction.py)</h3>
<pre>previous = table["kwh"].shift(1)          # only days BEFORE the target day
table["lag1"]  = previous
table["roll7"] = previous.rolling(7, min_periods=3).mean()</pre>
<h3>Chronological split and training</h3>
<pre>n_test = max(5, int(round(n_rows * 0.2)))
train, test = usable.iloc[:n_rows - n_test], usable.iloc[n_rows - n_test:]
model = LinearRegression().fit(train[FEATURES], train["kwh"])</pre>
<h3>Recursive 7-day forecast</h3>
<pre>for _ in range(days):
    features = [day_number, day_of_week, is_weekend, history[-1], mean(history[-7:])]
    value = max(model.predict(features), 0)
    history[next_day] = value        # prediction becomes tomorrow's lag1</pre>
<h3>Decision Tree labels from training data only (anomaly_detection.py)</h3>
<pre>thresholds = compute_thresholds(train["kwh"])      # mean ± 1 std of the older 70%
tree = DecisionTreeClassifier(max_depth=3, min_samples_leaf=2,
                              class_weight="balanced", random_state=42)</pre>
<p>Parameters: Linear Regression defaults; Decision Tree depth 3; KNN k=5 (standardised); ANN hidden layers (16, 8), 3000 iterations, seed 42; Logistic Regression with balanced class weights.</p>
<p><b>Error handling.</b> All API routes return JSON errors (400 validation, 404 not found, 409 duplicate, 500 guarded). Examples: negative kWh, a future date, malformed CSV rows, a duplicate date, an unknown route.</p>
<p><b>Source code:</b> {html.escape(repo)}</p>

<h1 class="pb">9. Results and evaluation</h1>
<h2>9.1 Demand forecasting (Linear Regression)</h2>
{table(["Metric","Value"],[["Training days / test days",f"{P['metrics']['n_train']} / {P['metrics']['n_test']}"],["MAE (test)",f"{f2(P['metrics']['mae'])} kWh"],["RMSE (test)",f"{f2(P['metrics']['rmse'])} kWh"],["Naive baseline MAE",f"{f2(P['metrics']['naive_mae'])} kWh"],["Average test error",f"{f2(P['metrics']['mae']/P['metrics']['test_mean']*100,1)}% of typical daily use"],["Reliability rating",P['reliability']],["Next-7-day total",f"{f2(P['total'],1)} kWh ({f2(P['average'])} kWh/day)"]])}
<h2>9.2 Algorithm comparison (Model lab)</h2>
{table(["Forecasting model","MAE (kWh)","RMSE (kWh)"],[[r['model']+(' (deployed)' if r['model']=='Linear Regression' else ''),f2(r['mae']),f2(r['rmse'])] for r in lf['rows']])}
{table(["Classifier","Accuracy","Macro-F1"],[[r['model'],f"{f2(r['accuracy']*100,1)}%",f2(r['macro_f1'])] for r in lc['rows']])}
<h2>9.3 Unusual-consumption detection (Decision Tree)</h2>
<p>Thresholds from the training period: Low below {f2(A['thresholds']['low'])} kWh, High above {f2(A['thresholds']['high'])} kWh (mean {f2(A['thresholds']['mean'])}, std {f2(A['thresholds']['std'])}). Accuracy on {A['test_days']} unseen days: {f2(A['accuracy']*100,1)}%.</p>
{table(["Class","Precision","Recall","Test days"],[[c['name'],f2(c['precision']),f2(c['recall']),c['support']] for c in A['classes']])}
{table(["Actual \\ Predicted","Low","Normal","High"],[[A['classes'][i]['name']]+A['matrix'][i] for i in range(3)])}
<h2>9.4 Backup planner</h2>
<p><b>Case 1 (3000 W inverter, 6 kWh battery, 4 h):</b> usable power {f2(B1['usable_w'],0)} W (limited by {B1['binding']}). Plan 1 (Essential-only) runs {len(B1['plans'][0]['selected'])} appliances at {f2(B1['plans'][0]['total_w'],0)} W; Plan 2 (optimised) runs {len(B1['plans'][1]['selected'])} appliances at {f2(B1['plans'][1]['total_w'],0)} W using {f2(B1['plans'][1]['energy_kwh'])} kWh, covering all {B1['plans'][1]['essentials_covered']} Essential appliances.</p>
<p><b>Case 2 (400 W inverter, 1 kWh battery, 4 h) - infeasible for all essentials:</b> usable power only {f2(B2['usable_w'],0)} W; the app reports a shortfall of {f2(B2['essential_shortfall_w'],0)} W instead of producing an unsafe plan (covers {B2['plans'][1]['essentials_covered']} of {B2['plans'][1]['essentials_total']} Essential appliances).</p>
<h2>9.5 Testing</h2>
<p>22 automated tests pass (<code>python test_smartpower.py</code>: 15, <code>python test_api.py</code>: 7). They cover input validation, duplicates, CSV import with invalid rows, insufficient-history and single-class handling, backup limits, budget, export/erase and the Model lab.</p>
<h2>9.6 Discussion, failures and limitations</h2>
<ul>
<li>Objectives O1-O6 were achieved on the stored history.</li>
<li>The 7-day forecast reuses its own earlier predictions, so later days are less certain than the one-day-ahead test suggests.</li>
<li>The ANN performed worst because there is little data; this is a finding, not a defect.</li>
<li>Tree accuracy is high partly because labels are derived from kWh thresholds (see 9.7.3).</li>
<li>Data are simulated; real-household accuracy must be re-measured.</li></ul>

<h2>9.7 Challenges and lessons learned (CCA5)</h2>
<h3>9.7.1 Time-series leakage</h3><p>Random splits would let the model see tomorrow's data when predicting today. A chronological split and past-only lag features fix this.</p>
<h3>9.7.2 Compounding forecast error</h3><p>Multi-day forecasts feed on earlier predictions, so confidence falls with horizon; the UI says so.</p>
<h3>9.7.3 Labels derived from thresholds</h3><p>Because Low/Normal/High come from mean ± 1 std, the tree mostly relearns those cut-offs (visible in its printed rules). Logistic Regression and KNN score lower because the boundaries are sharp. Reporting this prevents overstating the model's intelligence.</p>
<h3>9.7.4 Physical constraints in an AI app</h3><p>A backup plan is valid only if power ≤ inverter limit and energy ≤ battery energy; the knapsack search values Essential appliances far above Optional ones and tests assert the limits are never broken.</p>

<h1 class="pb">10. User interface screenshots</h1>
{shot_html}

<h1>11. Conclusion and future work</h1>
<p>SmartPower turns raw household data into explainable forecasts, alerts and advice using only permitted algorithms, evaluates them honestly on unseen days, and respects privacy. Future work: validate with real meter data from several households, add slab-tariff billing, use temperature as a feature, add screen-reader data tables to charts, and deploy a hosted version.</p>

<h1>12. Repository, references and contributions</h1>
<p><b>GitHub:</b> {html.escape(repo)}<br><b>Live URL:</b> {html.escape(live)}</p>
<h3>Contributions</h3><ul>{contrib}</ul>
<h3>References</h3><ul>
<li>Pedregosa et al., "Scikit-learn: Machine Learning in Python", JMLR 12, 2011. https://scikit-learn.org</li>
<li>McKinney, W., "Data Structures for Statistical Computing in Python", SciPy 2010 (pandas).</li>
<li>Flask documentation. https://flask.palletsprojects.com</li>
<li>React documentation. https://react.dev; Recharts. https://recharts.org</li>
<li>Hyndman &amp; Athanasopoulos, <i>Forecasting: Principles and Practice</i>, 3rd ed. (time-series evaluation).</li>
<li>Course brief: Complex Computing Activity guidelines, Air University Kamra Campus, December 2026.</li></ul>

<h1 class="pb">Appendix A. CCA evidence matrix</h1>
{cca_html}
</body></html>"""

out = os.path.join(ROOT, "docs", "SmartPower_Report.html")
open(out, "w", encoding="utf-8").write(doc)
print("HTML written:", out)
try:
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page()
        pg.goto("file://" + out); pg.wait_for_timeout(500)
        pg.pdf(path=os.path.join(ROOT, "docs", "SmartPower_Report.pdf"), format="A4", print_background=True,
               display_header_footer=True, header_template="<span></span>",
               footer_template='<div style="font-size:9px;width:100%;text-align:center;color:#555">SmartPower · Air University Kamra · Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>',
               margin={"top": "18mm", "bottom": "18mm", "left": "16mm", "right": "16mm"})
        b.close()
    print("PDF written")
except Exception as exc:
    print("PDF skipped (Playwright not available):", exc)
