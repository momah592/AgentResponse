import React, { useState } from 'react';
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

type ViewType = 'dashboard' | 'evaluate' | 'history';

function App() {
  const { isLoggedIn, isLoading: authLoading, logout } = useAuth();
  const [isOnSignUp, setIsOnSignUp] = useState(false);
  const [evaluationData, setEvaluationData] = useState<EvaluationResponse | null>(null);
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [selectedEvaluationData, setSelectedEvaluationData] = useState<EvaluationResponse | null>(null);
  const [agentEvaluations, setAgentEvaluations] = useState<EvaluationSummary[]>([]);
  const [searchedAgentId, setSearchedAgentId] = useState<string>('');

  if (authLoading) {
    return (
      <div className="min-h-screen bg-primary flex items-center justify-center">
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  const handleFormSubmit = async (data: ConversationData) => {
    console.log('Form submitted:', data);
    setIsLoading(true);
    setError(null);

    const newJobId = crypto.randomUUID();
    setJobId(newJobId);

    try {
      const result = await createEvaluation(data, newJobId);
      setEvaluationData(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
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
  };

  const handleSelectEvaluation = async (evaluationId: string) => {
    try {
      const scrollY = window.scrollY;
      const { data } = await api.get(`/evaluations/evaluations/${evaluationId}`);
      setSelectedEvaluationData(data);
      window.scrollTo(0, 0);
      // Store scroll position to restore on back
      (window as any).__historyScrollY = scrollY;
    } catch (err) {
      console.error('Failed to load evaluation:', err);
    }
  };

  const handleBackToHistory = () => {
    setSelectedEvaluationData(null);
    const savedScroll = (window as any).__historyScrollY ?? 0;
    // Wait for the history view to render before restoring scroll
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.scrollTo({ top: savedScroll, behavior: 'instant' as ScrollBehavior });
      });
    });
  };

  const handleAgentHistoryLoaded = (evaluations: EvaluationSummary[], agentId: string) => {
    setAgentEvaluations(evaluations);
    setSearchedAgentId(agentId);
  };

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

  return (
    <div className="min-h-screen bg-primary py-8">
      <div className="max-w-6xl mx-auto px-4 mb-6 flex justify-between items-center">
        <h1 className="text-2xl font-bold" style={{ color: '#255BE3' }}>ConvoGuard</h1>
        <div className="flex gap-2">
          <button
            onClick={() => setShowSettings((s) => !s)}
            className="bg-white text-primary py-2 px-4 rounded-md hover:bg-gray-100 transition-colors font-medium shadow-sm"
          >
            {showSettings ? 'Back' : 'Settings'}
          </button>
          <button
            onClick={logout}
            className="bg-red-500 text-white py-2 px-4 rounded-md hover:bg-red-600 transition-colors font-medium"
          >
            Logout
          </button>
        </div>
      </div>

      {showSettings ? (
        <div className="max-w-2xl mx-auto px-4">
          <WeightsConfigPanel />
        </div>
      ) : (
        <>
          {!evaluationData && (
            <div className="max-w-6xl mx-auto px-4 mb-6">
              <div className="flex gap-4 border-b border-grey-300">
                <button
                  onClick={() => setCurrentView('dashboard')}
                  className={`py-3 px-4 font-medium transition-colors ${
                    currentView === 'dashboard'
                      ? 'text-white border-b-2 border-white'
                      : 'text-grey-400 hover:text-grey-200'
                  }`}
                >
                  Dashboard
                </button>
                <button
                  onClick={() => setCurrentView('evaluate')}
                  className={`py-3 px-4 font-medium transition-colors ${
                    currentView === 'evaluate'
                      ? 'text-white border-b-2 border-white'
                      : 'text-grey-400 hover:text-grey-200'
                  }`}
                >
                  Submit Evaluation
                </button>
                <button
                  onClick={() => setCurrentView('history')}
                  className={`py-3 px-4 font-medium transition-colors ${
                    currentView === 'history'
                      ? 'text-white border-b-2 border-white'
                      : 'text-grey-400 hover:text-grey-200'
                  }`}
                >
                  View Agent History
                </button>
              </div>
            </div>
          )}

          {!evaluationData ? (
            <>
              {currentView === 'dashboard' && <DashboardView />}
              {currentView === 'evaluate' ? (
                <>
                  {isLoading ? (
                    <PipelineStepper jobId={jobId} />
                  ) : (
                    <>
                      <ConversationForm onSubmit={handleFormSubmit} />
                      {error && (
                        <div className="max-w-2xl mx-auto px-4 mt-4">
                          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg">
                            <div className="flex items-start">
                              <svg
                                className="w-5 h-5 mr-2 flex-shrink-0"
                                fill="currentColor"
                                viewBox="0 0 20 20"
                              >
                                <path
                                  fillRule="evenodd"
                                  d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                                  clipRule="evenodd"
                                />
                              </svg>
                              <div>
                                <strong className="font-bold">Error: </strong>
                                <span>{error}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </>
              ) : currentView === 'history' ? (
                <>
                  {selectedEvaluationData ? (
                    <div className="max-w-4xl mx-auto px-4">
                      <EvaluationReport data={selectedEvaluationData} />
                      <div className="mt-6 text-center">
                        <button
                          onClick={handleBackToHistory}
                          className="bg-white text-primary py-2 px-6 rounded-md hover:bg-grey-100 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 transition-colors font-medium shadow-md"
                        >
                          Back to History
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="max-w-6xl mx-auto px-4 space-y-6">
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
                    </div>
                  )}
                </>
              ) : null}
            </>
          ) : (
            <div className="max-w-4xl mx-auto px-4">
              <EvaluationReport data={evaluationData} />
              <div className="mt-6 text-center">
                <button
                  onClick={handleReset}
                  className="bg-white text-primary py-2 px-6 rounded-md hover:bg-grey-100 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 transition-colors font-medium shadow-md"
                >
                  Submit Another Conversation
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default App;