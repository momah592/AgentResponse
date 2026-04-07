import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import LoginForm from './components/LoginForm';
import SignUpForm from './components/SignUpForm';
import ConversationForm, { ConversationData } from './components/ConversationForm';
import EvaluationReport from './components/EvaluationReport';
import PipelineStepper from './components/PipelineStepper';
import WeightsConfigPanel from './components/Configuration/WeightsConfigPanel';
import { EvaluationResponse } from './types';
import { createEvaluation } from './services/api';
import api from './services/api';
import { AgentHistoryPanel } from './components/AgentHistory/AgentHistoryPanel';
import { AnalyticsTrajectory } from './components/AgentHistory/AnalyticsTrajectory';
import { EvaluationSummary } from './components/AgentHistory/AgentHistoryPanel';
import { DashboardView } from './components/Dashboard/DashboardView';
import { AppShell } from './components/Layout/AppShell';
import { ViewType } from './components/Layout/Sidebar';
import { BatchUploadForm } from './components/BatchUpload/BatchUploadForm';
import { AgentAnalyticsView } from './components/Analytics/AgentAnalyticsView';
import { AgentAnalyticsResponse, GuardrailAverageItem } from './services/api';
import { GlobalHistoryTable } from './components/History/GlobalHistoryTable'; 

function App() {
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const [isOnSignUp, setIsOnSignUp] = useState(false);
  const [evaluationData, setEvaluationData] = useState<EvaluationResponse | null>(null);
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [selectedEvaluationData, setSelectedEvaluationData] = useState<EvaluationResponse | null>(null);
  const [agentEvaluations, setAgentEvaluations] = useState<EvaluationSummary[]>([]);
  const [searchedAgentId, setSearchedAgentId] = useState<string>('');
  const [historyTab, setHistoryTab] = useState<'all' | 'agent'>('all'); 
  const [uploadTab, setUploadTab] = useState<'single' | 'batch'>('single');
  const [analyticsAgentId, setAnalyticsAgentId] = useState('');
  const [analyticsData, setAnalyticsData] = useState<AgentAnalyticsResponse | null>(null);
  const [analyticsGuardrailData, setAnalyticsGuardrailData] = useState<GuardrailAverageItem[]>([]);
  const [submittedAgentId, setSubmittedAgentId] = useState<string>('');
  const [selectedAgentId, setSelectedAgentId] = useState<string>('');
  const mainRef = useRef<HTMLElement>(null);

  /* ---------------------------------------------------------------- */
  /*  WebSocket + pipeline progress (lifted from PipelineStepper)      */
  /* ---------------------------------------------------------------- */
  const wsRef = useRef<WebSocket | null>(null);
  const [completedSteps, setCompletedSteps] = useState<string[]>([]);

  useEffect(() => {
    if (!jobId) {
      // Close any lingering connection when jobId is cleared
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    const wsUrl = `ws://localhost:8000/api/v1/ws/evaluation/${jobId}`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log('[App] WebSocket connected for job:', jobId);
    };

    ws.onmessage = (event) => {
      try {
        const { step, status } = JSON.parse(event.data);
        if (status === 'complete') {
          setCompletedSteps((prev) =>
            prev.includes(step) ? prev : [...prev, step]
          );
        }
      } catch (e) {
        console.warn('[App] Failed to parse WebSocket message:', e);
      }
    };

    ws.onerror = () => {
      console.warn('[App] WebSocket error — falling back to spinner');
    };

    ws.onclose = () => {
      console.log('[App] WebSocket closed');
      wsRef.current = null;
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [jobId]);

  /* ---------------------------------------------------------------- */
  /*  Auth gate                                                        */
  /* ---------------------------------------------------------------- */

  if (authLoading) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center">
        <div className="text-gray-500 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-blue mx-auto mb-4"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return isOnSignUp ? (
      <SignUpForm
        onSignUpSuccess={() => setIsOnSignUp(false)}
        onSwitchToLogin={() => setIsOnSignUp(false)}
      />
    ) : (
      <LoginForm
        onLoginSuccess={() => {}}
        onSwitchToSignUp={() => setIsOnSignUp(true)}
      />
    );
  }

  /* ---------------------------------------------------------------- */
  /*  Handlers                                                         */
  /* ---------------------------------------------------------------- */

  const handleFormSubmit = async (data: ConversationData) => {
    setIsLoading(true);
    setError(null);
    setSubmittedAgentId(data.agent_id);
    setCompletedSteps([]);          // Reset progress for new evaluation
    const newJobId = crypto.randomUUID();
    setJobId(newJobId);
    try {
      const result = await createEvaluation(data, newJobId);
      setEvaluationData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      console.error('Evaluation error:', err);
    } finally {
      setIsLoading(false);
      setJobId(null);
    }
  };

  const handleReset = () => {
    setEvaluationData(null);
    setError(null);
    setJobId(null);
    setCompletedSteps([]);
  };

  const handleSelectEvaluation = async (evaluationId: string, agentId?: string) => {
    try {
      const scrollY = mainRef.current?.scrollTop ?? 0;
      const { data } = await api.get(`/evaluations/evaluations/${evaluationId}`);
      setSelectedEvaluationData(data);
      setSelectedAgentId(agentId || '');
      setCurrentView('history');
      if (mainRef.current) mainRef.current.scrollTop = 0;
      (window as any).__historyScrollY = scrollY;
    } catch (err) {
    console.error('Failed to load evaluation:', err);
  }
};

  const handleBackToHistory = () => {
    setSelectedEvaluationData(null);
    const savedScroll = (window as any).__historyScrollY ?? 0;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (mainRef.current) mainRef.current.scrollTop = savedScroll;
      });
    });
  };

  const handleAgentHistoryLoaded = (evaluations: EvaluationSummary[], agentId: string) => {
    setAgentEvaluations(evaluations);
    setSearchedAgentId(agentId);
  };

  /* ---------------------------------------------------------------- */
  /*  Render                                                           */
  /* ---------------------------------------------------------------- */

  return (
    <AppShell currentView={currentView} onNavigate={setCurrentView} mainRef={mainRef}>
      <>
        {currentView === 'dashboard' && (
          <DashboardView
            onSelectEvaluation={(id, agentId) => {
              handleSelectEvaluation(id, agentId);
              setCurrentView('history');
            }}
          />
        )}

        {currentView === 'upload' && (
          <>
            {!evaluationData && !isLoading && (
              <div className="max-w-2xl mx-auto mb-6">
                <h1 className="text-4xl font-bold text-brand-blue">Upload Conversations</h1>
                <p className="text-gray-500 mt-2 text-lg">Upload audio files to evaluate agent conversation quality</p>
              </div>
            )}
            {evaluationData ? (
              <div className="max-w-4xl mx-auto space-y-6">
                <button
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue hover:text-blue-700 transition-colors"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                  New Evaluation
                </button>
                <EvaluationReport data={evaluationData} evaluationId={evaluationData.id} agentId={submittedAgentId} />
                <div className="text-center">
                  <button
                    onClick={handleReset}
                    className="bg-white text-brand-blue py-2 px-6 rounded-md hover:bg-gray-100 transition-colors font-medium shadow-sm"
                  >
                    Submit Another Conversation
                  </button>
                </div>
              </div>
            ) : isLoading ? (
              <PipelineStepper completedSteps={completedSteps} />
            ) : (
              <>
                {/* Tabs */}
                <div className="max-w-2xl mx-auto">
                  <div className="flex gap-2 border-b border-gray-200 mb-4">
                    {(['single', 'batch'] as const).map(tab => (
                      <button
                        key={tab}
                        onClick={() => setUploadTab(tab)}
                        className={`px-4 py-2 text-sm font-medium capitalize transition-colors ${
                          uploadTab === tab
                            ? 'border-b-2 border-brand-blue text-brand-blue'
                            : 'text-gray-500 hover:text-gray-700'
                        }`}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                </div>

                {uploadTab === 'single' ? (
                  <>
                    <ConversationForm onSubmit={handleFormSubmit} />
                    {error && (
                      <div className="max-w-2xl mx-auto mt-4">
                        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg flex items-start gap-2">
                          <svg className="w-5 h-5 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                          </svg>
                          <div>
                            <strong className="font-bold">Error: </strong>
                            <span>{error}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="max-w-2xl mx-auto">
                    <BatchUploadForm />
                  </div>
                )}
              </>
            )}
          </>
        )}

        {currentView === 'history' && (
          <>
            {!selectedEvaluationData && (
              <div className="max-w-6xl mx-auto mb-6">
                <h1 className="text-4xl font-bold text-brand-blue">Evaluation History</h1>
                <p className="text-gray-500 mt-2 text-lg">View and search past evaluation results</p>
              </div>
            )}
            {selectedEvaluationData ? (
              <div className="max-w-4xl mx-auto space-y-6">
                <EvaluationReport data={selectedEvaluationData} evaluationId={selectedEvaluationData.id} agentId={selectedAgentId} />
                <div className="text-center">
                  <button
                    onClick={handleBackToHistory}
                    className="bg-white text-brand-blue py-2 px-6 rounded-md hover:bg-gray-100 transition-colors font-medium shadow-sm"
                  >
                    Back to History
                  </button>
                </div>
              </div>
            ) : (
              <div className="max-w-6xl mx-auto space-y-6">
                <div className="flex border-b border-gray-200">
                  {(['all', 'agent'] as const).map(tab => (
                    <button
                      key={tab}
                      onClick={() => setHistoryTab(tab)}
                      className={`px-4 py-2 text-sm font-medium capitalize transition-colors ${
                        historyTab === tab
                          ? 'border-b-2 border-brand-blue text-brand-blue'
                          : 'text-gray-500 hover:text-gray-700'
                      }`}
                    >
                      {tab === 'all' ? 'All Evaluations' : 'Agent History'}
                    </button>
                  ))}
                </div>
                {historyTab === 'all' ? (
                  <GlobalHistoryTable onSelectEvaluation={handleSelectEvaluation} />
                ) : (
                  <>
                    <AgentHistoryPanel
                      onSelectEvaluation={handleSelectEvaluation}
                      onDataLoaded={handleAgentHistoryLoaded}
                      initialAgentId={searchedAgentId}
                      initialEvaluations={agentEvaluations}
                    />
                    {agentEvaluations.length > 0 && searchedAgentId && (
                      <AnalyticsTrajectory
                        agentId={searchedAgentId}
                        evaluations={agentEvaluations}
                      />
                    )}
                  </>
                )}
              </div>
            )}
          </>
        )}

        {currentView === 'guardrails' && (
          <div className="max-w-2xl mx-auto">
            <div className="mb-6">
              <h1 className="text-4xl font-bold text-brand-blue">Guardrails Configuration</h1>
              <p className="text-gray-500 mt-2 text-lg">Adjust evaluation weights and compliance thresholds</p>
            </div>
            <WeightsConfigPanel />
          </div>
        )}

        {currentView === 'analytics' && (
          <>
            <div className="max-w-6xl mx-auto mb-6">
              <h1 className="text-4xl font-bold text-brand-blue">Agent Analytics</h1>
              <p className="text-gray-500 mt-2 text-lg">Analyse agent performance and trends</p>
            </div>
            <AgentAnalyticsView
              initialAgentId={analyticsAgentId}
              initialData={analyticsData}
              initialGuardrailData={analyticsGuardrailData}
              onStateChange={(agentId, data, guardrailData) => {
                setAnalyticsAgentId(agentId);
                setAnalyticsData(data);
                setAnalyticsGuardrailData(guardrailData);
              }}
            />
          </>
        )}
      </>
    </AppShell>
  );
}

export default App;