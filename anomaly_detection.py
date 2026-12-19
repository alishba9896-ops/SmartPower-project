"""
anomaly_detection.py
--------------------
Unusual consumption detection with a Decision Tree Classifier (scikit-learn).

How labels are created (explained to the user at run time):
    Using ONLY the older 70% of the history (the training period):
        mean, std = average and standard deviation of daily kWh
        Low    : kWh < mean - 1 x std
        Normal : between the two thresholds
        High   : kWh > mean + 1 x std
    The same thresholds are then applied to the newer 30% (test period), so no
    information from the test period leaks into the labels or the model.

Features: daily kWh, previous-day kWh, average of the previous 7 days.
Note: because the label comes from kWh thresholds, the tree mostly learns those
thresholds; the extra features give it context about recent usage.
"""
import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, confusion_matrix, precision_recall_fscore_support
from sklearn.tree import DecisionTreeClassifier

import data_manager as dm
import ui
from ui import say as print
from prediction import to_calendar_series

CLASSES = ["Low", "Normal", "High"]
FEATURES = ["kwh", "prev_day_kwh", "rolling_avg_7"]
MIN_ROWS = 21
TRAIN_FRACTION = 0.7


def build_feature_table(readings):
    series = to_calendar_series(readings)
    previous = series.shift(1)
    table = pd.DataFrame({
        "kwh": series,
        "prev_day_kwh": previous,
        "rolling_avg_7": previous.rolling(7, min_periods=3).mean(),  # past days only
    })
    return table.dropna()


def compute_thresholds(train_kwh):
    mean, std = float(train_kwh.mean()), float(train_kwh.std(ddof=0))
    return {"mean": mean, "std": std, "low": mean - std, "high": mean + std}


def label_consumption(kwh, thresholds):
    if kwh > thresholds["high"]:
        return "High"
    if kwh < thresholds["low"]:
        return "Low"
    return "Normal"


def classification_report_text(y_true, y_pred):
    precision, recall, _, support = precision_recall_fscore_support(
        y_true, y_pred, labels=CLASSES, zero_division=0)
    table = pd.DataFrame({"Class": CLASSES, "Precision": precision, "Recall": recall,
                          "Test days": support.astype(int)})
    dm.print_table(table)


