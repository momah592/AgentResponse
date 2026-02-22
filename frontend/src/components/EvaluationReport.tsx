import React from 'react';
import { EvaluationResponse } from '../types';

interface Props {
  data: EvaluationResponse;
}

const EvaluationReport: React.FC<Props> = ({ data }) => {
  return (
    <div className="bg-white rounded-2xl shadow-xl p-8 space-y-8 border border-gray-100">
      
      {/* 1. Header: Score & Badge */}
      <div className="flex justify-between items-center border-b pb-6">
        <div>
          <h2 className="text-gray-400 text-xs font-bold uppercase tracking-widest">Overall Quality</h2>
          <p className="text-7xl font-black text-blue-600 leading-none">{data.overall_score}</p>
        </div>
        
        <div className="text-right">
          <p className="text-gray-400 text-xs font-bold uppercase tracking-widest mb-2">Compliance</p>
          <span className={`px-6 py-2 rounded-full font-bold text-sm tracking-wide ${
            data.compliance_status.includes('PASSED')
              ? 'bg-green-100 text-green-700 border border-green-200' 
              : 'bg-red-100 text-red-700 border border-red-200'
          }`}>
            {data.compliance_status}
          </span>
        </div>
      </div>

      {/* 2. Guardrails Section */}
      <section>
        <h3 className="text-lg font-bold text-gray-800 mb-4">Guardrail Checks</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(data.guardrails).map(([name, gr]) => (
            <div key={name} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
              <div>
                <p className="font-semibold text-gray-700 capitalize">{name.replace(/_/g, ' ')}</p>
                {gr.reason && <p className="text-xs text-gray-500 mt-1 italic">{gr.reason}</p>}
              </div>
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold text-gray-900">{gr.score}</span>
                <span className={`text-xl font-bold ${gr.passed ? 'text-green-500' : 'text-red-500'}`}>
                  {gr.passed ? '✓' : '✗'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

    </div>
  );
};

export default EvaluationReport;