"""
HealthGuard AI — Companion FastAPI Backend (Reference)
Mirrors the live /api/predict and /api/model-metrics endpoints implemented in server.ts.
Run locally with: uvicorn fastapi_app:app --reload --port 8000
"""
from pathlib import Path
from typing import List, Optional
import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, model_validator
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from train_model import COLUMNS, DEPLOYED_FEATURES, OPERATING_THRESHOLD, evaluate_model, load_dataset

app = FastAPI(title="HealthGuard AI Reference API", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "pima-indians-diabetes.csv"
DF = load_dataset(DATA_PATH)
X_train, _, y_train, _ = train_test_split(
    DF[DEPLOYED_FEATURES], DF["Outcome"], test_size=0.2, stratify=DF["Outcome"], random_state=42
)
MODEL = Pipeline(
    [
        ("imputer", SimpleImputer(strategy="median")),
        ("scaler", StandardScaler()),
        ("classifier", LogisticRegression(class_weight="balanced", max_iter=1000, random_state=42)),
    ]
)
MODEL.fit(X_train, y_train)

EMERGENCY_SYMPTOMS = {
    "chest_pain",
    "shortness_of_breath",
    "confusion_dizziness",
    "sudden_weakness",
    "severe_vomiting",
}


class HealthInput(BaseModel):
    age: int = Field(..., ge=18, le=120)
    systolicBP: float = Field(..., ge=70, le=260)
    diastolicBP: float = Field(..., ge=40, le=160)
    glucose: float = Field(..., ge=40, le=600)
    bmi: float = Field(..., ge=10, le=70)
    symptoms: List[str] = Field(default_factory=list, max_length=12)
    additionalNote: Optional[str] = Field(default="", max_length=300)

    @model_validator(mode="after")
    def check_blood_pressure(self):
        if self.systolicBP <= self.diastolicBP:
            raise ValueError("Systolic BP must be higher than diastolic BP.")
        if self.systolicBP - self.diastolicBP < 10:
            raise ValueError("Difference between systolic and diastolic BP must be at least 10 mmHg.")
        return self


@app.get("/api/model-metrics")
def get_metrics():
    return {
        "dataset": "Pima Indians Diabetes Dataset",
        "rows": len(DF),
        "deployedModel": evaluate_model(DF, DEPLOYED_FEATURES),
        "benchmarkModel": evaluate_model(DF, COLUMNS[:-1]),
    }


@app.post("/api/predict")
def predict(payload: HealthInput):
    try:
        sample = pd.DataFrame(
            [[payload.glucose, payload.diastolicBP, payload.bmi, payload.age]],
            columns=DEPLOYED_FEATURES,
        )
        prob = float(MODEL.predict_proba(sample)[0, 1])
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Prediction error: {exc}") from exc

    emergency_alert = (
        any(s in EMERGENCY_SYMPTOMS for s in payload.symptoms)
        or payload.systolicBP >= 180
        or payload.diastolicBP >= 120
        or payload.glucose >= 300
        or payload.glucose < 54
    )

    if emergency_alert or prob >= 0.60:
        risk_level = "HIGH"
    elif prob >= OPERATING_THRESHOLD or payload.systolicBP >= 140 or payload.diastolicBP >= 90:
        risk_level = "MEDIUM"
    else:
        risk_level = "LOW"

    return {
        "riskLevel": risk_level,
        "mlProbability": round(prob, 4),
        "operatingThreshold": OPERATING_THRESHOLD,
        "emergencyAlert": emergency_alert,
        "disclaimer": (
            "HealthGuard AI provides educational risk estimates only and is not a replacement "
            "for a qualified doctor."
        ),
    }
