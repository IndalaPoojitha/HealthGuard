import { z } from 'zod';

export type SymptomId =
  | 'fatigue'
  | 'frequent_thirst'
  | 'frequent_urination'
  | 'blurred_vision'
  | 'headache'
  | 'slow_healing'
  | 'tingling_numbness'
  | 'chest_pain'
  | 'shortness_of_breath'
  | 'confusion_dizziness'
  | 'sudden_weakness'
  | 'severe_vomiting';

export interface SymptomOption {
  id: SymptomId;
  label: string;
  description: string;
  emergency: boolean;
}

export const SYMPTOM_OPTIONS: SymptomOption[] = [
  {
    id: 'fatigue',
    label: 'Unusual fatigue',
    description: 'Persistent tiredness beyond normal exertion',
    emergency: false,
  },
  {
    id: 'frequent_thirst',
    label: 'Excessive thirst',
    description: 'Feeling persistently thirsty even after drinking fluids',
    emergency: false,
  },
  {
    id: 'frequent_urination',
    label: 'Frequent urination',
    description: 'Needing to urinate more often than usual',
    emergency: false,
  },
  {
    id: 'blurred_vision',
    label: 'Blurred vision',
    description: 'Temporary changes in focusing clarity',
    emergency: false,
  },
  {
    id: 'headache',
    label: 'Mild headache',
    description: 'Recurring or tension-like headache',
    emergency: false,
  },
  {
    id: 'slow_healing',
    label: 'Slow-healing cuts',
    description: 'Minor wounds taking longer to heal',
    emergency: false,
  },
  {
    id: 'tingling_numbness',
    label: 'Tingling in hands or feet',
    description: 'Mild pins-and-needles sensation',
    emergency: false,
  },
  {
    id: 'chest_pain',
    label: 'Chest pain or pressure',
    description: 'Tightness, squeezing, or discomfort in the chest',
    emergency: true,
  },
  {
    id: 'shortness_of_breath',
    label: 'Difficulty breathing',
    description: 'Shortness of breath at rest or minimal effort',
    emergency: true,
  },
  {
    id: 'confusion_dizziness',
    label: 'Confusion or fainting',
    description: 'Severe dizziness, disorientation, or passing out',
    emergency: true,
  },
  {
    id: 'sudden_weakness',
    label: 'Sudden weakness or slurred speech',
    description: 'Face drooping, arm weakness, or trouble speaking',
    emergency: true,
  },
  {
    id: 'severe_vomiting',
    label: 'Persistent vomiting or fruity breath',
    description: 'Can signal acute blood sugar complications',
    emergency: true,
  },
];

export const VALID_SYMPTOM_IDS = SYMPTOM_OPTIONS.map((s) => s.id) as [SymptomId, ...SymptomId[]];

export const EMERGENCY_SYMPTOM_IDS = new Set<SymptomId>(
  SYMPTOM_OPTIONS.filter((s) => s.emergency).map((s) => s.id)
);

export const VALIDATION_LIMITS = {
  age: { min: 18, max: 120, unit: 'years', label: 'Age' },
  systolicBP: { min: 70, max: 260, unit: 'mmHg', label: 'Systolic Blood Pressure' },
  diastolicBP: { min: 40, max: 160, unit: 'mmHg', label: 'Diastolic Blood Pressure' },
  glucose: { min: 40, max: 600, unit: 'mg/dL', label: 'Blood Glucose' },
  bmi: { min: 10, max: 70, unit: 'kg/m²', label: 'BMI' },
} as const;

