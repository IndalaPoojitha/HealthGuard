import { useCallback, useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { MedicalBanner } from './components/MedicalBanner';
import { Footer } from './components/Footer';
import { HomePage } from './components/HomePage';
import { AssessmentPage, type AssessmentFormState } from './components/AssessmentPage';
import { PredictionView } from './components/PredictionView';
import { DashboardPage } from './components/DashboardPage';
import { AssistantPage } from './components/AssistantPage';
import { PrivacySafetyPage } from './components/PrivacySafetyPage';
import type { ChatMessage, ModelMetricsResponse, PageId, PredictionResult } from './types';

const EMPTY_FORM: AssessmentFormState = {
  age: '',
  systolicBP: '',
  diastolicBP: '',
  glucose: '',
  bmi: '',
  symptoms: [],
  additionalNote: '',
};

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>('home');
  const [formState, setFormState] = useState<AssessmentFormState>(EMPTY_FORM);
  const [prediction, setPrediction] = useState<PredictionResult | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [pendingAssistantPrompt, setPendingAssistantPrompt] = useState<string | null>(null);
  const [modelMetrics, setModelMetrics] = useState<ModelMetricsResponse | null>(null);
  const [metricsError, setMetricsError] = useState<string | null>(null);
  const [clearedNotice, setClearedNotice] = useState(false);

  const loadModelMetrics = useCallback(async () => {
    setMetricsError(null);
    try {
      const res = await fetch('/api/model-metrics');
      if (!res.ok) {
        throw new Error('Failed to load model metrics');
      }
      const data = (await res.json()) as ModelMetricsResponse;
      setModelMetrics(data);
    } catch {
      setMetricsError('Unable to load live ML evaluation metrics from the server.');
    }
  }, []);

  useEffect(() => {
    void loadModelMetrics();
  }, [loadModelMetrics]);

  const handleClearAllData = () => {
    setFormState(EMPTY_FORM);
    setPrediction(null);
    setMessages([]);
    setPendingAssistantPrompt(null);
    setClearedNotice(true);
    setTimeout(() => setClearedNotice(false), 4000);
    if (currentPage === 'prediction') {
      setCurrentPage('assessment');
    }
  };

  const handleClearFormOnly = () => {
    setFormState(EMPTY_FORM);
    setPrediction(null);
    setClearedNotice(true);
    setTimeout(() => setClearedNotice(false), 4000);
  };

  const handlePredictionComplete = (result: PredictionResult) => {
    setPrediction(result);
    setCurrentPage('prediction');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAskAssistant = (question: string) => {
    setPendingAssistantPrompt(question);
    setCurrentPage('assistant');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasSessionData = Boolean(
    prediction ||
      messages.length > 0 ||
      formState.age ||
      formState.glucose ||
      formState.systolicBP ||
      formState.diastolicBP ||
      formState.bmi ||
      formState.symptoms.length > 0
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Navbar currentPage={currentPage} onNavigate={setCurrentPage} />
      <MedicalBanner onOpenSafety={() => setCurrentPage('safety')} />

      {clearedNotice && (
        <div
          role="status"
          className="bg-[#0B1F3A] text-white text-xs sm:text-sm py-2.5 px-4 text-center"
        >
          Entered health information and session prediction data have been cleared from memory.
        </div>
      )}

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage onNavigate={setCurrentPage} modelMetrics={modelMetrics} />
        )}

        {currentPage === 'assessment' && (
          <AssessmentPage
            formState={formState}
            onChangeForm={setFormState}
            onClearData={handleClearFormOnly}
            onPredictionComplete={handlePredictionComplete}
          />
        )}

        {currentPage === 'prediction' && prediction && (
          <PredictionView
            prediction={prediction}
            onEditInputs={() => setCurrentPage('assessment')}
            onClearData={handleClearAllData}
            onNavigate={setCurrentPage}
            onAskAssistant={handleAskAssistant}
          />
        )}

        {currentPage === 'prediction' && !prediction && (
          <AssessmentPage
            formState={formState}
            onChangeForm={setFormState}
            onClearData={handleClearFormOnly}
            onPredictionComplete={handlePredictionComplete}
          />
        )}

        {currentPage === 'dashboard' && (
          <DashboardPage
            prediction={prediction}
            modelMetrics={modelMetrics}
            metricsError={metricsError}
            onRetryMetrics={() => void loadModelMetrics()}
            onNavigate={setCurrentPage}
            onClearData={handleClearAllData}
          />
        )}

        {currentPage === 'assistant' && (
          <AssistantPage
            messages={messages}
            onAddMessage={(msg) => setMessages((prev) => [...prev, msg])}
            onClearChat={() => setMessages([])}
            prediction={prediction}
            pendingPrompt={pendingAssistantPrompt}
            onConsumePendingPrompt={() => setPendingAssistantPrompt(null)}
          />
        )}

        {currentPage === 'safety' && (
          <PrivacySafetyPage
            modelMetrics={modelMetrics}
            onClearAllData={handleClearAllData}
            hasSessionData={hasSessionData}
          />
        )}
      </main>

      <Footer
        onNavigate={setCurrentPage}
        onClearAllData={handleClearAllData}
        hasSessionData={hasSessionData}
      />
    </div>
  );
}
