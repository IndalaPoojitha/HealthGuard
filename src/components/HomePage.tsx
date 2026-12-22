import {
  ArrowRight,
  BarChart3,
  Languages,
  Lock,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import type { ModelMetricsResponse, PageId } from '../types';
import { SafeImage } from './SafeImage';

interface HomePageProps {
  onNavigate: (page: PageId) => void;
  modelMetrics: ModelMetricsResponse | null;
}

const STEPS = [
  {
    number: '01',
    title: 'Enter Basic Health Values',
    detail:
      'Share age, systolic and diastolic blood pressure, blood glucose, BMI, and optional symptoms with instant range validation.',
  },
  {
    number: '02',
    title: 'Run Logistic Regression Model',
    detail:
      'Our backend evaluates your readings against a model trained on the public Pima Indians Diabetes Dataset with median imputation and standardization.',
  },
  {
    number: '03',
    title: 'Review Risk & Contributing Factors',
    detail:
      'See whether your estimate falls into Low, Moderate, or High risk alongside each feature’s contribution and safety notices.',
  },
  {
    number: '04',
    title: 'Ask Questions in Your Language',
    detail:
      'Use the conversational assistant in English, Telugu, or Hindi to understand your readings and preventive health habits.',
  },
];

export function HomePage({ onNavigate, modelMetrics }: HomePageProps) {
  const deployed = modelMetrics?.deployedModel;
  const dataset = modelMetrics?.dataset;

  return (
    <div className="animate-fade-up">
      {/* Hero Split Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#0F766E] mb-3">
                Preventive Screening · Public Dataset · Session-Only Privacy
              </p>
              <h1 className="text-balance font-display font-bold text-[#0B1F3A] tracking-tight leading-[1.1] text-[clamp(2.25rem,4vw,3.5rem)]">
                Understand Your Health. Detect Risks Early.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                HealthGuard AI helps you estimate potential metabolic and blood pressure health risks using simple everyday readings, transparent machine learning metrics, and a multilingual health assistant.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('assessment')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm sm:text-base font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Start Health Assessment
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('assistant')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm sm:text-base font-medium text-[#0B1F3A] bg-[#EFF6FF] hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Open AI Assistant
                </button>
              </div>

              <p className="mt-6 text-xs text-slate-500 leading-relaxed max-w-lg">
                Estimates are educational screening results only—not a medical diagnosis or prescription. Always consult a licensed doctor for clinical evaluation.
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 sm:h-96 lg:h-full min-h-[340px] rounded-2xl overflow-hidden border border-slate-200 bg-[#EFF6FF]">
                <SafeImage
                  src="/src/assets/images/hero_healthcare_clinic_1797933506392.jpg"
                  alt="Calm modern healthcare consultation room with a doctor speaking to a patient"
                  fallbackTitle="Preventive Healthcare Consultation"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* Live ML Proof Strip directly beneath Hero split */}
          <div className="mt-12 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs text-slate-500">Training Records</p>
              <p className="mt-1 text-2xl font-display font-bold text-[#0B1F3A] tabular-nums">
                {dataset ? dataset.totalRows : '—'}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">Pima Indians Diabetes CSV</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Held-Out Test Recall</p>
              <p className="mt-1 text-2xl font-display font-bold text-[#0F766E] tabular-nums">
                {deployed ? `${(deployed.metrics.recall * 100).toFixed(1)}%` : '—'}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Prioritized at threshold {deployed ? deployed.operatingThreshold.toFixed(2) : '0.35'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Held-Out ROC-AUC</p>
              <p className="mt-1 text-2xl font-display font-bold text-[#0B1F3A] tabular-nums">
                {deployed ? deployed.metrics.rocAuc.toFixed(3) : '—'}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">4-feature screening model</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Assistant Languages</p>
              <p className="mt-1 text-2xl font-display font-bold text-[#0B1F3A]">
                3
              </p>
              <p className="mt-0.5 text-xs text-slate-500">English · Telugu · Hindi</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="max-w-2xl mb-12">
          <h2 className="text-balance font-display font-bold text-2xl sm:text-3xl text-[#0B1F3A] tracking-tight">
            How HealthGuard AI Works
          </h2>
          <p className="mt-3 text-slate-600 leading-relaxed">
            Every step separates real statistical screening from plain-language education, with strict validation and safety precautions built in.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between"
            >
              <div>
                <p className="font-mono text-sm font-semibold text-[#0D9488] tabular-nums">
                  {step.number}
                </p>
                <h3 className="mt-3 font-display font-semibold text-lg text-[#0B1F3A]">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  {step.detail}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Asymmetric Capabilities Bento Section (Four Core Safeguards) */}
      <section className="bg-[#EFF6FF] border-y border-blue-100 py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-balance font-display font-bold text-2xl sm:text-3xl text-[#0B1F3A] tracking-tight">
              Built Around Four Healthcare AI Principles
            </h2>
            <p className="mt-3 text-slate-600 leading-relaxed">
              Responsible screening means being transparent about model limitations, protecting user privacy, validating every number, and putting medical safety first.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-7 flex flex-col justify-between">
              <div>
                <Stethoscope className="w-6 h-6 text-[#0D9488] mb-4" />
                <h3 className="font-display font-semibold text-xl text-[#0B1F3A]">
                  Medical Safety First — AI Is Not a Doctor
                </h3>
                <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                  Results are clearly framed as risk estimates rather than diagnoses. High-risk outcomes recommend seeing a licensed physician promptly, and reporting urgent symptoms (such as chest pain, breathing difficulty, or extreme readings) triggers immediate emergency guidance.
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-600">
                <span>No diagnoses</span>
                <span>·</span>
                <span>No prescriptions</span>
                <span>·</span>
                <span>Emergency symptom escalation</span>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-7 flex flex-col justify-between">
              <div>
                <Lock className="w-6 h-6 text-[#0D9488] mb-4" />
                <h3 className="font-display font-semibold text-xl text-[#0B1F3A]">
                  Zero Permanent Health Data Storage
                </h3>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                  We collect no names, phone numbers, or addresses. Inputs stay strictly in browser session memory and vanish on refresh or when you click Clear Data.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('safety')}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F766E] hover:underline w-fit cursor-pointer"
              >
                Review privacy policy
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-7 flex flex-col justify-between">
              <div>
                <BarChart3 className="w-6 h-6 text-[#0D9488] mb-4" />
                <h3 className="font-display font-semibold text-xl text-[#0B1F3A]">
                  Honest, Recall-Focused ML Metrics
                </h3>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                  Explore live Accuracy, Precision, Recall, F1-score, ROC-AUC, and the confusion matrix computed directly from a held-out 20% test split of the Pima dataset.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-[#0F766E] hover:underline w-fit cursor-pointer"
              >
                Inspect model evaluation
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="lg:col-span-7 bg-[#0B1F3A] text-white rounded-xl p-7 flex flex-col justify-between">
              <div>
                <Languages className="w-6 h-6 text-[#2DD4BF] mb-4" />
                <h3 className="font-display font-semibold text-xl text-white">
                  Validated Inputs &amp; Multilingual Health Guidance
                </h3>
                <p className="mt-3 text-sm sm:text-base text-slate-200 leading-relaxed">
                  Both frontend and backend validate age, systolic/diastolic blood pressure, blood glucose, and BMI to block negative or unrealistic values. Once you view your estimate, ask follow-up questions in English, Telugu (తెలుగు), or Hindi (हिन्दी).
                </p>
              </div>
              <div className="mt-6 pt-5 border-t border-white/15 flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs text-slate-300">
                  Shared frontend &amp; backend Zod validation
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('assistant')}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#2DD4BF] hover:underline cursor-pointer"
                >
                  Try multilingual assistant
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Safety & Action Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-sm font-medium text-[#0F766E] mb-2">
              <ShieldCheck className="w-4 h-4" />
              <span>Ready to begin</span>
            </div>
            <h2 className="text-balance font-display font-bold text-2xl sm:text-3xl text-[#0B1F3A] tracking-tight">
              Run a Private Health Risk Screening in Under Two Minutes
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
              No account required. Review your risk estimate, contributing measurements, and recommended next steps—and remember to consult a healthcare provider for medical care.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('assessment')}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm sm:text-base font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Start Health Assessment
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
