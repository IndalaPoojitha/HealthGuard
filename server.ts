import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import {
  assistantRequestSchema,
  healthAssessmentSchema,
} from './src/shared/validation.ts';
import { getModelMetrics, predictHealthRisk } from './server/mlModel.ts';

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

// Minimal security headers for safe rendering
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', 'no-store');
  next();
});

// Shared server-side Gemini client (API key remains strictly server-side)
const geminiClient = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

const LANGUAGE_INSTRUCTIONS: Record<'en' | 'te' | 'hi', string> = {
  en: 'Respond in clear, warm, simple English (use short paragraphs or simple bullet points).',
  te: 'Respond entirely in natural, simple, easy-to-read Telugu (తెలుగు script). Keep standard medical terms recognizable where helpful (e.g., in parentheses).',
  hi: 'Respond entirely in natural, simple, easy-to-read Hindi (हिन्दी Devanagari script). Keep standard medical terms recognizable where helpful (e.g., in parentheses).',
};

function buildAssistantSystemInstruction(language: 'en' | 'te' | 'hi'): string {
  return [
    'You are the HealthGuard AI Educational Health Assistant.',
    LANGUAGE_INSTRUCTIONS[language],
    'STRICT MEDICAL SAFETY RULES:',
    '1. You are NOT a doctor. Never diagnose any medical condition, never confirm a disease, and never guarantee that a user is healthy.',
    '2. Never prescribe medicines, dosages, or tell a user to start, stop, or alter prescribed medication.',
    '3. If the user mentions urgent/emergency symptoms (such as chest pain, shortness of breath, sudden weakness, slurred speech, fainting, confusion, persistent vomiting, very high blood pressure >= 180/120, or extreme blood sugar < 54 or >= 300), begin immediately with a clear, calm warning to seek emergency medical care right away.',
    '4. Explain health terms (blood pressure, glucose, BMI, risk estimates, Pima dataset screening) in beginner-friendly everyday language.',
    '5. When explaining a HealthGuard AI prediction, clearly mention that the cutoffs (<35% Low, 35-59% Moderate, >=60% High) are experimental screening thresholds tuned to prioritize Recall—not clinical diagnoses.',
    '6. Keep responses concise (around 90 to 180 words unless the user asks for more detail), empathetic, practical, and easy to scan.',
    '7. Do not invent fake clinical statistics or promise outcomes.',
    '8. End every health-related reply with one brief reminder to consult a qualified healthcare professional for personal medical advice.',
  ].join('\n');
}

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'HealthGuard AI API' });
});

// Real ML evaluation metrics computed from the bundled Pima Indians Diabetes Dataset
app.get('/api/model-metrics', (_req: Request, res: Response) => {
  try {
    const metrics = getModelMetrics();
    res.json(metrics);
  } catch (err) {
    console.error('Failed to compute model metrics:', err);
    res.status(500).json({
      error: 'Unable to load machine learning evaluation metrics right now.',
    });
  }
});

// Risk prediction endpoint (strictly validated; zero permanent storage)
app.post('/api/predict', (req: Request, res: Response) => {
  const parsed = healthAssessmentSchema.safeParse(req.body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? 'form');
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    res.status(400).json({
      error: 'Please correct the highlighted health input values.',
      fieldErrors,
    });
    return;
  }

  try {
    const prediction = predictHealthRisk(parsed.data);
    res.json(prediction);
  } catch (err) {
    console.error('Prediction error:', err);
    res.status(500).json({
      error: 'Could not compute the health risk estimate. Please try again.',
    });
  }
});

// Multilingual AI Health Assistant endpoint (stateless, store: false)
app.post('/api/assistant', async (req: Request, res: Response) => {
  const parsed = assistantRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? 'Invalid assistant request.',
    });
    return;
  }

  if (!geminiClient) {
    res.status(503).json({
      error:
        'The AI Health Assistant is currently unavailable because the server API key is not configured.',
    });
    return;
  }

  const { message, language, history, includeContext, context } = parsed.data;

  const contextBlock =
    includeContext && context
      ? [
          'Optional user-shared current session summary (NOT stored after this request):',
          `- Age: ${context.age} years`,
          `- Blood pressure: ${context.systolicBP}/${context.diastolicBP} mmHg`,
          `- Blood glucose: ${context.glucose} mg/dL`,
          `- BMI: ${context.bmi} kg/m²`,
          `- Estimated Risk Category: ${context.riskLevel}`,
          `- Logistic Regression probability: ${Math.round(context.mlProbability * 100)}%`,
          `- Symptoms reported: ${
            context.symptoms.length > 0 ? context.symptoms.join(', ') : 'None selected'
          }`,
          `- Emergency safety flag triggered: ${context.emergencyFlag ? 'YES' : 'No'}`,
        ].join('\n')
      : 'No personal health summary was shared in this message.';

  const conversationLines = history
    .slice(-8)
    .map((h) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`)
    .join('\n');

  const combinedInput = [
    contextBlock,
    conversationLines ? `Recent conversation:\n${conversationLines}` : '',
    `Current user question: ${message}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const interaction = await geminiClient.interactions.create({
      model: 'gemini-helium',
      input: combinedInput,
      system_instruction: buildAssistantSystemInstruction(language),
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const replyText = interaction.output_text?.trim();
    if (!replyText) {
      res.status(502).json({
        error: 'The assistant returned an empty response. Please try rephrasing your question.',
      });
      return;
    }

    res.json({
      reply: replyText,
      language,
    });
  } catch (err: unknown) {
    const status =
      typeof err === 'object' && err !== null && 'status' in err
        ? Number((err as { status?: number }).status)
        : 500;
    console.error('Gemini assistant error:', err);

    if (status === 429) {
      res.status(429).json({
        error: 'Assistant request limit reached. Please wait a moment and try again.',
      });
      return;
    }
    if (status === 400 || status === 403) {
      res.status(502).json({
        error: 'Assistant service authentication issue. Please verify the API key in Settings > Secrets.',
      });
      return;
    }
    res.status(502).json({
      error: 'Unable to reach the AI Health Assistant right now. Please try again shortly.',
    });
  }
});

// Mount Vite middleware in development or serve built static files in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HealthGuard AI server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
