// Builds docs/SmartPower_Presentation.pptx  (run: node docs/tools/build_slides.js; needs pptxgenjs)
const pptxgen = require("pptxgenjs");
const path = require("path");
const fs = require("fs");
const ROOT = path.resolve(__dirname, "..", "..");
const M = JSON.parse(fs.readFileSync(process.env.METRICS || "/home/claude/metrics.json", "utf8"));
const team = JSON.parse(fs.readFileSync(path.join(ROOT, "docs", "team.json"), "utf8"));
const SHOTS = process.env.SHOTS || path.join(ROOT, "docs", "screenshots", "slides");
const f2 = (v, d = 2) => Number(v).toFixed(d);

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9"; // 10 x 5.625 in
pres.title = "SmartPower - AI Household Electricity Management";
const NAVY = "111D2E", TEAL = "0C9B82", INK = "17283E", MUTED = "5A6A80", PALE = "F5F7FB", PURPLE = "7759C7", AMBER = "C78819";
const FONT = "Calibri";

function base(title, section) {
  const s = pres.addSlide();
  s.background = { color: "FFFFFF" };
  s.addShape(pres.ShapeType.rect, { x: 0, y: 0, w: 10, h: 0.12, fill: { color: TEAL }, line: { color: TEAL, width: 0 } });
  s.addText(title, { x: 0.5, y: 0.3, w: 9, h: 0.6, fontFace: FONT, fontSize: 26, bold: true, color: INK, margin: 0, isTextBox: true });
  s.addText(section, { x: 0.5, y: 5.25, w: 6, h: 0.25, fontFace: FONT, fontSize: 10, color: MUTED, margin: 0, isTextBox: true });
  return s;
}
const bullets = (items, o = {}) => items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1, paraSpaceAfter: 6 } }));
function card(s, x, y, w, h, head, body, color = TEAL) {
  s.addShape(pres.ShapeType.roundRect, { x, y, w, h, fill: { color: PALE }, line: { color: "DDE4EE", width: 1 }, rectRadius: 0.08 });
  s.addShape(pres.ShapeType.rect, { x, y: y + 0.1, w: 0.06, h: h - 0.2, fill: { color }, line: { color, width: 0 } });
  s.addText(head, { x: x + 0.2, y: y + 0.08, w: w - 0.3, h: 0.34, fontFace: FONT, fontSize: 13, bold: true, color: INK, margin: 0, isTextBox: true });
  s.addText(body, { x: x + 0.2, y: y + 0.42, w: w - 0.3, h: h - 0.5, fontFace: FONT, fontSize: 11, color: MUTED, valign: "top", margin: 0, isTextBox: true });
}

// 1 Title
let s = pres.addSlide(); s.background = { color: NAVY };
s.addText("AIR UNIVERSITY | KAMRA CAMPUS  ·  Department of Computer Science", { x: 0.6, y: 0.5, w: 8.8, h: 0.3, fontFace: FONT, fontSize: 12, color: "9FB3C8", margin: 0, isTextBox: true });
s.addText("SmartPower", { x: 0.6, y: 1.35, w: 8.8, h: 0.9, fontFace: FONT, fontSize: 54, bold: true, color: "FFFFFF", margin: 0, isTextBox: true });
s.addText("AI-assisted household electricity management", { x: 0.6, y: 2.25, w: 8.8, h: 0.5, fontFace: FONT, fontSize: 22, color: "5FD6C0", margin: 0, isTextBox: true });
s.addText(team.members.map((m, i) => ({ text: `${m.name}  ·  ${m.reg}`, options: { breakLine: i < team.members.length - 1 } })), { x: 0.6, y: 3.3, w: 8.8, h: 0.7, fontFace: FONT, fontSize: 14, color: "FFFFFF", margin: 0, isTextBox: true });
s.addText("Artificial Intelligence · BSCS-F24B (VB) · Complex Computing Activity · Instructor: Mustajab Hussain", { x: 0.6, y: 4.6, w: 8.8, h: 0.3, fontFace: FONT, fontSize: 12, color: "9FB3C8", margin: 0, isTextBox: true });
s.addNotes("Introduce both members and what each built. SmartPower helps a household understand, predict and reduce its electricity use using only permitted ML algorithms.");

