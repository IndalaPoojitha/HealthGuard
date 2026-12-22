import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Loader2,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { AssistantLanguage, ChatMessage, PredictionResult } from '../types';

interface AssistantPageProps {
  messages: ChatMessage[];
  onAddMessage: (msg: ChatMessage) => void;
  onClearChat: () => void;
  prediction: PredictionResult | null;
  pendingPrompt: string | null;
  onConsumePendingPrompt: () => void;
}

const LANGUAGES: { code: AssistantLanguage; label: string; native: string }[] = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'te', label: 'Telugu', native: 'తెలుగు' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
];

const STARTER_PROMPTS: Record<AssistantLanguage, string[]> = {
  en: [
    'What do systolic and diastolic blood pressure mean?',
    'Explain how the Pima Indians Diabetes Dataset works in this app.',
    'What are simple everyday habits to support healthy blood sugar?',
    'Why does this model prioritize Recall over Accuracy?',
  ],
  te: [
    'సిస్టోలిక్ మరియు డయాస్టోలిక్ రక్తపోటు అంటే ఏమిటి?',
    'రక్తంలో చక్కెర స్థాయిలను సమతుల్యంగా ఉంచుకోవడానికి సాధారణ ఆరోగ్య అలవాట్లు ఏమిటి?',
    'ఈ యాప్ లోని రిస్క్ అంచనా వైద్య నిర్ధారణ ఎందుకు కాదు?',
  ],
  hi: [
    'सिस्टोलिक और डायस्टोलिक ब्लड प्रेशर का क्या मतलब होता है?',
    'ब्लड शुगर को संतुलित रखने के लिए कौन सी सामान्य आदतें मदद करती हैं?',
    'इस ऐप का जोखिम अनुमान डॉक्टर की जांच का विकल्प क्यों नहीं है?',
  ],
};

const PLACEHOLDERS: Record<AssistantLanguage, string> = {
  en: 'Ask a general health question or ask to explain your estimate...',
  te: 'సాధారణ ఆరోగ్య ప్రశ్న లేదా మీ అంచనా వివరణను అడగండి...',
  hi: 'सामान्य स्वास्थ्य प्रश्न पूछें या अपने परिणाम का अर्थ समझें...',
};

