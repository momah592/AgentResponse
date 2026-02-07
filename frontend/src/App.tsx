import React from 'react';
import EvaluationReport from './components/EvaluationReport';
import { EvaluationResponse } from './types';

// Mock data allows you to see the UI without a backend response [cite: 1058-1060]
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
  return (
    // Tailwind wrapper for the background [cite: 287-290, 1373-1376]
    <div className="min-h-screen bg-gray-100 py-10">
      <div className="max-w-4xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-gray-900 mb-8 text-center">
          Agent Performance Dashboard
        </h1>

        {/* This is your component being tested [cite: 238-247] */}
        <EvaluationReport data={mockEvaluation} />
      </div>
    </div>
  );
}

export default App;