// 2 Problem
s = base("The problem and our objectives", "Problem statement");
card(s, 0.5, 1.1, 4.4, 1.55, "Problem", "Households see one monthly bill, with no view of which appliance or which day caused it, no warning about tomorrow, and no help choosing what to run on a limited inverter and battery during load-shedding.");
card(s, 5.1, 1.1, 4.4, 1.55, "Users and scope", "Non-technical households reading their meter once a day. Local web app; no smart-meter integration, no tax or slab billing.", PURPLE);
s.addText("Measurable objectives", { x: 0.5, y: 2.85, w: 9, h: 0.3, fontFace: FONT, fontSize: 14, bold: true, color: INK, margin: 0, isTextBox: true });
s.addText(bullets([
  `Beat the naive baseline: MAE ${f2(M.pred.metrics.mae)} vs ${f2(M.pred.metrics.naive_mae)} kWh (met)`,
  `Classify Low/Normal/High days on unseen data: ${f2(M.anom.accuracy * 100, 1)}% accuracy, target ≥ 85% (met)`,
  "No train/test leakage; refuse to forecast with too little history",
  "Backup plans never exceed inverter power or battery energy",
]), { x: 0.5, y: 3.2, w: 9, h: 1.9, fontFace: FONT, fontSize: 13, color: INK, valign: "top", margin: 0, isTextBox: true });
s.addNotes("Stress that the objectives are measurable and each one is tested.");

// 3 CCA
s = base("Complex Computing Activity: what makes it non-routine", "CCA justification");
const cca = [["CCA1", "Resources", "Mixed Python/React stack, scikit-learn, CSV storage, small single-household data, laptop only", TEAL],
  ["CCA2", "Interactions", "Accuracy vs explainability vs tiny data; inverter power vs battery energy", PURPLE],
  ["CCA3", "Innovation", "Recursive forecast + reliability rating, two-plan backup optimiser, what-if simulator", AMBER],
  ["CCA4", "Wider impacts", "Local-only data, export/erase, safety warning, accessibility, CO₂ estimate", "4774D1"],
  ["CCA5", "New experience", "Time-series leakage, compounding forecast error, threshold-derived labels", "D84B58"]];
cca.forEach((c, i) => {
  const y = 1.05 + i * 0.8;
  s.addShape(pres.ShapeType.roundRect, { x: 0.5, y, w: 9, h: 0.7, fill: { color: PALE }, line: { color: "DDE4EE", width: 1 }, rectRadius: 0.06 });
  s.addShape(pres.ShapeType.rect, { x: 0.5, y, w: 1.1, h: 0.7, fill: { color: c[3] }, line: { color: c[3], width: 0 } });
  s.addText(c[0], { x: 0.5, y, w: 1.1, h: 0.7, align: "center", valign: "middle", fontFace: FONT, fontSize: 15, bold: true, color: "FFFFFF", margin: 0, isTextBox: true });
  s.addText(c[1], { x: 1.75, y, w: 1.8, h: 0.7, valign: "middle", fontFace: FONT, fontSize: 14, bold: true, color: INK, margin: 0, isTextBox: true });
  s.addText(c[2], { x: 3.5, y, w: 5.9, h: 0.7, valign: "middle", fontFace: FONT, fontSize: 12, color: MUTED, margin: 0, isTextBox: true });
});
s.addNotes("The course requires CCA1 and CCA2 plus at least one more; we evidence all five. Evidence matrix is Appendix A of the report.");

