import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Calculator,
  Loader2,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {
  healthAssessmentSchema,
  SYMPTOM_OPTIONS,
  VALIDATION_LIMITS,
  type HealthAssessmentInput,
  type SymptomId,
} from '../shared/validation';
import type { PredictionResult } from '../types';
import { SafeImage } from './SafeImage';

export interface AssessmentFormState {
  age: string;
  systolicBP: string;
  diastolicBP: string;
  glucose: string;
  bmi: string;
  symptoms: SymptomId[];
  additionalNote: string;
}

interface AssessmentPageProps {
  formState: AssessmentFormState;
  onChangeForm: (next: AssessmentFormState) => void;
  onClearData: () => void;
  onPredictionComplete: (result: PredictionResult) => void;
}

const DEMO_SAMPLES: { label: string; data: AssessmentFormState }[] = [
  {
    label: 'Lower-risk example',
    data: {
      age: '28',
      systolicBP: '116',
      diastolicBP: '74',
      glucose: '92',
      bmi: '22.4',
      symptoms: [],
      additionalNote: '',
    },
  },
  {
    label: 'Moderate-risk example',
    data: {
      age: '44',
      systolicBP: '134',
      diastolicBP: '84',
      glucose: '136',
      bmi: '29.8',
      symptoms: ['fatigue'],
      additionalNote: '',
    },
  },
  {
    label: 'High-risk example',
    data: {
      age: '56',
      systolicBP: '154',
      diastolicBP: '94',
      glucose: '184',
      bmi: '35.2',
      symptoms: ['frequent_thirst', 'frequent_urination'],
      additionalNote: '',
    },
  },
];

