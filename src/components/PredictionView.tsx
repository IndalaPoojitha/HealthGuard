import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  MessageSquareText,
  ShieldAlert,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { PageId, PredictionResult } from '../types';

interface PredictionViewProps {
  prediction: PredictionResult;
  onEditInputs: () => void;
  onClearData: () => void;
  onNavigate: (page: PageId) => void;
  onAskAssistant: (question: string) => void;
}

export function PredictionView({
  prediction,
  onEditInputs,
  onClearData,
  onNavigate,
  onAskAssistant,
}: PredictionViewProps) {
  const isHigh = prediction.riskLevel === 'HIGH';
  const isMedium = prediction.riskLevel === 'MEDIUM';

  const cardStyles = isHigh
    ? {
        container: 'bg-red-50 border-red-200',
        heading: 'text-red-900',
        subtext: 'text-red-800',
        accent: 'text-red-700',
        meter: 'bg-red-600',
        Icon: AlertCircle,
      }
    : isMedium
      ? {
          container: 'bg-amber-50 border-amber-200',
          heading: 'text-amber-950',
          subtext: 'text-amber-900',
          accent: 'text-amber-700',
          meter: 'bg-amber-500',
          Icon: AlertTriangle,
        }
      : {
          container: 'bg-[#F0FDFA] border-teal-200',
          heading: 'text-[#0B1F3A]',
          subtext: 'text-slate-700',
          accent: 'text-[#0F766E]',
          meter: 'bg-[#0D9488]',
          Icon: CheckCircle2,
        };

  const StatusIcon = cardStyles.Icon;

  const chartData = prediction.contributingFactors.map((f) => ({
    name: f.label.replace('Diastolic Blood Pressure', 'Diastolic BP'),
    contribution: Number(f.contribution.toFixed(3)),
    valueLabel: `${f.value} ${f.unit}`,
    medianLabel: `${f.trainingMedian} ${f.unit}`,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 animate-fade-up">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <button
          type="button"
          onClick={onEditInputs}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Edit entered measurements
        </button>

        <button
          type="button"
          onClick={onClearData}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear Data
        </button>
      </div>

      {/* Emergency Escalation Warning */}
      {prediction.emergencyAlert && (
        <div
          role="alert"
          className="mb-6 rounded-2xl bg-red-600 text-white p-6 flex items-start gap-4"
        >
          <AlertTriangle className="w-7 h-7 shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <h2 className="font-display font-bold text-lg">
              Urgent Medical Safety Warning
            </h2>
            <p className="text-sm text-red-50 leading-relaxed">
              {prediction.emergencyReasons.join(' ')}
            </p>
            <p className="text-sm font-semibold">
              Please seek urgent medical evaluation or contact local emergency services right away. Do not wait for an AI estimate.
            </p>
          </div>
        </div>
      )}

      {/* Pre-result Disclaimer Reminder */}
      <div className="mb-6 p-4 rounded-xl bg-[#EFF6FF] border border-blue-100 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-[13px] text-[#0B1F3A] leading-relaxed">
          {prediction.disclaimer}
        </p>
      </div>

      {/* Primary Risk Estimate Card */}
      <section className={`rounded-2xl border p-6 sm:p-8 ${cardStyles.container}`}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8">
            <p className="text-xs font-medium text-slate-600 mb-2">
              Estimated Screening Result · {prediction.datasetName}
            </p>
            <div className="flex items-center gap-3">
              <StatusIcon className={`w-8 h-8 shrink-0 ${cardStyles.accent}`} />
              <h1 className={`font-display font-bold text-3xl sm:text-4xl tracking-tight ${cardStyles.heading}`}>
                {prediction.riskLabel}
              </h1>
            </div>
            <p className={`mt-3 text-base leading-relaxed max-w-2xl ${cardStyles.subtext}`}>
              {prediction.summary}
            </p>
            <p className="mt-3 text-sm text-slate-700 leading-relaxed max-w-2xl">
              {prediction.explanation}
            </p>
          </div>

          <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 p-5">
            <p className="text-xs text-slate-500">Model Risk Probability</p>
            <p className={`mt-1 font-mono text-4xl font-semibold tabular-nums ${cardStyles.accent}`}>
              {prediction.mlPercentage}%
            </p>

            <div className="mt-4">
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${cardStyles.meter}`}
                  style={{ width: `${Math.min(100, Math.max(2, prediction.mlPercentage))}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-[11px] font-mono text-slate-500 tabular-nums">
                <span>0%</span>
                <span>35%</span>
                <span>60%</span>
                <span>100%</span>
              </div>
            </div>

            <p className="mt-3 text-[11px] text-slate-500 leading-snug">
              Experimental screening cutoffs: &lt;35% Low · 35%–59% Moderate · ≥60% High. Not clinically validated diagnostic thresholds.
            </p>
          </div>
        </div>
      </section>

      {/* Main Detail Grid */}
      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Contributing Factors Chart + Breakdown */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7">
          <h2 className="font-display font-semibold text-xl text-[#0B1F3A]">
            Important Contributing Factors
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 leading-relaxed">
            Each bar shows how much your entered reading pushed the Logistic Regression log-odds higher (right) or lower (left) relative to the Pima training set average.
          </p>

          <div className="mt-5 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 8, right: 24, left: 16, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fontSize: 12, fill: '#475569' }}
                  stroke="#CBD5E1"
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={110}
                  tick={{ fontSize: 12, fill: '#0B1F3A' }}
                  stroke="#CBD5E1"
                />
                <ReferenceLine x={0} stroke="#0B1F3A" strokeWidth={1} />
                <Tooltip
                  formatter={(value: unknown) => {
                    const num = Number(value);
                    return [
                      `${num >= 0 ? '+' : ''}${num.toFixed(3)} log-odds`,
                      'Impact',
                    ];
                  }}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="contribution" radius={[4, 4, 4, 4]} barSize={24}>
                  {chartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.contribution >= 0 ? '#D97706' : '#0D9488'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-6 divide-y divide-slate-100 border-t border-slate-100">
            {prediction.contributingFactors.map((factor) => (
              <div key={factor.feature} className="py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="min-w-0 pr-3">
                  <p className="text-sm font-semibold text-[#0B1F3A]">
                    {factor.label}{' '}
                    <span className="font-mono font-normal text-slate-600 tabular-nums">
                      ({factor.value} {factor.unit})
                    </span>
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    {factor.explanation}
                  </p>
                </div>
                <span
                  className={`font-mono text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                    factor.direction === 'increases'
                      ? 'text-amber-700'
                      : factor.direction === 'decreases'
                        ? 'text-[#0F766E]'
                        : 'text-slate-500'
                  }`}
                >
                  {factor.contribution >= 0 ? '+' : ''}
                  {factor.contribution.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Recommendations & Consultation Advice */}
        <aside className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7">
            <div className="flex items-center gap-2.5 text-[#0B1F3A] mb-3">
              <Stethoscope className="w-5 h-5 text-[#0D9488]" />
              <h2 className="font-display font-semibold text-lg">
                Doctor Consultation Advice
              </h2>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">
              {prediction.consultationAdvice}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7">
            <h2 className="font-display font-semibold text-lg text-[#0B1F3A] mb-3">
              General Preventive Recommendations
            </h2>
            <ul className="space-y-2.5 text-sm text-slate-600 leading-relaxed list-disc pl-5">
              {prediction.recommendations.map((rec, i) => (
                <li key={i}>{rec}</li>
              ))}
            </ul>
          </div>

          <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 space-y-4">
            <h3 className="font-display font-semibold text-base">
              Continue Exploring Safely
            </h3>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onAskAssistant(
                    'Please explain my current HealthGuard AI risk estimate in simple words and suggest gentle preventive questions to ask my doctor.'
                  )
                }
                className="w-full inline-flex items-center justify-between px-4 py-2.5 text-sm font-medium bg-[#0D9488] hover:bg-[#0F766E] text-white rounded-lg transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <MessageSquareText className="w-4 h-4" />
                  Explain Result in AI Assistant
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="w-full inline-flex items-center justify-between px-4 py-2.5 text-sm font-medium bg-white/10 hover:bg-white/20 text-white rounded-lg transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  Open Dashboard &amp; ML Metrics
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>
      </div>

      {/* Experimental Threshold Disclosure Footer */}
      <p className="mt-8 text-xs text-slate-500 leading-relaxed">
        {prediction.thresholdNotice} Model: {prediction.modelName}. Evaluated only in current session memory.
      </p>
    </div>
  );
}