// 4 Method
s = base("AI method and the design trade-off", "Methodology");
card(s, 0.5, 1.1, 2.9, 1.7, "Linear Regression", "Forecasts next-day kWh from trend, weekday, weekend, yesterday and 7-day average. Deployed for the 7-day forecast.");
card(s, 3.55, 1.1, 2.9, 1.7, "Decision Tree", "Classifies each day Low / Normal / High. Its if-then rules are shown to the user.", PURPLE);
card(s, 6.6, 1.1, 2.9, 1.7, "Alternatives tested", "KNN, Decision Tree Regressor, ANN (MLP), Logistic Regression: all on the same split.", AMBER);
s.addText("Trade-off resolved with evidence", { x: 0.5, y: 3.05, w: 9, h: 0.3, fontFace: FONT, fontSize: 14, bold: true, color: INK, margin: 0, isTextBox: true });
s.addText(bullets([
  "A neural network is flexible but a single household gives about 170 usable days; linear models are stable and explainable.",
  "Chronological 80/20 split; scalers fitted on training data only; naive baseline always shown.",
  `Result: Linear Regression had the lowest MAE (${f2(M.lab.forecasting.rows[1].mae)} kWh); the ANN was worst (${f2(M.lab.forecasting.rows[4].mae)} kWh).`,
]), { x: 0.5, y: 3.4, w: 9, h: 1.7, fontFace: FONT, fontSize: 13, color: INK, valign: "top", margin: 0, isTextBox: true });

// 5 Workflow
s = base("Detailed workflow", "Methodology · workflow diagram");
s.addImage({ path: path.join(ROOT, "docs", "workflow_diagram.png"), x: 2.4, y: 0.95, w: 5.2, h: 4.25 });
s.addNotes("Walk through: inputs, validation, storage, features, the enough-history decision, split, two models, evaluation, output.");

// 6 Implementation
s = base("Implementation highlights", "Implementation");
s.addText(bullets([
  "Flask REST API + React/Recharts interface (11 pages)",
  "pandas calendar series: missing days stay gaps",
  "lag1/roll7 use only earlier days (shift(1))",
  "Recursive 7-day forecast, reliability rating",
  "Knapsack backup planner: inverter + battery limits",
  "Validation, 400/404/409 errors, 22 automated tests",
]), { x: 0.5, y: 1.1, w: 4.6, h: 3.9, fontFace: FONT, fontSize: 13, color: INK, valign: "top", margin: 0, isTextBox: true });
s.addShape(pres.ShapeType.roundRect, { x: 5.3, y: 1.1, w: 4.2, h: 3.2, fill: { color: "0F1B2B" }, line: { color: "0F1B2B", width: 0 }, rectRadius: 0.08 });
s.addText("previous = table[\"kwh\"].shift(1)\ntable[\"lag1\"]  = previous\ntable[\"roll7\"] = previous.rolling(\n    7, min_periods=3).mean()\n\nn_test = max(5, round(n * 0.2))\ntrain = usable.iloc[:n - n_test]\ntest  = usable.iloc[n - n_test:]\nmodel = LinearRegression().fit(\n    train[FEATURES], train[\"kwh\"])", { x: 5.45, y: 1.2, w: 3.9, h: 3.0, fontFace: "Consolas", fontSize: 10.5, color: "CFE3EE", valign: "top", margin: 0, isTextBox: true });
s.addText("prediction.py: leakage-safe features and chronological split", { x: 5.3, y: 4.4, w: 4.2, h: 0.4, fontFace: FONT, fontSize: 10, italic: true, color: MUTED, margin: 0, isTextBox: true });

// screenshot slides
function shot(title, file, caption, notes) {
  const sl = base(title, "Live demonstration");
  sl.addImage({ path: path.join(SHOTS, file), x: 0.5, y: 1.0, w: 7.2, h: 4.5 * 0.9 });
  sl.addText(caption, { x: 7.9, y: 1.1, w: 1.7, h: 3.8, fontFace: FONT, fontSize: 11.5, color: MUTED, valign: "top", margin: 0, isTextBox: true });
  if (notes) sl.addNotes(notes);
}
shot("Dashboard", "dashboard.png", "Budget tracker, 7-day AI forecast, carbon estimate, unusual-day alert, top appliances.", "Demo: add a reading, show the budget meter move.");
shot("Forecast: Linear Regression", "prediction.png", "MAE, RMSE and the naive baseline on unseen days; 7-day forecast and reliability notes.", "Point out the baseline comparison and the honest reliability notes.");
shot("Usage patterns: Decision Tree", "anomaly.png", "Low/Normal/High days, flagged dates, confusion matrix and a check-a-reading box.", "Enter 60 kWh in the check box to show a High result.");