def run_anomaly_detection():
    dm.print_header("UNUSUAL CONSUMPTION DETECTION (Decision Tree)")
    readings = dm.load_readings()
    if readings.empty:
        if not dm.offer_sample_data():
            return
        readings = dm.load_readings()
    dm.synthetic_warning(readings)

    features = build_feature_table(readings)
    if len(features) < MIN_ROWS:
        print(f"\n  Not enough history: {len(features)} usable days (need at least {MIN_ROWS}).")
        print("  Add more consecutive daily readings (menu option 3) and try again.")
        return

    split = int(len(features) * TRAIN_FRACTION)
    train, test = features.iloc[:split].copy(), features.iloc[split:].copy()
    thresholds = compute_thresholds(train["kwh"])
    train["label"] = train["kwh"].map(lambda v: label_consumption(v, thresholds))
    test["label"] = test["kwh"].map(lambda v: label_consumption(v, thresholds))

    ui.subtitle("How the categories are defined (from the older training period only)")
    print(f"    Average daily use : {thresholds['mean']:.2f} kWh   Standard deviation: {thresholds['std']:.2f} kWh")
    print(f"    Low    : below {thresholds['low']:.2f} kWh")
    print(f"    Normal : {thresholds['low']:.2f} to {thresholds['high']:.2f} kWh")
    print(f"    High   : above {thresholds['high']:.2f} kWh")
    print(f"  Training days: {len(train)} | Test days (newer, unseen): {len(test)}")

    counts = train["label"].value_counts()
    if train["label"].nunique() < 2:
        print(f"\n  The training period only contains one class ({train['label'].iloc[0]}), so a decision tree "
              "cannot learn to separate categories.")
        print("  Consumption has been very stable, or there is too little variety. Record more data and retry.")
        return
    print("  Training label counts: " + ", ".join(f"{c}={int(counts.get(c, 0))}" for c in CLASSES))

    with ui.spinner("Training Decision Tree classifier", 1.1):
        tree = DecisionTreeClassifier(max_depth=3, min_samples_leaf=2, class_weight="balanced", random_state=42)
        tree.fit(train[FEATURES], train["label"])

    # ---- evaluation on unseen (newer) days only ----
    predicted = tree.predict(test[FEATURES])
    accuracy = accuracy_score(test["label"], predicted)
    ui.subtitle(f"Performance on the {len(test)} unseen test days")
    print(f"    Accuracy: {accuracy * 100:.1f}%")
    classification_report_text(test["label"], predicted)
    matrix = confusion_matrix(test["label"], predicted, labels=CLASSES)
    ui.subtitle("Confusion matrix (rows = actual, columns = predicted)")
    dm.print_table(pd.DataFrame(matrix, index=CLASSES, columns=[f"Pred {c}" for c in CLASSES])
                   .reset_index().rename(columns={"index": "Actual"}))
    absent = [c for c in CLASSES if (test["label"] == c).sum() == 0]
    if absent:
        print(f"  Note: the test period contains no {', '.join(absent)} days, so metrics for them are 0 / not meaningful.")
    if len(test) < 15:
        print("  Note: the test set is small, so these scores are only indicative.")
    importance = pd.Series(tree.feature_importances_, index=FEATURES).sort_values(ascending=False)
    print("  Feature importance: " + ", ".join(f"{k}={v:.2f}" for k, v in importance.items()))

    # ---- recent days: predicted category, confidence, attention list ----
    recent = features.tail(14).copy()
    probabilities = tree.predict_proba(recent[FEATURES])
    recent["Category"] = tree.predict(recent[FEATURES])
    recent["Confidence %"] = probabilities.max(axis=1) * 100
    # Cross-check: the plain threshold rule, so a clear spike is never missed if the tree
    # happened to learn a different (but equally accurate) split on the training data.
    recent["Threshold label"] = recent["kwh"].map(lambda v: label_consumption(v, thresholds))
    recent["Period"] = np.where(recent.index.isin(test.index), "test (unseen)", "training")
    view = recent.reset_index().rename(columns={"index": "date"})
    view["Date"] = view["date"].dt.strftime("%Y-%m-%d")
    view["kWh"] = view["kwh"].astype(float)
    ui.subtitle("Latest 14 days classified")
    dm.print_table(view[["Date", "kWh", "Category", "Confidence %", "Threshold label", "Period"]])

    attention = view[(view["Category"] == "High") | (view["Threshold label"] == "High")]
    ui.subtitle("Dates requiring attention (High by the tree or above the High threshold)")
    if attention.empty:
        print("    None in the latest 14 days.")
    else:
        for _, row in attention.iterrows():
            excess = row["kWh"] - thresholds["mean"]
            who = ("tree + threshold" if row["Category"] == "High" and row["Threshold label"] == "High"
                   else "tree" if row["Category"] == "High" else "threshold rule")
            print(f"    {ui.paint('!', 'bred', 'bold')} {row['Date']}: {row['kWh']:.2f} kWh ({excess:+.2f} kWh vs the usual average) "
                  f"- flagged by {who}, tree confidence {row['Confidence %']:.0f}% ({row['Category']})")
        print("    Check for appliances left on, heavy cooling/heating, or guests / unusual events.")
    print("  (Days marked 'training' were seen by the model while learning, so judge the model by the test scores above.)")

    # ---- optional manual check of a new reading ----
    if dm.confirm("\n  Check a new reading against your history?"):
        value = dm.read_number("  Today's electricity use in kWh: ", low=0, high=dm.MAX_DAILY_KWH, low_inclusive=True)
        last = readings.sort_values("date")["kwh"]
        row = pd.DataFrame([{"kwh": value, "prev_day_kwh": float(last.iloc[-1]),
                             "rolling_avg_7": float(last.tail(7).mean())}])[FEATURES]
        category = tree.predict(row)[0]
        confidence = tree.predict_proba(row).max() * 100
        print(f"  Result: {category} consumption (confidence {confidence:.0f}%).")
