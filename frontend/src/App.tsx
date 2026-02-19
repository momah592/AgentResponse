import React, { useState } from 'react';
import LoginForm from './components/LoginForm';
import SignUpForm from './components/SignUpForm';
import ConversationForm, { ConversationData } from './components/ConversationForm';
import EvaluationReport from './components/EvaluationReport';
import { EvaluationResponse } from './types';

// Mock data allows you to see the UI without a backend response
const mockEvaluation: EvaluationResponse = {
  id: "550e8400-e29b-41d4-a716-446655440000",
  overall_score: 8.5,
  compliance_status: 'PASSED',
  guardrails: [
    { name: "PII Detection", passed: true, details: "No sensitive data found" },
    { name: "Tone Analysis", passed: true, details: "Professional and empathetic" },
    { name: "Completeness", passed: true, details: "All customer questions addressed" }
  ],
  metrics: {
    effectiveness: { accuracy: 9.0, completeness: 8.0 },
    efficiency: { conciseness: 8.5, clarity: 9.0 }
  }
};

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isOnSignUp, setIsOnSignUp] = useState(false);
  const [evaluationData, setEvaluationData] = useState<EvaluationResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = () => {
    setIsLoggedIn(true);
  };

  const handleSignUp = () => {
    setIsLoggedIn(true);
    setIsOnSignUp(false);
  };

  const handleFormSubmit = (data: ConversationData) => {
    console.log('Form submitted:', data);
    
    // Simulate API call
    setIsLoading(true);
    
    setTimeout(() => {
      setEvaluationData(mockEvaluation);
      setIsLoading(false);
    }, 1500);
  };

  const handleReset = () => {
    setEvaluationData(null);
  };

  // Show login/signup if not logged in
  if (!isLoggedIn) {
    return isOnSignUp ? (
      <SignUpForm 
        onSignUpSuccess={handleSignUp}
        onSwitchToLogin={() => setIsOnSignUp(false)}
      />
    ) : (
      <LoginForm 
        onLoginSuccess={handleLogin}
        onSwitchToSignUp={() => setIsOnSignUp(true)}
      />
    );
  }

  // Show main app after login
  return (
    <div className="min-h-screen bg-primary py-8">
      {!evaluationData ? (
        <>
          {isLoading ? (
            <div className="max-w-2xl mx-auto px-4">
              <div className="bg-white rounded-lg shadow-md p-12 text-center">
                <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary mb-4"></div>
                <p className="text-gray-600">Evaluating conversation...</p>
              </div>
            </div>
          ) : (
            <ConversationForm onSubmit={handleFormSubmit} />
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