"""
models.py
---------
Model comparison for SmartPower ("Model lab").

Only algorithms from the course's permitted list are used:
    Linear Regression, Logistic Regression, K-Nearest Neighbors, Decision Tree
    and an Artificial Neural Network (scikit-learn MLP).

Fairness rules applied to every candidate:
    * one chronological train/test split (oldest data trains, newest data tests, no shuffling);
    * scalers are fitted on the training part only (no leakage into the test part);
    * fixed random seeds so results are reproducible.
"""
import warnings

import numpy as np
from sklearn.exceptions import ConvergenceWarning
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.metrics import accuracy_score, f1_score, mean_absolute_error, mean_squared_error
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.neural_network import MLPRegressor
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor, export_text

import anomaly_detection as ad
import prediction


def forecast_candidates():
    """Regression models compared for next-day demand."""
    return {
        "Linear Regression": LinearRegression(),
        "KNN Regressor (k=5)": make_pipeline(StandardScaler(), KNeighborsRegressor(n_neighbors=5)),
        "Decision Tree Regressor": DecisionTreeRegressor(max_depth=4, min_samples_leaf=3, random_state=42),
        "ANN (MLP 16-8)": make_pipeline(StandardScaler(), MLPRegressor(
            hidden_layer_sizes=(16, 8), max_iter=3000, random_state=42)),
    }


def compare_forecasters(usable):
    """Train every candidate on the older days and score it on the newest days."""
    n_rows = len(usable)
    n_test = max(5, int(round(n_rows * 0.2)))
    train, test = usable.iloc[:n_rows - n_test], usable.iloc[n_rows - n_test:]
    rows = [{
        "model": "Naive (same as yesterday)",
        "mae": float(mean_absolute_error(test["kwh"], test["lag1"])),
        "rmse": float(np.sqrt(mean_squared_error(test["kwh"], test["lag1"]))),
        "baseline": True,
    }]
    for name, model in forecast_candidates().items():
        with warnings.catch_warnings():
            warnings.simplefilter("ignore", ConvergenceWarning)  # small ANN on a small dataset
            model.fit(train[prediction.FEATURES], train["kwh"])
        predicted = model.predict(test[prediction.FEATURES])
        rows.append({"model": name, "mae": float(mean_absolute_error(test["kwh"], predicted)),
                     "rmse": float(np.sqrt(mean_squared_error(test["kwh"], predicted))), "baseline": False})
    best = min((r for r in rows if not r["baseline"]), key=lambda r: r["mae"])
    for r in rows:
        r["best"] = r is best
    return {"rows": rows, "n_train": len(train), "n_test": len(test), "best": best["model"]}


def classifier_candidates():
    return {
        "Decision Tree": DecisionTreeClassifier(max_depth=3, min_samples_leaf=2, class_weight="balanced",
                                                random_state=42),
        "Logistic Regression": make_pipeline(StandardScaler(), LogisticRegression(
            max_iter=2000, class_weight="balanced")),
        "KNN Classifier (k=5)": make_pipeline(StandardScaler(), KNeighborsClassifier(n_neighbors=5)),
    }


def compare_classifiers(train, test):
    """`train` / `test` already carry the 'label' column and ad.FEATURES."""
    rows = []
    for name, model in classifier_candidates().items():
        model.fit(train[ad.FEATURES], train["label"])
        predicted = model.predict(test[ad.FEATURES])
        rows.append({"model": name,
                     "accuracy": float(accuracy_score(test["label"], predicted)),
                     "macro_f1": float(f1_score(test["label"], predicted, labels=ad.CLASSES,
                                                average="macro", zero_division=0))})
    best = max(rows, key=lambda r: (r["macro_f1"], r["accuracy"]))
    for r in rows:
        r["best"] = r is best
    return {"rows": rows, "best": best["model"]}


def tree_rules(tree):
    """Human-readable if/then rules learned by the decision tree."""
    return export_text(tree, feature_names=ad.FEATURES, decimals=2)
