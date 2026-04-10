import React, { useState } from 'react';
import { ModelComparison, SingleModelResult } from '../types';

interface ModelComparisonPanelProps {
  comparison: ModelComparison;
  reason?: string;
}

const ModelComparisonPanel: React.FC<ModelComparisonPanelProps> = ({ comparison, reason }) => {
  const { meta_judge: rawMetaJudge, agreement, ...modelResults } = comparison;
  const modelNames = Object.keys(modelResults).filter(
    key => key !== 'meta_judge' && key !== 'agreement'
  );

  const [selectedModel, setSelectedModel] = useState<string | null>(
    modelNames.length > 0 ? modelNames[0] : null
  );

  const meta_judge = rawMetaJudge && typeof rawMetaJudge.final_score === 'number'
    ? rawMetaJudge
    : null;

  if (!meta_judge) {
    return reason ? (
      <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4 border border-gray-100 dark:border-gray-700">
        <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-2">Analysis</p>
        <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{reason}</p>
      </div>
    ) : null;
  }

  const selectedResult = selectedModel 
    ? modelResults[selectedModel] as SingleModelResult 
    : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center">
        <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-2">Select Model</p>
        <div className="flex gap-2">
          {modelNames.map(modelName => {
            const result = modelResults[modelName] as SingleModelResult;
            const isSelected = selectedModel === modelName;
            return (
              <button
                key={modelName}
                onClick={() => setSelectedModel(modelName)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  isSelected
                    ? 'bg-brand-blue text-white shadow-sm'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {modelName}
                <span className={`text-xs ${isSelected ? 'text-white/80' : 'text-gray-500 dark:text-gray-400'}`}>
                  {result.score}/10
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {selectedResult && (
        <div className="bg-gray-50 dark:bg-gray-900/40 rounded-lg p-4 border border-gray-100 dark:border-gray-800">
          <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-2">Analysis from {selectedModel}</p>
          <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{selectedResult.reason}</p>
        </div>
      )}

      {/* Meta-Judge Final Verdict - Adaptive Colors */}
      <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700 bg-white dark:bg-gradient-to-br dark:from-gray-800 dark:to-gray-900 shadow-sm">
        {/* Header */}
        <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between bg-gray-50/50 dark:bg-transparent">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-brand-blue text-white flex items-center justify-center shadow-sm">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <div>
              <p className="text-gray-900 dark:text-white font-semibold text-sm">Meta-Judge Final Verdict</p>
              <p className="text-gray-500 dark:text-gray-400 text-xs">
                {meta_judge.agreed ? 'Models agreed on result' : 'Resolved model disagreement'}
              </p>
            </div>
          </div>
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
            meta_judge.agreed
              ? 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-500/30'
              : 'bg-amber-100 dark:bg-yellow-500/20 text-amber-700 dark:text-yellow-400 border border-amber-200 dark:border-yellow-500/30'
          }`}>
            {meta_judge.agreed ? '✓ Consensus' : '⚖ Arbitrated'}
          </span>
        </div>

        {/* Body */}
        <div className="p-4">
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-none rounded-lg p-3 text-center">
              <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">Result</p>
              <div className={`text-lg font-bold flex items-center justify-center gap-1 ${
                meta_judge.final_passed ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
              }`}>
                {meta_judge.final_passed ? 'Passed' : 'Failed'}
              </div>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-none rounded-lg p-3 text-center">
              <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">Score</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{meta_judge.final_score}<span className="text-gray-400 text-sm">/10</span></p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-none rounded-lg p-3 text-center">
              <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">Confidence</p>
              <p className="text-lg font-bold text-brand-blue">{meta_judge.confidence}%</p>
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-gray-700/30 rounded-lg p-3 border border-gray-100 dark:border-none">
            <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-2">Reasoning</p>
            <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{meta_judge.reasoning}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ModelComparisonPanel;