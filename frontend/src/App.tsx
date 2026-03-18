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


function App() {
  const { isLoggedIn, isLoading: authLoading, logout } = useAuth();
  const [isOnSignUp, setIsOnSignUp] = useState(false); const [evaluationData, setEvaluationData] = useState<EvaluationResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  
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
    
    try {
      const result = await createEvaluation(data);
      setEvaluationData(result);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An error occurred';
      setError(errorMessage);
      console.error('Evaluation error:', err);
    } finally {
      setIsLoading(false);
    }
  };


  const handleReset = () => {
    setEvaluationData(null);
    setError(null);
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
      <div className="max-w-6xl mx-auto px-4 mb-6 flex justify-end">
        <button 
          onClick={() => setShowSettings((s) => !s)}
          className="bg-white text-primary py-2 px-4 rounded-md hover:bg-gray-100 transition-colors font-medium shadow-sm mr-3"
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
      {showSettings ? ( 
        <div className="max-w-2xl mx-auto px-4">
          <WeightsConfigPanel />
        </div>
      ) : !evaluationData ? (
        <>
          {isLoading ? (
            <PipelineStepper /> // ← CHANGED: replaces the inline spinner div
          ) : (
            <>
              <ConversationForm onSubmit={handleFormSubmit} />

              {error && (
                <div className="max-w-2xl mx-auto px-4 mt-4">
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
          )}
        </>
      ) : (
        <div className="max-w-4xl mx-auto px-4">
          <EvaluationReport data={evaluationData} />
          <div className="mt-6 text-center">
            <button
              onClick={handleReset}
              className="bg-white text-primary py-2 px-6 rounded-md hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 transition-colors font-medium shadow-md"
            >
              Submit Another Conversation
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;