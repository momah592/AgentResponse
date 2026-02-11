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
            data.compliance_status === 'PASSED' 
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
          {data.guardrails.map((gr, index) => (
            <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl border border-gray-100">
              <div>
                <p className="font-semibold text-gray-700">{gr.name}</p>
                {gr.details && <p className="text-xs text-gray-500 mt-1 italic">{gr.details}</p>}
              </div>
              <span className={`text-xl font-bold ${gr.passed ? 'text-green-500' : 'text-red-500'}`}>
                {gr.passed ? '✓' : '✗'}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Performance Metrics Section */}
      <section>
        <h3 className="text-lg font-bold text-gray-800 mb-4">Performance Metrics</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Effectiveness Box */}
          <div className="bg-blue-50/50 p-5 rounded-2xl border border-blue-100">
            <h4 className="text-blue-700 font-bold text-sm uppercase mb-4 tracking-wider">Effectiveness</h4>
            <div className="space-y-4">
              {Object.entries(data.metrics.effectiveness).map(([key, val]) => (
                <div key={key}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600 capitalize">{key.replace('_', ' ')}</span>
                    <span className="font-bold text-gray-900">{val}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                    <div 
                      className="bg-blue-600 h-1.5 rounded-full transition-all duration-500" 
                      style={{ width: `${(val / 10) * 100}%` }} 
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Efficiency Box */}
          <div className="bg-purple-50/50 p-5 rounded-2xl border border-purple-100">
            <h4 className="text-purple-700 font-bold text-sm uppercase mb-4 tracking-wider">Efficiency</h4>
            <div className="space-y-4">
              {Object.entries(data.metrics.efficiency).map(([key, val]) => (
                <div key={key}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-600 capitalize">{key.replace('_', ' ')}</span>
                    <span className="font-bold text-gray-900">{val}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-1.5 mt-1">
                    <div 
                      className="bg-purple-600 h-1.5 rounded-full transition-all duration-500" 
                      style={{ width: `${(val / 10) * 100}%` }} 
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>
      </section>
    </div>
  );
};

export default EvaluationReport;