export function AssessmentPage({
  formState,
  onChangeForm,
  onClearData,
  onPredictionComplete,
}: AssessmentPageProps) {
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Optional BMI helper
  const [showBmiCalc, setShowBmiCalc] = useState(false);
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [bmiCalcError, setBmiCalcError] = useState<string | null>(null);

  const setField = (key: keyof AssessmentFormState, value: string) => {
    onChangeForm({ ...formState, [key]: value });
    if (fieldErrors[key]) {
      const nextErrors = { ...fieldErrors };
      delete nextErrors[key];
      setFieldErrors(nextErrors);
    }
    setServerError(null);
  };

  const toggleSymptom = (id: SymptomId) => {
    const exists = formState.symptoms.includes(id);
    const symptoms = exists
      ? formState.symptoms.filter((s) => s !== id)
      : [...formState.symptoms, id];
    onChangeForm({ ...formState, symptoms });
  };

  const handleCalculateBmi = () => {
    const h = Number(heightCm);
    const w = Number(weightKg);
    if (!Number.isFinite(h) || h < 80 || h > 250) {
      setBmiCalcError('Enter a realistic height between 80 and 250 cm.');
      return;
    }
    if (!Number.isFinite(w) || w < 20 || w > 300) {
      setBmiCalcError('Enter a realistic weight between 20 and 300 kg.');
      return;
    }
    setBmiCalcError(null);
    const bmiVal = w / Math.pow(h / 100, 2);
    setField('bmi', bmiVal.toFixed(1));
  };

  const handleReset = () => {
    onClearData();
    setFieldErrors({});
    setServerError(null);
    setHeightCm('');
    setWeightKg('');
    setBmiCalcError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const missingErrors: Record<string, string> = {};
    const requiredFields: { key: keyof AssessmentFormState; label: string }[] = [
      { key: 'age', label: 'Age' },
      { key: 'systolicBP', label: 'Systolic blood pressure' },
      { key: 'diastolicBP', label: 'Diastolic blood pressure' },
      { key: 'glucose', label: 'Blood glucose level' },
      { key: 'bmi', label: 'BMI' },
    ];

    for (const f of requiredFields) {
      const raw = String(formState[f.key]).trim();
      if (raw === '') {
        missingErrors[f.key] = `${f.label} is required.`;
      }
    }

    if (Object.keys(missingErrors).length > 0) {
      setFieldErrors(missingErrors);
      return;
    }

    const candidate = {
      age: Number(formState.age),
      systolicBP: Number(formState.systolicBP),
      diastolicBP: Number(formState.diastolicBP),
      glucose: Number(formState.glucose),
      bmi: Number(formState.bmi),
      symptoms: formState.symptoms,
      additionalNote: formState.additionalNote.trim(),
    };

    const parsed = healthAssessmentSchema.safeParse(candidate);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await fetch('/api/predict', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data satisfies HealthAssessmentInput),
      });

      const body = await res.json();
      if (!res.ok) {
        if (body?.fieldErrors && typeof body.fieldErrors === 'object') {
          setFieldErrors(body.fieldErrors);
        }
        setServerError(body?.error ?? 'Could not evaluate your inputs. Please review and retry.');
        return;
      }

      onPredictionComplete(body as PredictionResult);
    } catch {
      setServerError('Unable to reach the prediction service. Please check your connection and retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const hasSelectedEmergency = formState.symptoms.some(
    (id) => SYMPTOM_OPTIONS.find((s) => s.id === id)?.emergency
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 animate-fade-up">
      <div className="max-w-2xl mb-8">
        <p className="text-sm font-medium text-[#0F766E] mb-2">
          Step 1 of 2 · Strictly Validated · Not Stored Permanently
        </p>
        <h1 className="text-balance font-display font-bold text-3xl sm:text-4xl text-[#0B1F3A] tracking-tight">
          Health Risk Assessment
        </h1>
        <p className="mt-3 text-slate-600 leading-relaxed">
          Enter your basic measurements below. Both your browser and server validate every value before running the Logistic Regression model trained on the Pima Indians Diabetes Dataset.
        </p>
      </div>

      {/* Quick sample loaders for easy hackathon demo */}
      <div className="mb-8 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-slate-500 mr-1">Try sample readings:</span>
        {DEMO_SAMPLES.map((sample) => (
          <button
            key={sample.label}
            type="button"
            onClick={() => {
              onChangeForm(sample.data);
              setFieldErrors({});
              setServerError(null);
            }}
            className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-[#0D9488] hover:text-[#0F766E] transition-colors cursor-pointer"
          >
            {sample.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-8"
        >
          {/* Vital Measurements */}
          <div>
            <h2 className="font-display font-semibold text-lg text-[#0B1F3A] pb-3 border-b border-slate-100">
              Basic Measurements
            </h2>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Age */}
              <div>
                <label htmlFor="age" className="block text-sm font-medium text-[#0B1F3A]">
                  Age <span className="text-slate-500 font-normal">(years)</span>
                </label>
                <input
                  id="age"
                  type="number"
                  inputMode="numeric"
                  step="1"
                  min={VALIDATION_LIMITS.age.min}
                  max={VALIDATION_LIMITS.age.max}
                  value={formState.age}
                  onChange={(e) => setField('age', e.target.value)}
                  placeholder="e.g., 36"
                  aria-invalid={Boolean(fieldErrors.age)}
                  className={`mt-1.5 w-full px-3.5 py-2.5 rounded-lg border text-sm tabular-nums bg-white transition-colors ${
                    fieldErrors.age
                      ? 'border-red-500 focus:outline-red-500'
                      : 'border-slate-300 focus:border-[#0D9488]'
                  }`}
                />
                {fieldErrors.age ? (
                  <p className="mt-1.5 text-xs text-red-600">{fieldErrors.age}</p>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">Valid range: 18–120 years</p>
                )}
              </div>

              {/* Blood Glucose */}
              <div>
                <label htmlFor="glucose" className="block text-sm font-medium text-[#0B1F3A]">
                  Blood Glucose Level <span className="text-slate-500 font-normal">(mg/dL)</span>
                </label>
                <input
                  id="glucose"
                  type="number"
                  inputMode="decimal"
                  step="any"
                  min={VALIDATION_LIMITS.glucose.min}
                  max={VALIDATION_LIMITS.glucose.max}
                  value={formState.glucose}
                  onChange={(e) => setField('glucose', e.target.value)}
                  placeholder="e.g., 118"
                  aria-invalid={Boolean(fieldErrors.glucose)}
                  className={`mt-1.5 w-full px-3.5 py-2.5 rounded-lg border text-sm tabular-nums bg-white transition-colors ${
                    fieldErrors.glucose
                      ? 'border-red-500'
                      : 'border-slate-300 focus:border-[#0D9488]'
                  }`}
                />
                {fieldErrors.glucose ? (
                  <p className="mt-1.5 text-xs text-red-600">{fieldErrors.glucose}</p>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">Valid range: 40–600 mg/dL</p>
                )}
              </div>

              {/* Systolic BP */}
              <div>
                <label htmlFor="systolicBP" className="block text-sm font-medium text-[#0B1F3A]">
                  Systolic Blood Pressure <span className="text-slate-500 font-normal">(top number, mmHg)</span>
                </label>
                <input
                  id="systolicBP"
                  type="number"
                  inputMode="numeric"
                  step="1"
                  min={VALIDATION_LIMITS.systolicBP.min}
                  max={VALIDATION_LIMITS.systolicBP.max}
                  value={formState.systolicBP}
                  onChange={(e) => setField('systolicBP', e.target.value)}
                  placeholder="e.g., 122"
                  aria-invalid={Boolean(fieldErrors.systolicBP)}
                  className={`mt-1.5 w-full px-3.5 py-2.5 rounded-lg border text-sm tabular-nums bg-white transition-colors ${
                    fieldErrors.systolicBP
                      ? 'border-red-500'
                      : 'border-slate-300 focus:border-[#0D9488]'
                  }`}
                />
                {fieldErrors.systolicBP ? (
                  <p className="mt-1.5 text-xs text-red-600">{fieldErrors.systolicBP}</p>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">Valid range: 70–260 mmHg</p>
                )}
              </div>

              {/* Diastolic BP */}
              <div>
                <label htmlFor="diastolicBP" className="block text-sm font-medium text-[#0B1F3A]">
                  Diastolic Blood Pressure <span className="text-slate-500 font-normal">(bottom number, mmHg)</span>
                </label>
                <input
                  id="diastolicBP"
                  type="number"
                  inputMode="numeric"
                  step="1"
                  min={VALIDATION_LIMITS.diastolicBP.min}
                  max={VALIDATION_LIMITS.diastolicBP.max}
                  value={formState.diastolicBP}
                  onChange={(e) => setField('diastolicBP', e.target.value)}
                  placeholder="e.g., 78"
                  aria-invalid={Boolean(fieldErrors.diastolicBP)}
                  className={`mt-1.5 w-full px-3.5 py-2.5 rounded-lg border text-sm tabular-nums bg-white transition-colors ${
                    fieldErrors.diastolicBP
                      ? 'border-red-500'
                      : 'border-slate-300 focus:border-[#0D9488]'
                  }`}
                />
                {fieldErrors.diastolicBP ? (
                  <p className="mt-1.5 text-xs text-red-600">{fieldErrors.diastolicBP}</p>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">Valid range: 40–160 mmHg (lower than systolic)</p>
                )}
              </div>

              {/* BMI */}
              <div className="sm:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="bmi" className="block text-sm font-medium text-[#0B1F3A]">
                    Body Mass Index (BMI) <span className="text-slate-500 font-normal">(kg/m²)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowBmiCalc((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] hover:underline cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    {showBmiCalc ? 'Hide BMI helper' : 'Calculate from height & weight'}
                  </button>
                </div>

                <input
                  id="bmi"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min={VALIDATION_LIMITS.bmi.min}
                  max={VALIDATION_LIMITS.bmi.max}
                  value={formState.bmi}
                  onChange={(e) => setField('bmi', e.target.value)}
                  placeholder="e.g., 26.4"
                  aria-invalid={Boolean(fieldErrors.bmi)}
                  className={`mt-1.5 w-full sm:w-1/2 px-3.5 py-2.5 rounded-lg border text-sm tabular-nums bg-white transition-colors ${
                    fieldErrors.bmi
                      ? 'border-red-500'
                      : 'border-slate-300 focus:border-[#0D9488]'
                  }`}
                />
                {fieldErrors.bmi ? (
                  <p className="mt-1.5 text-xs text-red-600">{fieldErrors.bmi}</p>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">Valid range: 10–70 kg/m²</p>
                )}

                {showBmiCalc && (
                  <div className="mt-3 p-4 rounded-xl bg-[#F8FAFC] border border-slate-200 flex flex-col sm:flex-row sm:items-end gap-3">
                    <div className="flex-1">
                      <label htmlFor="heightCm" className="block text-xs font-medium text-slate-700">
                        Height (cm)
                      </label>
                      <input
                        id="heightCm"
                        type="number"
                        value={heightCm}
                        onChange={(e) => setHeightCm(e.target.value)}
                        placeholder="e.g., 168"
                        className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm tabular-nums"
                      />
                    </div>
                    <div className="flex-1">
                      <label htmlFor="weightKg" className="block text-xs font-medium text-slate-700">
                        Weight (kg)
                      </label>
                      <input
                        id="weightKg"
                        type="number"
                        value={weightKg}
                        onChange={(e) => setWeightKg(e.target.value)}
                        placeholder="e.g., 72"
                        className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm tabular-nums"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleCalculateBmi}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#132F54] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Fill BMI
                    </button>
                  </div>
                )}
                {bmiCalcError && <p className="mt-1.5 text-xs text-red-600">{bmiCalcError}</p>}
              </div>
            </div>
          </div>

          {/* Symptoms Checklist */}
          <div>
            <div className="pb-3 border-b border-slate-100">
              <h2 className="font-display font-semibold text-lg text-[#0B1F3A]">
                Current Symptoms <span className="text-sm font-normal text-slate-500">(optional)</span>
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Symptoms are checked by medical safety rules—not used by the Pima ML dataset formula. Selecting urgent symptoms triggers emergency care guidance.
              </p>
            </div>

            {hasSelectedEmergency && (
              <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-red-900">
                  <p className="font-semibold">Emergency warning symptom selected</p>
                  <p className="mt-0.5 leading-relaxed">
                    If you are currently experiencing chest pain, trouble breathing, confusion, sudden weakness, or severe vomiting, please seek urgent medical attention or call local emergency services immediately.
                  </p>
                </div>
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SYMPTOM_OPTIONS.map((symptom) => {
                const checked = formState.symptoms.includes(symptom.id);
                return (
                  <label
                    key={symptom.id}
                    className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
                      checked
                        ? symptom.emergency
                          ? 'bg-red-50 border-red-300'
                          : 'bg-[#F0FDFA] border-[#0D9488]'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSymptom(symptom.id)}
                      className="mt-1 h-4 w-4 rounded accent-[#0D9488] shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0B1F3A] flex flex-wrap items-center gap-x-2">
                        <span>{symptom.label}</span>
                        {symptom.emergency && (
                          <span className="text-[11px] font-semibold text-red-700">
                            Urgent
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 leading-snug mt-0.5">
                        {symptom.description}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="mt-5">
              <label htmlFor="additionalNote" className="block text-sm font-medium text-[#0B1F3A]">
                Additional Note <span className="text-slate-500 font-normal">(optional, max 300 characters)</span>
              </label>
              <textarea
                id="additionalNote"
                rows={2}
                maxLength={300}
                value={formState.additionalNote}
                onChange={(e) => setField('additionalNote', e.target.value)}
                placeholder="e.g., Reading taken fasting this morning"
                className="mt-1.5 w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white focus:border-[#0D9488]"
              />
            </div>
          </div>

          {/* Pre-prediction medical disclaimer */}
          <div className="p-4 rounded-xl bg-[#EFF6FF] border border-blue-100 flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-[13px] text-[#0B1F3A] leading-relaxed">
              Before running your prediction, please note: HealthGuard AI provides an educational risk estimate based on historical public data—it is not a doctor, cannot diagnose disease, and cannot guarantee that you are healthy.
            </p>
          </div>

          {serverError && (
            <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-800">
              {serverError}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Clear Data
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Evaluating...
                </>
              ) : (
                'Predict My Health Risk'
              )}
            </button>
          </div>
        </form>

        {/* Right Side Educational Guide */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white">
            <div className="aspect-[4/3] overflow-hidden bg-[#EFF6FF]">
              <SafeImage
                src="/src/assets/images/assessment_vitals_flatlay_1797933508677.jpg"
                alt="Digital blood pressure monitor, stethoscope, water carafe, and notebook"
                fallbackTitle="Basic Health Screening Tools"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-6 space-y-3">
              <h3 className="font-display font-semibold text-base text-[#0B1F3A]">
                How Your Inputs Are Used
              </h3>
              <ul className="space-y-2.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                <li>
                  <span className="font-medium text-[#0B1F3A]">Blood glucose, diastolic BP, BMI, and age</span> are evaluated directly by the trained Logistic Regression model.
                </li>
                <li>
                  <span className="font-medium text-[#0B1F3A]">Systolic BP</span> is not included in the Pima dataset, so elevated readings are checked transparently as a safety rule.
                </li>
                <li>
                  <span className="font-medium text-[#0B1F3A]">Symptoms</span> help detect urgent warning signs and remind you what to mention to a doctor.
                </li>
              </ul>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-2.5">
            <h3 className="font-display font-semibold text-base text-[#0B1F3A]">
              Measurement Privacy
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Do not enter your name, ID number, email, or phone number. Readings are sent to the prediction API solely to compute your immediate result and are not saved to any database.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
