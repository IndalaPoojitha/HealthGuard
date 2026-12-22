"""
HealthGuard AI — Companion Python Scikit-Learn Training Script (Reference)
Trains and evaluates L2-regularized Logistic Regression on the public
Pima Indians Diabetes Dataset (../data/pima-indians-diabetes.csv).

Note: The live deployed web application runs the mathematically identical
pipeline natively inside server.ts (port 3000) so it requires zero extra
Python runtime ports. This script is provided for local Python/FastAPI runs.
"""
from pathlib import Path
import json
import numpy as np
import pandas as pd
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

COLUMNS = [
    "Pregnancies",
    "Glucose",
    "BloodPressure",
    "SkinThickness",
    "Insulin",
    "BMI",
    "DiabetesPedigreeFunction",
    "Age",
    "Outcome",
]

ZERO_AS_MISSING = ["Glucose", "BloodPressure", "SkinThickness", "Insulin", "BMI"]
DEPLOYED_FEATURES = ["Glucose", "BloodPressure", "BMI", "Age"]
OPERATING_THRESHOLD = 0.35  # Experimental recall-focused threshold


def load_dataset(csv_path: Path) -> pd.DataFrame:
    df = pd.read_csv(csv_path, header=None, names=COLUMNS)
    df[ZERO_AS_MISSING] = df[ZERO_AS_MISSING].replace(0, np.nan)
    return df


def evaluate_model(df: pd.DataFrame, feature_cols: list[str]) -> dict:
    X = df[feature_cols]
    y = df["Outcome"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, stratify=y, random_state=42
    )

    pipeline = Pipeline(
        [
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
            (
                "classifier",
                LogisticRegression(
                    class_weight="balanced", C=1.0, max_iter=1000, random_state=42
                ),
            ),
        ]
    )
    pipeline.fit(X_train, y_train)

    probs = pipeline.predict_proba(X_test)[:, 1]
    preds = (probs >= OPERATING_THRESHOLD).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_test, preds).ravel()

    return {
        "features": feature_cols,
        "operating_threshold": OPERATING_THRESHOLD,
        "accuracy": round(float(accuracy_score(y_test, preds)), 4),
        "precision": round(float(precision_score(y_test, preds, zero_division=0)), 4),
        "recall": round(float(recall_score(y_test, preds, zero_division=0)), 4),
        "f1": round(float(f1_score(y_test, preds, zero_division=0)), 4),
        "roc_auc": round(float(roc_auc_score(y_test, probs)), 4),
        "confusion_matrix": {"tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
    }


if __name__ == "__main__":
    data_path = Path(__file__).resolve().parent.parent / "data" / "pima-indians-diabetes.csv"
    dataframe = load_dataset(data_path)
    report = {
        "dataset_rows": len(dataframe),
        "deployed_4_feature_model": evaluate_model(dataframe, DEPLOYED_FEATURES),
        "benchmark_8_feature_model": evaluate_model(dataframe, COLUMNS[:-1]),
    }
    print(json.dumps(report, indent=2))
