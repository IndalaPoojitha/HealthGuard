import fs from 'fs';
import path from 'path';
import {
  EMERGENCY_SYMPTOM_IDS,
  SYMPTOM_OPTIONS,
  type HealthAssessmentInput,
  type SymptomId,
} from '../src/shared/validation.ts';
import type {
  ConfusionMatrixData,
  FeatureContribution,
  FeatureStat,
  ModelEvaluationReport,
  ModelMetricsResponse,
  PredictionResult,
  RiskLevel,
  ThresholdCurvePoint,
} from '../src/types.ts';

interface PimaRow {
  pregnancies: number;
  glucose: number;
  bloodPressure: number;
  skinThickness: number;
  insulin: number;
  bmi: number;
  diabetesPedigree: number;
  age: number;
  outcome: 0 | 1;
}

type FeatureKey =
  | 'pregnancies'
  | 'glucose'
  | 'bloodPressure'
  | 'skinThickness'
  | 'insulin'
  | 'bmi'
  | 'diabetesPedigree'
  | 'age';

const FEATURE_META: Record<
  FeatureKey,
  { label: string; unit: string; zeroMeansMissing: boolean }
> = {
  pregnancies: { label: 'Pregnancies', unit: 'count', zeroMeansMissing: false },
  glucose: { label: 'Blood Glucose', unit: 'mg/dL', zeroMeansMissing: true },
  bloodPressure: { label: 'Diastolic Blood Pressure', unit: 'mmHg', zeroMeansMissing: true },
  skinThickness: { label: 'Skin Thickness', unit: 'mm', zeroMeansMissing: true },
  insulin: { label: 'Serum Insulin', unit: 'µU/mL', zeroMeansMissing: true },
  bmi: { label: 'BMI', unit: 'kg/m²', zeroMeansMissing: true },
  diabetesPedigree: { label: 'Diabetes Pedigree Function', unit: 'score', zeroMeansMissing: false },
  age: { label: 'Age', unit: 'years', zeroMeansMissing: false },
};

const DEPLOYED_FEATURES: FeatureKey[] = ['glucose', 'bloodPressure', 'bmi', 'age'];
const FULL_FEATURES: FeatureKey[] = [
  'pregnancies',
  'glucose',
  'bloodPressure',
  'skinThickness',
  'insulin',
  'bmi',
  'diabetesPedigree',
  'age',
];

