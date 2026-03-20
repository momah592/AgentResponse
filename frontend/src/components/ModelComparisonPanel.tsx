import React, { useState } from 'react';
import { ModelComparison, SingleModelResult } from '../types';

interface ModelComparisonPanelProps {
  comparison: ModelComparison;
}

const ModelComparisonPanel: React.FC<ModelComparisonPanelProps> = ({ comparison }) => {
  const [isOpen, setIsOpen] = useState(false);

  // Separate meta_judge from model results
  const { meta_judge: rawMetaJudge, ...modelResults } = comparison;
  const modelNames = Object.keys(modelResults);

  // Guard: if meta_judge is missing or malformed, render nothing
  const meta_judge = rawMetaJudge && typeof rawMetaJudge.final_score === 'number'
    ? rawMetaJudge
    : null;
  if (!meta_judge) return null;

  return (
    <div className="mt-3">

      {/* Toggle button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
      >
        <span>{isOpen ? '▲' : '▼'}</span>
        <span>Model comparison</span>
        {/* Show disagreement warning in toggle if models disagreed */}
        {!meta_judge.agreed && (
          <span className="ml-1 px-1.5 py-0.5 bg-yellow-100 text-yellow-700 rounded text-xs">
            Models disagreed
          </span>
        )}
      </button>

      {/* Expandable comparison panel */}
      {isOpen && (
        <div className="mt-3 space-y-3">

          {/* Side-by-side model results */}
          <div className="grid grid-cols-2 gap-2">
            {modelNames.map(modelName => {
              const result = modelResults[modelName] as SingleModelResult;
              return (
                <div
                  key={modelName}
                  className={`rounded-lg p-3 border text-xs ${
                    result.passed
                      ? 'bg-green-50 border-green-100'
                      : 'bg-red-50 border-red-100'
                  }`}
                >
                  <p className="font-semibold text-gray-600 mb-1">{modelName}</p>
                  <div className="flex items-center gap-1 mb-1">
                    <span>{result.passed ? '✓' : '✗'}</span>
                    <span className="font-medium">{result.score}/10</span>
                  </div>
                  <p className="text-gray-500 line-clamp-2">{result.reason}</p>
                </div>
              );
            })}
          </div>

          {/* Meta-judge verdict */}
          <div className="rounded-lg p-3 bg-gray-50 border border-gray-200 text-xs">
            <p className="font-semibold text-gray-600 mb-1">
              Meta-Judge Final Verdict
              <span className={`ml-2 px-1.5 py-0.5 rounded ${
                meta_judge.agreed
                  ? 'bg-green-100 text-green-700'
                  : 'bg-yellow-100 text-yellow-700'
              }`}>
                {meta_judge.agreed ? 'Models agreed' : 'Resolved disagreement'}
              </span>
            </p>
            <div className="flex items-center gap-1 mb-1">
              <span>{meta_judge.final_passed ? '✓' : '✗'}</span>
              <span className="font-medium">{meta_judge.final_score}/10</span>
              <span className="text-gray-400 ml-1">({meta_judge.confidence}% confidence)</span>
            </div>
            <p className="text-gray-500">{meta_judge.reasoning}</p>
          </div>

        </div>
      )}
    </div>
  );
};

export default ModelComparisonPanel;