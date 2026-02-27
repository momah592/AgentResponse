import React from 'react';
import { EvaluationResponse } from '../types';
import ScoreGauge from './ScoreGauge';           // ← NEW
import GuardrailCard from './GuardrailCard';     // ← NEW
import TranscriptViewer from './TranscriptViewer'; // ← NEW
import ProcessingTime from './ProcessingTime';   // ← NEW

interface Props {
  data: EvaluationResponse;
}

const EvaluationReport: React.FC<Props> = ({ data }) => {
  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 space-y-8 border border-gray-100">

      {/* 1. Header: Score & Badge */}
      <div className="flex justify-between items-center border-b pb-6">
        <div>
          <h2 className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Overall Quality</h2>
          <ScoreGauge score={data.overall_score} />
        </div>

        <div className="text-right">
          <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Compliance</p>
          {/* Severity-aware compliance badge */}
          <span className={`px-6 py-2 rounded-full font-bold text-sm tracking-wide ${
            data.compliance_status.includes('PASSED')
              ? 'bg-green-100 text-green-700 border border-green-200'
              : data.compliance_status.toLowerCase().includes('critical')
              ? 'bg-red-100 text-red-700 border border-red-300'
              : data.compliance_status.toLowerCase().includes('major')
              ? 'bg-orange-100 text-orange-700 border border-orange-300'
              : 'bg-yellow-100 text-yellow-700 border border-yellow-300'
          }`}>
            {data.compliance_status}
          </span>
        </div>
      </div>

      {/* 2. Guardrails Section */}
      <section>
        <h3 className="text-lg font-bold text-gray-800 mb-4">Guardrail Checks</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
          {Object.entries(data.guardrails).map(([name, gr]) => (
            <GuardrailCard key={name} name={name} gr={gr} />
          ))}
        </div>
      </section>

      {/* 3. Transcript Viewer (new section) */}
      {data.transcript && (
        <TranscriptViewer transcript={data.transcript} guardrails={data.guardrails} />
      )}

      {/* 4. Processing Time (new section) */}
      {data.processing_time && (
        <ProcessingTime processingTime={data.processing_time} />
      )}

    </div>
  );
};

export default EvaluationReport;