export const healthAssessmentSchema = z
  .object({
    age: z
      .number({ message: 'Please enter a valid number for age.' })
      .finite('Age must be a finite number.')
      .min(VALIDATION_LIMITS.age.min, `Age must be at least ${VALIDATION_LIMITS.age.min} years (adult screening model).`)
      .max(VALIDATION_LIMITS.age.max, `Age cannot exceed ${VALIDATION_LIMITS.age.max} years.`)
      .refine((v) => Number.isInteger(v), 'Age must be a whole number.'),
    systolicBP: z
      .number({ message: 'Please enter a valid number for systolic blood pressure.' })
      .finite('Systolic blood pressure must be a finite number.')
      .min(
        VALIDATION_LIMITS.systolicBP.min,
        `Systolic blood pressure cannot be below ${VALIDATION_LIMITS.systolicBP.min} mmHg.`
      )
      .max(
        VALIDATION_LIMITS.systolicBP.max,
        `Systolic blood pressure cannot exceed ${VALIDATION_LIMITS.systolicBP.max} mmHg.`
      ),
    diastolicBP: z
      .number({ message: 'Please enter a valid number for diastolic blood pressure.' })
      .finite('Diastolic blood pressure must be a finite number.')
      .min(
        VALIDATION_LIMITS.diastolicBP.min,
        `Diastolic blood pressure cannot be below ${VALIDATION_LIMITS.diastolicBP.min} mmHg.`
      )
      .max(
        VALIDATION_LIMITS.diastolicBP.max,
        `Diastolic blood pressure cannot exceed ${VALIDATION_LIMITS.diastolicBP.max} mmHg.`
      ),
    glucose: z
      .number({ message: 'Please enter a valid number for blood glucose.' })
      .finite('Blood glucose must be a finite number.')
      .min(
        VALIDATION_LIMITS.glucose.min,
        `Blood glucose cannot be below ${VALIDATION_LIMITS.glucose.min} mg/dL.`
      )
      .max(
        VALIDATION_LIMITS.glucose.max,
        `Blood glucose cannot exceed ${VALIDATION_LIMITS.glucose.max} mg/dL.`
      ),
    bmi: z
      .number({ message: 'Please enter a valid number for BMI.' })
      .finite('BMI must be a finite number.')
      .min(VALIDATION_LIMITS.bmi.min, `BMI cannot be below ${VALIDATION_LIMITS.bmi.min} kg/m².`)
      .max(VALIDATION_LIMITS.bmi.max, `BMI cannot exceed ${VALIDATION_LIMITS.bmi.max} kg/m².`),
    symptoms: z.array(z.enum(VALID_SYMPTOM_IDS)).max(12).default([]),
    additionalNote: z
      .string()
      .max(300, 'Optional note must be 300 characters or fewer.')
      .optional()
      .default(''),
  })
  .superRefine((data, ctx) => {
    if (data.systolicBP <= data.diastolicBP) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['systolicBP'],
        message: 'Systolic pressure (top number) must be higher than diastolic pressure (bottom number).',
      });
    } else if (data.systolicBP - data.diastolicBP < 10) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['systolicBP'],
        message: 'Difference between systolic and diastolic pressure looks unrealistically narrow (expected at least 10 mmHg).',
      });
    }
  });

export type HealthAssessmentInput = z.infer<typeof healthAssessmentSchema>;

export const assistantRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Please type a health question.')
    .max(1000, 'Message must be 1,000 characters or fewer.'),
  language: z.enum(['en', 'te', 'hi']).default('en'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        text: z.string().max(3000),
      })
    )
    .max(16)
    .default([]),
  includeContext: z.boolean().default(false),
  context: z
    .object({
      age: z.number().min(18).max(120),
      systolicBP: z.number().min(70).max(260),
      diastolicBP: z.number().min(40).max(160),
      glucose: z.number().min(40).max(600),
      bmi: z.number().min(10).max(70),
      riskLevel: z.enum(['LOW', 'MEDIUM', 'HIGH']),
      mlProbability: z.number().min(0).max(1),
      symptoms: z.array(z.string().max(80)).max(12).default([]),
      emergencyFlag: z.boolean().default(false),
    })
    .optional(),
});

export type AssistantRequestPayload = z.infer<typeof assistantRequestSchema>;
