import { AlertTriangle, Database, Lock, ShieldCheck, Stethoscope, Trash2 } from 'lucide-react';
import type { ModelMetricsResponse } from '../types';
import { SafeImage } from './SafeImage';

interface PrivacySafetyPageProps {
  modelMetrics: ModelMetricsResponse | null;
  onClearAllData: () => void;
  hasSessionData: boolean;
}

export function PrivacySafetyPage({
  modelMetrics,
  onClearAllData,
  hasSessionData,
}: PrivacySafetyPageProps) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 animate-fade-up">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch mb-12">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <p className="text-sm font-medium text-[#0F766E] mb-2">
            Medical Safety · Data Privacy · Model Transparency
          </p>
          <h1 className="text-balance font-display font-bold text-3xl sm:text-4xl text-[#0B1F3A] tracking-tight">
            Privacy, Safety &amp; AI Limitations
          </h1>
          <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-2xl">
            HealthGuard AI is built as an educational healthcare screening project. Below is a clear summary of how we protect your privacy, what public data trains the model, and why qualified medical professionals remain essential.
          </p>
          {hasSessionData && (
            <div className="mt-6">
              <button
                type="button"
                onClick={onClearAllData}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#0B1F3A] hover:bg-[#132F54] rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Clear All Session Data Now
              </button>
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-[#EFF6FF] h-64 sm:h-80 lg:h-full min-h-[240px]">
            <SafeImage
              src="/src/assets/images/safety_medical_architecture_1797933508694.jpg"
              alt="Clean modern glass medical research atrium representing transparency and privacy"
              fallbackTitle="Privacy and Transparency Standards"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Four Pillar Details */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-3">
          <div className="flex items-center gap-2.5 text-[#0B1F3A]">
            <Stethoscope className="w-5 h-5 text-[#0D9488]" />
            <h2 className="font-display font-semibold text-xl">
              Medical Disclaimer (AI Is Not a Doctor)
            </h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-600 leading-relaxed list-disc pl-5">
            <li>HealthGuard AI does not diagnose medical conditions, treat diseases, or prescribe medications.</li>
            <li>Every output is an educational risk estimate derived from statistical patterns—never a guarantee that you are healthy or unhealthy.</li>
            <li>A High Risk result recommends consulting a licensed physician promptly for laboratory testing (such as fasting glucose, HbA1c, and clinical blood pressure checks).</li>
            <li>Always consult qualified healthcare professionals before making medical decisions.</li>
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-3">
          <div className="flex items-center gap-2.5 text-[#0B1F3A]">
            <Lock className="w-5 h-5 text-[#0D9488]" />
            <h2 className="font-display font-semibold text-xl">
              Health Data Privacy Policy
            </h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-600 leading-relaxed list-disc pl-5">
            <li>We do not collect names, emails, phone numbers, addresses, or government IDs.</li>
            <li>Entered health measurements exist strictly in your browser&apos;s temporary memory during your visit and are never stored permanently in a database or localStorage.</li>
            <li>AI Assistant requests are sent statelessly (<span className="font-mono text-xs">store: false</span>) and are not retained on our server.</li>
            <li>Click Clear Data on the assessment, dashboard, or footer at any time to immediately wipe entered values and chat history.</li>
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-3">
          <div className="flex items-center gap-2.5 text-[#0B1F3A]">
            <Database className="w-5 h-5 text-[#0D9488]" />
            <h2 className="font-display font-semibold text-xl">
              Public Dataset &amp; Zero Real Patient Data
            </h2>
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Our model is trained exclusively on the publicly available, de-identified{' '}
            <span className="font-medium text-[#0B1F3A]">Pima Indians Diabetes Dataset</span>{' '}
            ({modelMetrics?.dataset.totalRows ?? 768} records from UCI / NIDDK). No private hospital or personal patient data is ever used.
          </p>
          <p className="text-sm text-slate-600 leading-relaxed">
            During preprocessing, biologically impossible zero entries in glucose, diastolic blood pressure, skin thickness, insulin, and BMI are treated as missing values and replaced with training-set medians before standardization.
          </p>
        </section>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-3">
          <div className="flex items-center gap-2.5 text-[#0B1F3A]">
            <ShieldCheck className="w-5 h-5 text-[#0D9488]" />
            <h2 className="font-display font-semibold text-xl">
              Limitations of AI-Based Prediction
            </h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-600 leading-relaxed list-disc pl-5">
            <li>
              <span className="font-medium text-[#0B1F3A]">Population bias:</span> The Pima dataset only represents adult women of Pima Indian heritage (ages ≥ 21), so performance may vary significantly for other populations, genders, and age groups.
            </li>
            <li>
              <span className="font-medium text-[#0B1F3A]">Incomplete clinical inputs:</span> Systolic BP, HbA1c, lipid panels, family history, medications, and physical exams are not modeled directly in the Pima regression weights.
            </li>
            <li>
              <span className="font-medium text-[#0B1F3A]">Experimental thresholds:</span> The Low (&lt;35%), Moderate (35%–59%), and High (≥60%) screening cutoffs are tuned experimentally to favor Recall and are not clinically validated diagnostic cutoffs.
            </li>
          </ul>
        </section>
      </div>

      {/* Emergency Guidance Strip */}
      <section className="rounded-2xl bg-red-50 border border-red-200 p-6 sm:p-7 flex items-start gap-4">
        <AlertTriangle className="w-6 h-6 text-red-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h2 className="font-display font-semibold text-lg text-red-900">
            When to Seek Emergency Care Immediately
          </h2>
          <p className="text-sm text-red-900/90 leading-relaxed">
            Do not use this app during a medical emergency. Seek immediate emergency assistance if you or someone near you experiences chest pain or pressure, shortness of breath, sudden weakness or slurred speech, confusion, fainting, persistent vomiting, blood pressure at or above 180/120 mmHg, or blood glucose below 54 mg/dL or above 300 mg/dL.
          </p>
        </div>
      </section>
    </div>
  );
}