// Experimental screening cutoffs (clearly disclosed as NOT clinically validated diagnostic thresholds)
export const EXPERIMENTAL_THRESHOLDS = {
  lowMaxExclusive: 0.35,
  mediumMaxExclusive: 0.60,
  highMinInclusive: 0.60,
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function deterministicShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  const rand = mulberry32(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function sigmoid(z: number): number {
  if (z >= 35) return 1 - 1e-15;
  if (z <= -35) return 1e-15;
  return 1 / (1 + Math.exp(-z));
}

function round4(val: number): number {
  return Math.round(val * 10000) / 10000;
}

function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

function loadPimaDataset(): PimaRow[] {
  const csvPath = path.resolve(process.cwd(), 'data', 'pima-indians-diabetes.csv');
  if (!fs.existsSync(csvPath)) {
    throw new Error(`Dataset file missing at ${csvPath}. Cannot train ML model.`);
  }
  const raw = fs.readFileSync(csvPath, 'utf-8');
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const rows: PimaRow[] = [];
  for (const line of lines) {
    const parts = line.split(',').map((p) => Number(p.trim()));
    if (parts.length !== 9 || parts.some((n) => !Number.isFinite(n))) {
      continue;
    }
    const outcome = parts[8] === 1 ? 1 : 0;
    rows.push({
      pregnancies: parts[0],
      glucose: parts[1],
      bloodPressure: parts[2],
      skinThickness: parts[3],
      insulin: parts[4],
      bmi: parts[5],
      diabetesPedigree: parts[6],
      age: parts[7],
      outcome,
    });
  }

  if (rows.length < 500) {
    throw new Error(`Unexpected dataset size (${rows.length} rows). Expected 768 Pima records.`);
  }
  return rows;
}

function stratifiedSplit(rows: PimaRow[], testFraction: number, seed: number): {
  train: PimaRow[];
  test: PimaRow[];
} {
  const positives = deterministicShuffle(
    rows.filter((r) => r.outcome === 1),
    seed
  );
  const negatives = deterministicShuffle(
    rows.filter((r) => r.outcome === 0),
    seed + 101
  );

  const posTestCount = Math.round(positives.length * testFraction);
  const negTestCount = Math.round(negatives.length * testFraction);

  const test = [...positives.slice(0, posTestCount), ...negatives.slice(0, negTestCount)];
  const train = [...positives.slice(posTestCount), ...negatives.slice(negTestCount)];

  return {
    train: deterministicShuffle(train, seed + 7),
    test: deterministicShuffle(test, seed + 13),
  };
}

interface TrainedLogisticModel {
  featureKeys: FeatureKey[];
  medians: Record<FeatureKey, number>;
  means: Record<FeatureKey, number>;
  stds: Record<FeatureKey, number>;
  weights: number[];
  bias: number;
  operatingThreshold: number;
  report: ModelEvaluationReport;
  predictProbabilityFromMap: (values: Partial<Record<FeatureKey, number>>) => number;
}

function evaluateAtThreshold(
  yTrue: number[],
  probs: number[],
  threshold: number
): { cm: ConfusionMatrixData; metrics: ThresholdCurvePoint } {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;

  for (let i = 0; i < yTrue.length; i++) {
    const pred = probs[i] >= threshold ? 1 : 0;
    const actual = yTrue[i];
    if (actual === 1 && pred === 1) tp++;
    else if (actual === 0 && pred === 1) fp++;
    else if (actual === 0 && pred === 0) tn++;
    else fn++;
  }

  const total = yTrue.length || 1;
  const accuracy = (tp + tn) / total;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const specificity = tn + fp > 0 ? tn / (tn + fp) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

  return {
    cm: { tp, fp, tn, fn },
    metrics: {
      threshold: round2(threshold),
      accuracy: round4(accuracy),
      precision: round4(precision),
      recall: round4(recall),
      f1: round4(f1),
      specificity: round4(specificity),
      falseNegatives: fn,
    },
  };
}

function computeRocAuc(yTrue: number[], probs: number[]): number {
  const pairs = yTrue.map((y, idx) => ({ y, p: probs[idx] }));
  pairs.sort((a, b) => b.p - a.p);

  const totalPos = yTrue.filter((y) => y === 1).length;
  const totalNeg = yTrue.length - totalPos;
  if (totalPos === 0 || totalNeg === 0) return 0.5;

  let tp = 0;
  let fp = 0;
  let prevTpr = 0;
  let prevFpr = 0;
  let auc = 0;

  for (let i = 0; i < pairs.length; i++) {
    if (pairs[i].y === 1) tp++;
    else fp++;

    const isLast = i === pairs.length - 1;
    if (isLast || pairs[i].p !== pairs[i + 1].p) {
      const tpr = tp / totalPos;
      const fpr = fp / totalNeg;
      auc += (fpr - prevFpr) * (tpr + prevTpr) * 0.5;
      prevTpr = tpr;
      prevFpr = fpr;
    }
  }
  return round4(auc);
}

function trainLogisticModel(options: {
  id: 'deployed_4f' | 'benchmark_8f';
  name: string;
  description: string;
  featureKeys: FeatureKey[];
  allRows: PimaRow[];
  trainRows: PimaRow[];
  testRows: PimaRow[];
  operatingThreshold: number;
  thresholdRationale: string;
}): TrainedLogisticModel {
  const { featureKeys, allRows, trainRows, testRows, operatingThreshold } = options;

  // 1. Count biologically impossible zeros across entire dataset for transparency
  const totalZeroCounts = {} as Record<FeatureKey, number>;
  for (const key of featureKeys) {
    totalZeroCounts[key] = FEATURE_META[key].zeroMeansMissing
      ? allRows.filter((r) => r[key] === 0).length
      : 0;
  }

  // 2. Fit median imputation strictly on training split (no data leakage)
  const medians = {} as Record<FeatureKey, number>;
  for (const key of featureKeys) {
    const validTrainValues = trainRows
      .map((r) => r[key])
      .filter((v) => (FEATURE_META[key].zeroMeansMissing ? v > 0 : true));
    medians[key] = median(validTrainValues);
  }

  const imputeRow = (row: PimaRow): number[] =>
    featureKeys.map((key) => {
      const rawVal = row[key];
      if (FEATURE_META[key].zeroMeansMissing && rawVal === 0) {
        return medians[key];
      }
      return rawVal;
    });

  const XTrainRaw = trainRows.map(imputeRow);
  const yTrain = trainRows.map((r) => r.outcome);
  const XTestRaw = testRows.map(imputeRow);
  const yTest = testRows.map((r) => r.outcome);

  // 3. Fit standard scaler (mean & std) strictly on training split
  const means = {} as Record<FeatureKey, number>;
  const stds = {} as Record<FeatureKey, number>;
  const mins = {} as Record<FeatureKey, number>;
  const maxs = {} as Record<FeatureKey, number>;

  featureKeys.forEach((key, colIdx) => {
    const col = XTrainRaw.map((row) => row[colIdx]);
    const meanVal = col.reduce((a, b) => a + b, 0) / col.length;
    const variance =
      col.reduce((acc, v) => acc + (v - meanVal) * (v - meanVal), 0) / col.length;
    const stdVal = Math.sqrt(variance) || 1;
    means[key] = meanVal;
    stds[key] = stdVal;

    const allImputedCol = allRows.map((r) => {
      const v = r[key];
      return FEATURE_META[key].zeroMeansMissing && v === 0 ? medians[key] : v;
    });
    mins[key] = Math.min(...allImputedCol);
    maxs[key] = Math.max(...allImputedCol);
  });

  const standardize = (vec: number[]): number[] =>
    vec.map((v, idx) => {
      const key = featureKeys[idx];
      return (v - means[key]) / stds[key];
    });

  const XTrain = XTrainRaw.map(standardize);
  const XTest = XTestRaw.map(standardize);

  // 4. L2-regularized Logistic Regression with balanced class weighting via batch gradient descent
  const n = XTrain.length;
  const d = featureKeys.length;
  const posCount = yTrain.filter((y) => y === 1).length;
  const negCount = n - posCount;
  const posWeight = n / (2 * posCount);
  const negWeight = n / (2 * negCount);

  const weights = new Array<number>(d).fill(0);
  let bias = 0;
  const learningRate = 0.08;
  const l2Lambda = 0.05;
  const epochs = 1800;

  for (let epoch = 0; epoch < epochs; epoch++) {
    const gradW = new Array<number>(d).fill(0);
    let gradB = 0;

    for (let i = 0; i < n; i++) {
      let z = bias;
      const xi = XTrain[i];
      for (let j = 0; j < d; j++) {
        z += weights[j] * xi[j];
      }
      const p = sigmoid(z);
      const sampleWeight = yTrain[i] === 1 ? posWeight : negWeight;
      const err = (p - yTrain[i]) * sampleWeight;
      gradB += err;
      for (let j = 0; j < d; j++) {
        gradW[j] += err * xi[j];
      }
    }

    bias -= (learningRate * gradB) / n;
    for (let j = 0; j < d; j++) {
      weights[j] -= (learningRate * (gradW[j] + l2Lambda * weights[j])) / n;
    }
  }

  // 5. Evaluate strictly on held-out test split
  const testProbs = XTest.map((xi) => {
    let z = bias;
    for (let j = 0; j < d; j++) z += weights[j] * xi[j];
    return sigmoid(z);
  });

  const operatingEval = evaluateAtThreshold(yTest, testProbs, operatingThreshold);
  const defaultEval = evaluateAtThreshold(yTest, testProbs, 0.5);
  const rocAuc = computeRocAuc(yTest, testProbs);

  // Threshold sweep curve for Recall/Precision trade-off chart
  const thresholdCurve: ThresholdCurvePoint[] = [];
  for (let t = 0.25; t <= 0.751; t += 0.05) {
    thresholdCurve.push(evaluateAtThreshold(yTest, testProbs, t).metrics);
  }

  const maxAbsW = Math.max(...weights.map((w) => Math.abs(w)), 1e-6);
  const featureStats: FeatureStat[] = featureKeys.map((key, idx) => ({
    key,
    label: FEATURE_META[key].label,
    unit: FEATURE_META[key].unit,
    missingZeroCount: totalZeroCounts[key],
    imputedMedian: round2(medians[key]),
    mean: round2(means[key]),
    std: round2(stds[key]),
    min: round2(mins[key]),
    max: round2(maxs[key]),
    coefficient: round4(weights[idx]),
    absImportance: round4(Math.abs(weights[idx]) / maxAbsW),
  }));

  const predictProbabilityFromMap = (values: Partial<Record<FeatureKey, number>>): number => {
    let z = bias;
    featureKeys.forEach((key, idx) => {
      const raw = values[key];
      const v = raw === undefined || !Number.isFinite(raw) ? medians[key] : raw;
      const standardized = (v - means[key]) / stds[key];
      z += weights[idx] * standardized;
    });
    return sigmoid(z);
  };

  const report: ModelEvaluationReport = {
    id: options.id,
    name: options.name,
    algorithm: 'L2-Regularized Logistic Regression (class-balanced)',
    description: options.description,
    featuresUsed: featureKeys.map((k) => FEATURE_META[k].label),
    operatingThreshold,
    thresholdRationale: options.thresholdRationale,
    trainSamples: trainRows.length,
    testSamples: testRows.length,
    positiveRateTrain: round4(posCount / trainRows.length),
    positiveRateTest: round4(yTest.filter((y) => y === 1).length / testRows.length),
    metrics: {
      accuracy: operatingEval.metrics.accuracy,
      precision: operatingEval.metrics.precision,
      recall: operatingEval.metrics.recall,
      f1: operatingEval.metrics.f1,
      specificity: operatingEval.metrics.specificity,
      rocAuc,
    },
    confusionMatrix: operatingEval.cm,
    defaultThresholdMetrics: {
      threshold: 0.5,
      accuracy: defaultEval.metrics.accuracy,
      precision: defaultEval.metrics.precision,
      recall: defaultEval.metrics.recall,
      f1: defaultEval.metrics.f1,
    },
    thresholdCurve,
    featureStats,
  };

  return {
    featureKeys,
    medians,
    means,
    stds,
    weights,
    bias,
    operatingThreshold,
    report,
    predictProbabilityFromMap,
  };
}

// Train both models once deterministically on server boot
const ALL_PIMA_ROWS = loadPimaDataset();
const { train: TRAIN_ROWS, test: TEST_ROWS } = stratifiedSplit(ALL_PIMA_ROWS, 0.2, 42);

const DEPLOYED_MODEL = trainLogisticModel({
  id: 'deployed_4f',
  name: 'Primary Screening Model (4 Input Features)',
  description:
    'Trained strictly on the 4 Pima Indians Diabetes attributes that match the HealthGuard AI intake form (Glucose, Diastolic Blood Pressure, BMI, and Age) so no uncollected fields are guessed or fabricated.',
  featureKeys: DEPLOYED_FEATURES,
  allRows: ALL_PIMA_ROWS,
  trainRows: TRAIN_ROWS,
  testRows: TEST_ROWS,
  operatingThreshold: EXPERIMENTAL_THRESHOLDS.lowMaxExclusive,
  thresholdRationale:
    'Lowered from 0.50 to 0.35 (experimental threshold) to prioritize Recall and minimize missed potentially high-risk cases on the held-out test set.',
});

const BENCHMARK_MODEL = trainLogisticModel({
  id: 'benchmark_8f',
  name: 'Full Benchmark Model (All 8 Pima Features)',
  description:
    'Reference comparison model trained on all 8 original Pima Indians Diabetes Dataset columns (including Pregnancies, Skin Thickness, Serum Insulin, and Diabetes Pedigree Function) for academic evaluation.',
  featureKeys: FULL_FEATURES,
  allRows: ALL_PIMA_ROWS,
  trainRows: TRAIN_ROWS,
  testRows: TEST_ROWS,
  operatingThreshold: 0.35,
  thresholdRationale:
    'Evaluated at the same 0.35 recall-oriented threshold on the identical 80/20 stratified test split for a fair side-by-side comparison.',
});

const NEGATIVE_TOTAL = ALL_PIMA_ROWS.filter((r) => r.outcome === 0).length;
const POSITIVE_TOTAL = ALL_PIMA_ROWS.length - NEGATIVE_TOTAL;

export function getModelMetrics(): ModelMetricsResponse {
  return {
    dataset: {
      name: 'Pima Indians Diabetes Dataset',
      source: 'Public UCI / NIDDK benchmark dataset (768 de-identified records)',
      totalRows: ALL_PIMA_ROWS.length,
      negativeCount: NEGATIVE_TOTAL,
      positiveCount: POSITIVE_TOTAL,
      positiveRate: round4(POSITIVE_TOTAL / ALL_PIMA_ROWS.length),
      missingHandling:
        'Biologically impossible zeros in Glucose, BloodPressure, SkinThickness, Insulin, and BMI are treated as missing and replaced with training-split medians before standardization.',
      splitStrategy: 'Stratified 80% training / 20% held-out test split (seed = 42, zero data leakage).',
      featuresDescription:
        'The primary live model uses Glucose, Diastolic BP, BMI, and Age. Systolic BP and reported symptoms are evaluated separately as transparent safety checks.',
    },
    deployedModel: DEPLOYED_MODEL.report,
    benchmarkModel: BENCHMARK_MODEL.report,
    experimentalThresholds: {
      lowMaxExclusive: EXPERIMENTAL_THRESHOLDS.lowMaxExclusive,
      mediumMaxExclusive: EXPERIMENTAL_THRESHOLDS.mediumMaxExclusive,
      highMinInclusive: EXPERIMENTAL_THRESHOLDS.highMinInclusive,
      note: 'These screening cutoffs are experimental hackathon parameters tuned to prioritize Recall. They are NOT clinically validated diagnostic thresholds.',
    },
  };
}

function describeContribution(
  key: FeatureKey,
  val: number,
  medianVal: number,
  direction: 'increases' | 'decreases' | 'neutral'
): string {
  const meta = FEATURE_META[key];
  const diff = val - medianVal;
  const formattedVal = Number.isInteger(val) ? String(val) : val.toFixed(1);
  const formattedMed = Number.isInteger(medianVal) ? String(medianVal) : medianVal.toFixed(1);

  if (direction === 'neutral') {
    return `${meta.label} (${formattedVal} ${meta.unit}) is close to the training median (${formattedMed} ${meta.unit}).`;
  }
  const rel = diff >= 0 ? 'above' : 'below';
  const effect = direction === 'increases' ? 'raised' : 'lowered';
  return `${meta.label} (${formattedVal} ${meta.unit}) is ${rel} the training median (${formattedMed} ${meta.unit}), which ${effect} the model estimate.`;
}

export function predictHealthRisk(input: HealthAssessmentInput): PredictionResult {
  const prob = DEPLOYED_MODEL.predictProbabilityFromMap({
    glucose: input.glucose,
    bloodPressure: input.diastolicBP,
    bmi: input.bmi,
    age: input.age,
  });

  // Experimental base ML risk tier
  let riskLevel: RiskLevel = 'LOW';
  if (prob >= EXPERIMENTAL_THRESHOLDS.highMinInclusive) {
    riskLevel = 'HIGH';
  } else if (prob >= EXPERIMENTAL_THRESHOLDS.lowMaxExclusive) {
    riskLevel = 'MEDIUM';
  }

  // Transparent safety escalation rules (clearly separated from ML probability!)
  const emergencyReasons: string[] = [];
  const escalationReasons: string[] = [];

  const emergencySymptoms = input.symptoms.filter((s) =>
    EMERGENCY_SYMPTOM_IDS.has(s as SymptomId)
  );
  if (emergencySymptoms.length > 0) {
    const labels = emergencySymptoms
      .map((id) => SYMPTOM_OPTIONS.find((opt) => opt.id === id)?.label ?? id)
      .join(', ');
    emergencyReasons.push(`Emergency warning symptom(s) reported: ${labels}.`);
  }

  if (input.systolicBP >= 180 || input.diastolicBP >= 120) {
    emergencyReasons.push(
      `Critically elevated blood pressure reading entered (${input.systolicBP}/${input.diastolicBP} mmHg).`
    );
  }
  if (input.glucose >= 300 || input.glucose < 54) {
    emergencyReasons.push(
      `Extreme blood glucose reading entered (${input.glucose} mg/dL).`
    );
  }

  const emergencyAlert = emergencyReasons.length > 0;
  let escalatedBySafetyRules = false;

  if (emergencyAlert && riskLevel !== 'HIGH') {
    riskLevel = 'HIGH';
    escalatedBySafetyRules = true;
    escalationReasons.push(
      'Escalated to HIGH RISK as a medical safety precaution due to urgent symptoms or extreme vital sign entries.'
    );
  } else if ((input.systolicBP >= 140 || input.diastolicBP >= 90) && riskLevel === 'LOW') {
    riskLevel = 'MEDIUM';
    escalatedBySafetyRules = true;
    escalationReasons.push(
      `Note: Systolic BP (${input.systolicBP} mmHg) is not modeled in the Pima dataset; elevated blood pressure reading (${input.systolicBP}/${input.diastolicBP} mmHg) warrants a Moderate screening precaution.`
    );
  }

  // Per-feature contributions from actual Logistic Regression weights and standardized inputs
  const inputValues: Partial<Record<FeatureKey, number>> = {
    glucose: input.glucose,
    bloodPressure: input.diastolicBP,
    bmi: input.bmi,
    age: input.age,
  };
  const contributingFactors: FeatureContribution[] = DEPLOYED_MODEL.featureKeys.map(
    (key, idx) => {
      const value = inputValues[key] ?? DEPLOYED_MODEL.medians[key];
      const meanVal = DEPLOYED_MODEL.means[key];
      const stdVal = DEPLOYED_MODEL.stds[key];
      const medianVal = DEPLOYED_MODEL.medians[key];
      const zScore = (value - meanVal) / stdVal;
      const coefficient = DEPLOYED_MODEL.weights[idx];
      const contribution = zScore * coefficient;

      const direction: FeatureContribution['direction'] =
        Math.abs(contribution) < 0.08
          ? 'neutral'
          : contribution > 0
            ? 'increases'
            : 'decreases';

      return {
        feature: key,
        label: FEATURE_META[key].label,
        value: round2(value),
        unit: FEATURE_META[key].unit,
        trainingMedian: round2(medianVal),
        trainingMean: round2(meanVal),
        zScore: round2(zScore),
        coefficient: round4(coefficient),
        contribution: round4(contribution),
        direction,
        explanation: describeContribution(key, value, medianVal, direction),
      };
    }
  );

  contributingFactors.sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));

  const mlPercentage = Math.round(prob * 100);
  const riskLabel =
    riskLevel === 'HIGH'
      ? 'HIGH RISK'
      : riskLevel === 'MEDIUM'
        ? 'MODERATE RISK (MEDIUM)'
        : 'LOW RISK';

  const summary =
    riskLevel === 'HIGH'
      ? emergencyAlert
        ? 'Your entered information includes urgent warning signals that require prompt medical evaluation.'
        : 'Your entered vitals fall in the higher estimated risk range compared with the reference dataset.'
      : riskLevel === 'MEDIUM'
        ? 'Your entered vitals show moderate estimated risk signals worth monitoring and discussing with a clinician.'
        : 'Your entered vitals are in the lower estimated risk range in this screening model. Routine preventive checkups remain important.';

  const explanationParts = [
    `The Logistic Regression model trained on the Pima Indians Diabetes Dataset produced an estimated probability of ${mlPercentage}% using your glucose, diastolic blood pressure, BMI, and age.`,
    `Using our experimental, recall-oriented screening cutoffs (< 35% Low, 35%–59% Moderate, ≥ 60% High), the base model estimate is ${
      prob >= 0.6 ? 'HIGH' : prob >= 0.35 ? 'MODERATE' : 'LOW'
    }.`,
  ];
  if (escalatedBySafetyRules) {
    explanationParts.push(escalationReasons.join(' '));
  }
  if (input.symptoms.length > 0 && !emergencyAlert) {
    const symptomNames = input.symptoms
      .map((id) => SYMPTOM_OPTIONS.find((s) => s.id === id)?.label ?? id)
      .join(', ');
    explanationParts.push(
      `Reported non-emergency symptoms (${symptomNames}) are not part of the Pima dataset calculation, so please mention them during a doctor visit.`
    );
  }

  const recommendations =
    riskLevel === 'HIGH'
      ? [
          'Schedule an appointment with a qualified healthcare professional promptly for proper lab testing (such as fasting glucose, HbA1c, and blood pressure review).',
          'Do not rely on this estimate to start, stop, or adjust any medication.',
          'Bring a log of your recent blood pressure and blood glucose readings (with time of day and meal context) to your appointment.',
          'Prioritize adequate hydration and avoid self-diagnosing online if symptoms worsen.',
        ]
      : riskLevel === 'MEDIUM'
        ? [
            'Consider discussing these screening measurements during your next routine medical checkup.',
            'Track blood pressure and blood glucose over time using calibrated devices, noting fasting vs. after-meal timing.',
            'Support metabolic health with balanced whole-food meals, regular physical activity, consistent sleep, and reduced added sugars.',
            'Recheck measurements or seek care sooner if new symptoms develop.',
          ]
        : [
            'Continue routine preventive health checkups with a healthcare provider—a low model estimate never guarantees absence of disease.',
            'Maintain balanced nutrition, regular physical activity, hydration, and restful sleep.',
            'Monitor blood pressure, blood glucose, and body composition periodically as recommended for your age group.',
            'Seek medical advice promptly if you ever experience unusual or persistent symptoms.',
          ];

  const consultationAdvice = emergencyAlert
    ? 'Seek urgent medical care or contact local emergency services immediately. Do not wait for an AI estimate when emergency symptoms or extreme readings are present.'
    : riskLevel === 'HIGH'
      ? 'We strongly recommend consulting a licensed physician soon for confirmatory clinical testing and personalized medical advice.'
      : riskLevel === 'MEDIUM'
        ? 'A routine consultation with a healthcare professional is advised to interpret these readings alongside your full medical history.'
        : 'Continue regular annual preventive visits with a healthcare provider. Remember that screening models cannot rule out medical conditions.';

  return {
    riskLevel,
    riskLabel,
    mlProbability: round4(prob),
    mlPercentage,
    operatingThreshold: EXPERIMENTAL_THRESHOLDS.lowMaxExclusive,
    thresholdNotice:
      'Experimental screening thresholds (< 35% Low · 35%–59% Moderate · ≥ 60% High) are tuned to prioritize Recall on the Pima Indians Diabetes Dataset. They are not medically validated diagnostic cutoffs.',
    modelName: DEPLOYED_MODEL.report.name,
    datasetName: 'Pima Indians Diabetes Dataset (768 public de-identified records)',
    emergencyAlert,
    emergencyReasons,
    escalatedBySafetyRules,
    escalationReasons,
    summary,
    explanation: explanationParts.join(' '),
    contributingFactors,
    recommendations,
    consultationAdvice,
    disclaimer:
      'Medical Safety Notice: HealthGuard AI provides educational risk estimates only. It is NOT a doctor, does NOT diagnose medical conditions, and does NOT guarantee that you are healthy. Always consult a qualified healthcare professional.',
    inputEcho: input,
    evaluatedAt: new Date().toISOString(),
  };
}
