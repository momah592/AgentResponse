import React, { useState } from 'react';
import { GuardrailResult } from '../types';
import SeverityBadge from './SeverityBadge';
import ModelComparisonPanel from './ModelComparisonPanel';

interface Props {
  name: string;
  gr: GuardrailResult;
}

const GuardrailCard: React.FC<Props> = ({ name, gr }) => {
  const [expanded, setExpanded] = useState(false);
  const label = name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

  return (
    <div className={`self-start p-4 rounded-xl border transition-all duration-200 ${
      gr.passed ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-200'
    }`}>
      {/* Top row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-bold text-gray-800 text-sm">{label}</p>
            <SeverityBadge severity={gr.severity} passed={gr.passed} />
          </div>
          {/* Passed: always show full reason. Failed: show preview when collapsed only */}
          {gr.reason && (gr.passed || !expanded) && (
            <p className={`text-xs text-gray-500 mt-1 italic leading-relaxed ${!gr.passed ? 'line-clamp-2' : ''}`}>
              {gr.reason}
            </p>
          )}
        </div>

        {/* Score + icon */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={`text-xl font-black ${gr.passed ? 'text-green-600' : 'text-red-600'}`}>
            {gr.score}
          </span>
          <span className={`text-lg font-bold ${gr.passed ? 'text-green-500' : 'text-red-500'}`}>
            {gr.passed ? '✓' : '✗'}
          </span>
        </div>
      </div>

      {/* Score bar */}
      <div className="mt-3 h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            gr.passed ? 'bg-green-500' : gr.score >= 5 ? 'bg-orange-400' : 'bg-red-500'
          }`}
          style={{ width: `${(gr.score / 10) * 100}%` }}
        />
      </div>

      {/* Confidence bar */}
      {gr.confidence !== undefined && (
        <>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-600">Confidence</span>
            <span className="text-xs font-bold text-gray-700">{gr.confidence}%</span>
          </div>
          <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="h-1.5 bg-purple-400 rounded-full transition-all duration-500"
              style={{ width: `${gr.confidence}%` }}
            />
          </div>
          {gr.confidence < 50 && (
            <p className="text-xs text-yellow-600 mt-2 flex items-center gap-1">
              <span>⚠</span>
              <span>Low confidence — consider manual review</span>
            </p>
          )}
        </>
      )}

      {/* Expandable details for failures */}
      {!gr.passed && gr.reason && (
        <>
          <button
            onClick={() => setExpanded(!expanded)}
            className="mt-2 text-xs text-gray-500 hover:text-gray-700 underline"
          >
            {expanded ? 'Hide details ▲' : 'Show details ▼'}
          </button>
          {expanded && (
            <div className="mt-2 p-3 bg-white rounded-lg border border-red-100 text-xs text-gray-600 leading-relaxed">
              {gr.reason}

              {/* Per-line violation descriptions */}
              {gr.line_violations && gr.line_violations.length > 0 && (
                <div className="mt-3 space-y-2">
                  <p className="font-semibold text-gray-700">Violation Details:</p>
                  {gr.line_violations.map((v, i) => (
                    <div key={i} className="bg-red-50 border border-red-100 rounded p-2">
                      <p className="font-mono text-gray-700 mb-1">"{v.line_text}"</p>
                      <p className="text-red-600">{v.violation_description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Model comparison panel */}
      {gr.model_comparison && (
        <ModelComparisonPanel comparison={gr.model_comparison} />
      )}
    </div>
  );
};

export default GuardrailCard;