export function AssistantPage({
  messages,
  onAddMessage,
  onClearChat,
  prediction,
  pendingPrompt,
  onConsumePendingPrompt,
}: AssistantPageProps) {
  const [language, setLanguage] = useState<AssistantLanguage>('en');
  const [input, setInput] = useState('');
  const [includeContext, setIncludeContext] = useState(Boolean(prediction));
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      language,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    onAddMessage(userMsg);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language,
          history: messages
            .filter((m) => !m.error)
            .slice(-8)
            .map((m) => ({ role: m.role, text: m.text })),
          includeContext: Boolean(includeContext && prediction),
          context:
            includeContext && prediction
              ? {
                  age: prediction.inputEcho.age,
                  systolicBP: prediction.inputEcho.systolicBP,
                  diastolicBP: prediction.inputEcho.diastolicBP,
                  glucose: prediction.inputEcho.glucose,
                  bmi: prediction.inputEcho.bmi,
                  riskLevel: prediction.riskLevel,
                  mlProbability: prediction.mlProbability,
                  symptoms: prediction.inputEcho.symptoms,
                  emergencyFlag: prediction.emergencyAlert,
                }
              : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        onAddMessage({
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: data?.error ?? 'Could not get a response from the AI assistant right now.',
          language,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          error: true,
        });
        return;
      }

      onAddMessage({
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        language,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } catch {
      onAddMessage({
        id: `e-${Date.now()}`,
        role: 'assistant',
        text: 'Network error while reaching the AI Health Assistant. Please try again.',
        language,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        error: true,
      });
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (pendingPrompt && !sending) {
      const prompt = pendingPrompt;
      onConsumePendingPrompt();
      if (prediction) setIncludeContext(true);
      void sendMessage(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingPrompt]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-12 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-sm font-medium text-[#0F766E] mb-1.5">
            Educational Guidance · English · Telugu · Hindi
          </p>
          <h1 className="font-display font-bold text-3xl text-[#0B1F3A] tracking-tight">
            AI Health Assistant
          </h1>
        </div>

        {/* Language Segmented Selector */}
        <div
          role="group"
          aria-label="Assistant language"
          className="inline-flex items-center p-1 rounded-lg bg-slate-200/70 self-start sm:self-auto"
        >
          {LANGUAGES.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === lang.code
                  ? 'bg-white text-[#0B1F3A] shadow-sm'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              {lang.native}
            </button>
          ))}
        </div>
      </div>

      {/* Safety reminder */}
      <div className="mb-5 p-4 rounded-xl bg-[#EFF6FF] border border-blue-100 flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
        <p className="text-xs sm:text-[13px] text-[#0B1F3A] leading-relaxed">
          This assistant explains general health information and your risk estimate in simple language. It does <span className="font-semibold">not</span> diagnose illnesses or prescribe medicines. Messages are stateless and not stored permanently.
        </p>
      </div>

      {/* Main Chat Container */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col min-h-[520px] max-h-[680px]">
        {/* Toolbar */}
        <div className="px-5 py-3 border-b border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          {prediction ? (
            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeContext}
                onChange={(e) => setIncludeContext(e.target.checked)}
                className="rounded accent-[#0D9488]"
              />
              <span>
                Share current session estimate ({prediction.riskLevel} · {prediction.mlPercentage}%) with assistant
              </span>
            </label>
          ) : (
            <span className="text-xs text-slate-500">
              Complete a Health Assessment anytime to let the assistant explain your estimate.
            </span>
          )}

          {messages.length > 0 && (
            <button
              type="button"
              onClick={onClearChat}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear chat
            </button>
          )}
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
          {messages.length === 0 ? (
            <div className="py-6 space-y-5">
              <div className="max-w-lg">
                <h2 className="font-display font-semibold text-lg text-[#0B1F3A]">
                  How can I help you understand your health today?
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Choose a language above and pick a starter question below, or type your own question in English, Telugu, or Hindi.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STARTER_PROMPTS[language].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="text-left p-3.5 rounded-xl border border-slate-200 bg-[#F8FAFC] hover:border-[#0D9488] hover:bg-[#F0FDFA] text-sm text-[#0B1F3A] transition-colors cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#0B1F3A] text-white'
                      : msg.error
                        ? 'bg-red-50 border border-red-200 text-red-800'
                        : 'bg-[#F8FAFC] border border-slate-200 text-[#0F172A]'
                  }`}
                >
                  {msg.error && (
                    <span className="inline-flex items-center gap-1.5 font-semibold mb-1">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Notice
                    </span>
                  )}
                  <p>{msg.text}</p>
                  <p
                    className={`mt-1.5 text-[11px] ${
                      msg.role === 'user' ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {msg.timestamp}
                  </p>
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="flex justify-start">
              <div className="rounded-2xl px-4 py-3 bg-[#F8FAFC] border border-slate-200 flex items-center gap-2 text-sm text-slate-600">
                <Loader2 className="w-4 h-4 animate-spin text-[#0D9488]" />
                <span>Preparing response...</span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-slate-200 bg-white">
          <div className="flex items-center gap-2.5">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              maxLength={1000}
              placeholder={PLACEHOLDERS[language]}
              className="flex-1 px-4 py-2.5 rounded-lg border border-slate-300 text-sm focus:border-[#0D9488] bg-white"
            />
            <button
              type="submit"
              disabled={sending || input.trim().length === 0}
              aria-label="Send message"
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] disabled:opacity-50 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline">Send</span>
            </button>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            In a medical emergency (chest pain, breathing trouble, fainting, sudden weakness), contact local emergency services immediately.
          </p>
        </form>
      </div>
    </div>
  );
}
