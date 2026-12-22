import type { HealthAssessmentInput } from './shared/validation';

export type PageId = 'home' | 'assessment' | 'prediction' | 'dashboard' | 'assistant' | 'safety';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';
export type AssistantLanguage = 'en' | 'te' | 'hi';

export interface FeatureContribution {
  feature: string;
  label: string;
  value: number;
  unit: string;
  trainingMedian: number;
  trainingMean: number;
  zScore: number;
  coefficient: number;
  contribution: number; // log-odds contribution = zScore * coefficient
  direction: 'increases' | 'decreases' | 'neutral';
  explanation: string;
}

export interface PredictionResult {
  riskLevel: RiskLevel;
  riskLabel: string;
  mlProbability: number; // raw Logistic Regression probability (0..1)
  mlPercentage: number; // rounded integer percentage
  operatingThreshold: number;
  thresholdNotice: string;
  modelName: string;
  datasetName: string;
  emergencyAlert: boolean;
  emergencyReasons: string[];
  escalatedBySafetyRules: boolean;
  escalationReasons: string[];
  summary: string;
  explanation: string;
  contributingFactors: FeatureContribution[];
  recommendations: string[];
  consultationAdvice: string;
  disclaimer: string;
  inputEcho: HealthAssessmentInput;
  evaluatedAt: string;
}

export interface ConfusionMatrixData {
  tp: number;
  fp: number;
  tn: number;
  fn: number;
}

export interface ThresholdCurvePoint {
  threshold: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  specificity: number;
  falseNegatives: number;
}

export interface FeatureStat {
  key: string;
  label: string;
  unit: string;
  missingZeroCount: number;
  imputedMedian: number;
  mean: number;
  std: number;
  min: number;
  max: number;
  coefficient: number;
  absImportance: number;
}

export interface ModelEvaluationReport {
  id: 'deployed_4f' | 'benchmark_8f';
  name: string;
  algorithm: string;
  description: string;
  featuresUsed: string[];
  operatingThreshold: number;
  thresholdRationale: string;
  trainSamples: number;
  testSamples: number;
  positiveRateTrain: number;
  positiveRateTest: number;
  metrics: {
    accuracy: number;
    precision: number;
    recall: number;
    f1: number;
    specificity: number;
    rocAuc: number;
  };
  confusionMatrix: ConfusionMatrixData;
  defaultThresholdMetrics: {
    threshold: number;
    accuracy: number;
    precision: number;
    recall: number;
    f1: number;
  };
  thresholdCurve: ThresholdCurvePoint[];
  featureStats: FeatureStat[];
}

export interface ModelMetricsResponse {
  dataset: {
    name: string;
    source: string;
    totalRows: number;
    negativeCount: number;
    positiveCount: number;
    positiveRate: number;
    missingHandling: string;
    splitStrategy: string;
    featuresDescription: string;
  };
  deployedModel: ModelEvaluationReport;
  benchmarkModel: ModelEvaluationReport;
  experimentalThresholds: {
    lowMaxExclusive: number;
    mediumMaxExclusive: number;
    highMinInclusive: number;
    note: string;
  };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  language: AssistantLanguage;
  timestamp: string;
  error?: boolean;
}
