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
import AppShell from './components/AppShell';
import DashboardView from './components/DashboardView';

type ViewType = 'dashboard' | 'upload' | 'history' | 'guardrails' | 'analytics';

function App() {
  const { isLoggedIn, isLoading: authLoading, logout } = useAuth();
  const [isOnSignUp, setIsOnSignUp] = useState(false);
  const [evaluationData, setEvaluationData] = useState<EvaluationResponse | null>(null);
  const [currentView, setCurrentView] = useState<ViewType>('dashboard');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [jobId, setJobId] = useState<string | null>(null);
  const [selectedAgentId, setSelectedAgentId] = useState('A001');
  const [selectedEvaluationData, setSelectedEvaluationData] = useState<EvaluationResponse | null>(null);
  const [agentEvaluations, setAgentEvaluations] = useState<EvaluationSummary[]>([]);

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
      const { data } = await api.get(`/evaluations/evaluations/${evaluationId}`);
      setSelectedEvaluationData(data);
    } catch (err) {
      console.error('Failed to load evaluation:', err);
    }
  };

  const handleBackToHistory = () => {
    setSelectedEvaluationData(null);
  };

  const handleAgentHistoryLoaded = (evaluations: EvaluationSummary[]) => {
    setAgentEvaluations(evaluations);
  };

  // if (!isLoggedIn) {
  //   return isOnSignUp ? (
  //     <SignUpForm
  //       onSignUpSuccess={() => setIsOnSignUp(false)}
  //       onSwitchToLogin={() => setIsOnSignUp(false)}
  //     />
  //   ) : (
  //     <LoginForm
  //       onLoginSuccess={() => {}}
  //       onSwitchToSignUp={() => setIsOnSignUp(true)}
  //     />
  //   );
  // }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <DashboardView />;

      case 'upload':
        return isLoading ? (
          <PipelineStepper jobId={jobId} />
        ) : (
          <>
            <ConversationForm onSubmit={handleFormSubmit} />
            {error && (
              <div className="max-w-2xl mx-auto mt-4">
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg">
                  <div className="flex items-start">
                    <svg className="w-5 h-5 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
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
        );

      case 'history':
        return selectedEvaluationData ? (
          <div className="max-w-4xl mx-auto">
            <EvaluationReport data={selectedEvaluationData} />
            <div className="mt-6 text-center">
              <button
                onClick={handleBackToHistory}
                className="bg-white text-gray-700 border border-gray-200 py-2 px-6 rounded-md hover:bg-gray-50 transition-colors font-medium shadow-sm"
              >
                Back to History
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="bg-white rounded-lg shadow-sm border border-gray-100 p-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Agent ID</label>
              <input
                type="text"
                value={selectedAgentId}
                onChange={(e) => setSelectedAgentId(e.target.value)}
                placeholder="e.g., A001"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-blue"
              />
            </div>
            <AgentHistoryPanel
              agentId={selectedAgentId}
              onSelectEvaluation={handleSelectEvaluation}
              onDataLoaded={handleAgentHistoryLoaded}
            />
            <AnalyticsTrajectory agentId={selectedAgentId} evaluations={agentEvaluations} />
          </div>
        );

      case 'guardrails':
        return (
          <div className="max-w-2xl mx-auto">
            <WeightsConfigPanel />
          </div>
        );

      case 'analytics':
        return (
          <div className="flex items-center justify-center h-64">
            <p className="text-gray-400 text-sm">Analytics coming soon</p>
          </div>
        );
    }
  };

  return (
    <AppShell currentView={currentView} onNavigate={setCurrentView}>
      {evaluationData ? (
        <div className="max-w-4xl mx-auto">
          <EvaluationReport data={evaluationData} />
          <div className="mt-6 text-center">
            <button
              onClick={handleReset}
              className="bg-white text-gray-700 border border-gray-200 py-2 px-6 rounded-md hover:bg-gray-50 transition-colors font-medium shadow-sm"
            >
              Submit Another Conversation
            </button>
          </div>
        </div>
      ) : (
        renderView()
      )}
    </AppShell>
  );
}

export default App;