// Model lab chart
s = base("Evaluation: five permitted algorithms, one fair test", "Results & evaluation");
const rows = M.lab.forecasting.rows;
s.addChart(pres.charts.BAR, [{ name: "MAE (kWh)", labels: rows.map(r => r.model.replace(" (same as yesterday)", "")), values: rows.map(r => +r.mae.toFixed(2)) },
  { name: "RMSE (kWh)", labels: rows.map(r => r.model.replace(" (same as yesterday)", "")), values: rows.map(r => +r.rmse.toFixed(2)) }],
  { x: 0.5, y: 1.0, w: 5.6, h: 4.0, barDir: "col", chartColors: [TEAL, PURPLE], showLegend: true, legendPos: "b", showValue: true, dataLabelFontSize: 9, dataLabelFormatCode: "0.00",
    catAxisLabelFontSize: 9, valAxisLabelFontSize: 9, valGridLine: { color: "E6EBF2", size: 0.5 }, catGridLine: { style: "none" }, showTitle: true, title: "Next-day demand error on unseen days", titleFontSize: 12 });
card(s, 6.3, 1.0, 3.2, 1.45, "Forecasting", `Linear Regression wins on MAE (${f2(rows[1].mae)} kWh) and beats the baseline (${f2(rows[0].mae)}).`);
card(s, 6.3, 2.6, 3.2, 1.45, "Classification", `Decision Tree ${f2(M.lab.classification.rows[0].accuracy * 100, 1)}% vs Logistic ${f2(M.lab.classification.rows[1].accuracy * 100, 1)}% and KNN ${f2(M.lab.classification.rows[2].accuracy * 100, 1)}%.`, PURPLE);
card(s, 6.3, 4.2, 3.2, 0.9, "Test split", `${M.lab.forecasting.n_train} train / ${M.lab.forecasting.n_test} test days`, AMBER);

// Limits
s = base("Honest limitations and wider impacts", "Evaluation · CCA4");
card(s, 0.5, 1.05, 4.4, 1.9, "Limitations we report", "Data are simulated (no public household meter set), so accuracy shows the pipeline works, not real-home accuracy. Tree labels come from thresholds, so it mostly relearns them. 7-day forecasts compound error.", "D84B58");
card(s, 5.1, 1.05, 4.4, 1.9, "Safeguards (CCA4)", "Data stay in local files with one-click export and typed-confirmation erase. Backup plans carry an explicit safety warning. Keyboard focus, skip link, labelled controls. CO₂ estimate shown.", TEAL);
card(s, 0.5, 3.15, 9, 1.8, "Future work", "Validate on real meters from several households, add slab-tariff billing, use temperature as a feature, add data tables for screen readers, deploy a hosted version.", PURPLE);

// Conclusion
s = base("Conclusion", "Conclusion · repository");
s.addText(bullets([
  "A working, tested application built only from permitted algorithms",
  "Evidence-based model choice with a fair comparison and an honest baseline",
  "Privacy, safety and accessibility designed in, with residual risks stated",
  `Repository: ${team.github}`,
  team.live_url ? `Live: ${team.live_url}` : "Runs locally: python api.py → http://127.0.0.1:5000",
]), { x: 0.5, y: 1.2, w: 9, h: 3.2, fontFace: FONT, fontSize: 16, color: INK, valign: "top", margin: 0, isTextBox: true });
s.addText("Thank you. Questions?", { x: 0.5, y: 4.4, w: 9, h: 0.5, fontFace: FONT, fontSize: 22, bold: true, color: TEAL, margin: 0, isTextBox: true });

pres.writeFile({ fileName: path.join(ROOT, "docs", "SmartPower_Presentation.pptx") }).then(() => console.log("pptx written"));
