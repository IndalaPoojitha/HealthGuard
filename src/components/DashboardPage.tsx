import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  ModelEvaluationReport,
  ModelMetricsResponse,
  PageId,
  PredictionResult,
} from '../types';

interface DashboardPageProps {
  prediction: PredictionResult | null;
  modelMetrics: ModelMetricsResponse | null;
  metricsError: string | null;
  onRetryMetrics: () => void;
  onNavigate: (page: PageId) => void;
  onClearData: () => void;
}

export function DashboardPage({
  prediction,
  modelMetrics,
  metricsError,
  onRetryMetrics,
  onNavigate,
  onClearData,
}: DashboardPageProps) {
  const [activeTab, setActiveTab] = useState<'summary' | 'ml'>(
    prediction ? 'summary' : 'ml'
  );
  const [modelVariant, setModelVariant] = useState<'deployed' | 'benchmark'>('deployed');

  const activeModel: ModelEvaluationReport | null = modelMetrics
    ? modelVariant === 'deployed'
      ? modelMetrics.deployedModel
      : modelMetrics.benchmarkModel
    : null;

  const comparisonData =
    prediction && modelMetrics
      ? [
          {
            metric: 'Glucose (mg/dL)',
            yours: prediction.inputEcho.glucose,
            datasetMedian:
              modelMetrics.deployedModel.featureStats.find((f) => f.key === 'glucose')
                ?.imputedMedian ?? 117,
          },
          {
            metric: 'Diastolic BP (mmHg)',
            yours: prediction.inputEcho.diastolicBP,
            datasetMedian:
              modelMetrics.deployedModel.featureStats.find(
                (f) => f.key === 'bloodPressure'
              )?.imputedMedian ?? 72,
          },
          {
            metric: 'BMI (kg/m²)',
            yours: prediction.inputEcho.bmi,
            datasetMedian:
              modelMetrics.deployedModel.featureStats.find((f) => f.key === 'bmi')
                ?.imputedMedian ?? 32.3,
          },
          {
            metric: 'Age (years)',
            yours: prediction.inputEcho.age,
            datasetMedian:
              modelMetrics.deployedModel.featureStats.find((f) => f.key === 'age')
                ?.imputedMedian ?? 29,
          },
        ]
      : [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 animate-fade-up">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <p className="text-sm font-medium text-[#0F766E] mb-2">
            Health Summary &amp; Model Evaluation
          </p>
          <h1 className="text-balance font-display font-bold text-3xl sm:text-4xl text-[#0B1F3A] tracking-tight">
            HealthGuard Dashboard
          </h1>
        </div>

        {/* Interactive segmented tab control */}
        <div
          role="tablist"
          aria-label="Dashboard view"
          className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 self-start md:self-auto"
        >
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'summary'}
            onClick={() => setActiveTab('summary')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'summary'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            Your Health Summary
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'ml'}
            onClick={() => setActiveTab('ml')}
            className={`px-4 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'ml'
                ? 'bg-white text-[#0B1F3A] shadow-sm'
                : 'text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            ML Model Performance
          </button>
        </div>
      </div>

      {/* TAB 1: User Health Summary */}
      {activeTab === 'summary' && (
        <div className="space-y-8">
          {!prediction ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center max-w-2xl mx-auto">
              <h2 className="font-display font-semibold text-xl text-[#0B1F3A]">
                No Assessment Data in This Session
              </h2>
              <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                Because HealthGuard AI does not store health information permanently, your personal dashboard fills in right after you complete an assessment in this session.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('assessment')}
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors cursor-pointer"
              >
                Start Health Assessment
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <>
              {/* Vitals Summary Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Age</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums">
                    {prediction.inputEcho.age}{' '}
                    <span className="text-xs font-sans font-normal text-slate-500">yrs</span>
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Blood Pressure</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums">
                    {prediction.inputEcho.systolicBP}/{prediction.inputEcho.diastolicBP}
                    <span className="block text-xs font-sans font-normal text-slate-500">mmHg (sys/dia)</span>
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Blood Glucose</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums">
                    {prediction.inputEcho.glucose}{' '}
                    <span className="text-xs font-sans font-normal text-slate-500">mg/dL</span>
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">BMI</p>
                  <p className="mt-1 font-mono text-2xl font-semibold text-[#0B1F3A] tabular-nums">
                    {prediction.inputEcho.bmi.toFixed(1)}{' '}
                    <span className="text-xs font-sans font-normal text-slate-500">kg/m²</span>
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Predicted Category</p>
                  <div className="mt-1.5 flex items-center gap-2">
                    {prediction.riskLevel === 'HIGH' ? (
                      <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
                    ) : prediction.riskLevel === 'MEDIUM' ? (
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                    ) : (
                      <CheckCircle2 className="w-5 h-5 text-[#0D9488] shrink-0" />
                    )}
                    <span
                      className={`font-display font-bold text-lg ${
                        prediction.riskLevel === 'HIGH'
                          ? 'text-red-700'
                          : prediction.riskLevel === 'MEDIUM'
                            ? 'text-amber-700'
                            : 'text-[#0F766E]'
                      }`}
                    >
                      {prediction.riskLevel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    {prediction.mlPercentage}% model probability
                  </p>
                </div>
              </div>

              {/* Chart & Summary Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
                  <h2 className="font-display font-semibold text-lg text-[#0B1F3A]">
                    Your Readings vs. Pima Training Set Medians
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Visual comparison showing where your session values sit relative to the median values of the 768-record reference dataset.
                  </p>
                  <div className="mt-5 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={comparisonData} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="metric" tick={{ fontSize: 12, fill: '#334155' }} stroke="#CBD5E1" />
                        <YAxis tick={{ fontSize: 12, fill: '#475569' }} stroke="#CBD5E1" />
                        <Tooltip
                          contentStyle={{
                            borderRadius: '8px',
                            border: '1px solid #E2E8F0',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar dataKey="yours" name="Your Entry" fill="#0D9488" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="datasetMedian" name="Training Median" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <h2 className="font-display font-semibold text-lg text-[#0B1F3A]">
                      Assessment Summary
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {prediction.summary}
                    </p>
                    <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                      <p>
                        <span className="font-medium text-[#0B1F3A]">Consultation note:</span>{' '}
                        {prediction.consultationAdvice}
                      </p>
                      <p>
                        <span className="font-medium text-[#0B1F3A]">Symptoms entered:</span>{' '}
                        {prediction.inputEcho.symptoms.length > 0
                          ? prediction.inputEcho.symptoms.map((s) => s.replace(/_/g, ' ')).join(', ')
                          : 'None selected'}
                      </p>
                      <p className="text-slate-500">
                        Remember: Experimental risk cutoffs (&lt;35% / 35%–59% / ≥60%) are not clinical diagnoses.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => onNavigate('prediction')}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#132F54] rounded-lg transition-colors cursor-pointer"
                    >
                      View Full Report
                    </button>
                    <button
                      type="button"
                      onClick={onClearData}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Clear Data
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: Real ML Model Performance */}
      {activeTab === 'ml' && (
        <div className="space-y-8">
          {metricsError ? (
            <div className="bg-red-50 border border-red-200 rounded-xl p-6 flex items-center justify-between gap-4">
              <p className="text-sm text-red-800">{metricsError}</p>
              <button
                type="button"
                onClick={onRetryMetrics}
                className="px-4 py-2 text-xs font-semibold bg-red-700 text-white rounded-lg cursor-pointer"
              >
                Retry
              </button>
            </div>
          ) : !modelMetrics || !activeModel ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 flex items-center justify-center gap-3 text-slate-600">
              <Loader2 className="w-5 h-5 animate-spin text-[#0D9488]" />
              <span className="text-sm">Loading real evaluation metrics from server...</span>
            </div>
          ) : (
            <>
              {/* Model Switcher + Dataset Description */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="max-w-2xl">
                  <p className="text-xs text-slate-500 mb-1">
                    {modelMetrics.dataset.name} · {modelMetrics.dataset.totalRows} records ({modelMetrics.dataset.positiveCount} positive, {modelMetrics.dataset.negativeCount} negative) · Stratified 80/20 split
                  </p>
                  <h2 className="font-display font-semibold text-xl text-[#0B1F3A]">
                    {activeModel.name}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {activeModel.description}
                  </p>
                </div>

                <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 self-start lg:self-center shrink-0">
                  <button
                    type="button"
                    onClick={() => setModelVariant('deployed')}
                    className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      modelVariant === 'deployed'
                        ? 'bg-white text-[#0B1F3A] shadow-sm'
                        : 'text-slate-600 hover:text-[#0B1F3A]'
                    }`}
                  >
                    Deployed 4-Feature
                  </button>
                  <button
                    type="button"
                    onClick={() => setModelVariant('benchmark')}
                    className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      modelVariant === 'benchmark'
                        ? 'bg-white text-[#0B1F3A] shadow-sm'
                        : 'text-slate-600 hover:text-[#0B1F3A]'
                    }`}
                  >
                    Full 8-Feature Benchmark
                  </button>
                </div>
              </div>

              {/* Real Held-Out Test Metrics Row */}
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="bg-[#0B1F3A] text-white rounded-xl p-5">
                  <p className="text-xs text-slate-300">Recall (Priority)</p>
                  <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#2DD4BF] tabular-nums">
                    {(activeModel.metrics.recall * 100).toFixed(1)}%
                  </p>
                  <p className="mt-1 text-[11px] text-slate-300 tabular-nums">
                    vs {(activeModel.defaultThresholdMetrics.recall * 100).toFixed(1)}% at 0.50
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Accuracy</p>
                  <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#0B1F3A] tabular-nums">
                    {(activeModel.metrics.accuracy * 100).toFixed(1)}%
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {activeModel.testSamples} test rows
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">Precision</p>
                  <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#0B1F3A] tabular-nums">
                    {(activeModel.metrics.precision * 100).toFixed(1)}%
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    At {activeModel.operatingThreshold.toFixed(2)} threshold
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <p className="text-xs text-slate-500">F1-Score</p>
                  <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#0B1F3A] tabular-nums">
                    {(activeModel.metrics.f1 * 100).toFixed(1)}%
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Harmonic mean
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-5 col-span-2 md:col-span-1">
                  <p className="text-xs text-slate-500">ROC-AUC</p>
                  <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-[#0B1F3A] tabular-nums">
                    {activeModel.metrics.rocAuc.toFixed(3)}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Threshold-free
                  </p>
                </div>
              </div>

              {/* Confusion Matrix & Threshold Curve */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Confusion Matrix */}
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6">
                  <h3 className="font-display font-semibold text-lg text-[#0B1F3A]">
                    Confusion Matrix (Held-Out Test Set)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                    Computed on {activeModel.testSamples} unseen test samples at experimental threshold{' '}
                    <span className="font-mono font-medium text-[#0B1F3A]">{activeModel.operatingThreshold.toFixed(2)}</span>. Minimizing False Negatives reduces missed positive cases.
                  </p>

                  <div className="mt-6">
                    <div className="grid grid-cols-3 gap-2 text-center text-xs font-medium text-slate-500 mb-2">
                      <div />
                      <div>Predicted Negative</div>
                      <div>Predicted Positive</div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 items-stretch">
                      <div className="flex items-center justify-end pr-2 text-xs font-medium text-slate-600 text-right">
                        Actual Negative
                      </div>
                      <div className="rounded-xl bg-[#F0FDFA] border border-teal-200 p-4 text-center">
                        <p className="font-mono text-2xl font-bold text-[#0F766E] tabular-nums">
                          {activeModel.confusionMatrix.tn}
                        </p>
                        <p className="text-[11px] text-slate-600 mt-1">True Negative</p>
                      </div>
                      <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-center">
                        <p className="font-mono text-2xl font-bold text-amber-800 tabular-nums">
                          {activeModel.confusionMatrix.fp}
                        </p>
                        <p className="text-[11px] text-slate-600 mt-1">False Positive</p>
                      </div>

                      <div className="flex items-center justify-end pr-2 text-xs font-medium text-slate-600 text-right">
                        Actual Positive
                      </div>
                      <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-center">
                        <p className="font-mono text-2xl font-bold text-red-700 tabular-nums">
                          {activeModel.confusionMatrix.fn}
                        </p>
                        <p className="text-[11px] text-red-800 mt-1">False Negative</p>
                      </div>
                      <div className="rounded-xl bg-[#EFF6FF] border border-blue-200 p-4 text-center">
                        <p className="font-mono text-2xl font-bold text-[#0B1F3A] tabular-nums">
                          {activeModel.confusionMatrix.tp}
                        </p>
                        <p className="text-[11px] text-slate-700 mt-1">True Positive</p>
                      </div>
                    </div>
                  </div>

                  <p className="mt-5 text-xs text-slate-600 leading-relaxed">
                    {activeModel.thresholdRationale}
                  </p>
                </div>

                {/* Threshold vs Recall/Precision/F1 Curve */}
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6">
                  <h3 className="font-display font-semibold text-lg text-[#0B1F3A]">
                    Why Recall Is Prioritized (Threshold Trade-Off)
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Lowering the classification threshold increases Recall (catching more true positive cases) at the expense of Precision (more false positives).
                  </p>

                  <div className="mt-5 h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={activeModel.thresholdCurve.map((pt) => ({
                          threshold: pt.threshold.toFixed(2),
                          Recall: Number((pt.recall * 100).toFixed(1)),
                          Precision: Number((pt.precision * 100).toFixed(1)),
                          F1: Number((pt.f1 * 100).toFixed(1)),
                        }))}
                        margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis
                          dataKey="threshold"
                          tick={{ fontSize: 12, fill: '#475569' }}
                          stroke="#CBD5E1"
                          label={{ value: 'Decision Threshold', position: 'insideBottom', offset: -6, fontSize: 11, fill: '#64748B' }}
                        />
                        <YAxis
                          domain={[0, 100]}
                          tick={{ fontSize: 12, fill: '#475569' }}
                          stroke="#CBD5E1"
                          unit="%"
                        />
                        <Tooltip
                          formatter={(val: unknown) => [`${val}%`, '']}
                          contentStyle={{
                            borderRadius: '8px',
                            border: '1px solid #E2E8F0',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                        <ReferenceLine
                          x={activeModel.operatingThreshold.toFixed(2)}
                          stroke="#0B1F3A"
                          strokeDasharray="4 4"
                          label={{ value: 'Selected (0.35)', position: 'top', fontSize: 11, fill: '#0B1F3A' }}
                        />
                        <Line type="monotone" dataKey="Recall" stroke="#0D9488" strokeWidth={2.5} dot={{ r: 3 }} />
                        <Line type="monotone" dataKey="Precision" stroke="#2563EB" strokeWidth={2} dot={{ r: 2.5 }} />
                        <Line type="monotone" dataKey="F1" stroke="#0B1F3A" strokeWidth={2} dot={{ r: 2.5 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Preprocessing & Learned Coefficients Table */}
              <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-slate-100">
                  <h3 className="font-display font-semibold text-lg text-[#0B1F3A]">
                    Preprocessing &amp; Learned Model Coefficients
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-slate-500">
                    {modelMetrics.dataset.missingHandling} All medians and standard deviation scalers are fit strictly on the {activeModel.trainSamples}-row training split.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                        <th className="py-3 px-5">Feature</th>
                        <th className="py-3 px-4 text-right">Zero/Missing Rows</th>
                        <th className="py-3 px-4 text-right">Imputed Median</th>
                        <th className="py-3 px-4 text-right">Train Mean ± Std</th>
                        <th className="py-3 px-5 text-right">Weight (Coef.)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeModel.featureStats.map((feat) => (
                        <tr key={feat.key} className="hover:bg-slate-50/70">
                          <td className="py-3 px-5 font-medium text-[#0B1F3A]">
                            {feat.label}{' '}
                            <span className="text-xs font-normal text-slate-500">({feat.unit})</span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                            {feat.missingZeroCount}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                            {feat.imputedMedian}
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                            {feat.mean} ± {feat.std}
                          </td>
                          <td
                            className={`py-3 px-5 text-right font-mono font-semibold tabular-nums ${
                              feat.coefficient >= 0 ? 'text-[#0B1F3A]' : 'text-[#0F766E]'
                            }`}
                          >
                            {feat.coefficient >= 0 ? '+' : ''}
                            {feat.coefficient.toFixed(4)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
