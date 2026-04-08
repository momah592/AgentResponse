import React from 'react';
import { GuardrailResult } from '../types';
import ModelComparisonPanel from './ModelComparisonPanel';

interface Props {
  name: string;
  gr: GuardrailResult;
  isExpanded: boolean;
  onToggleExpand: () => void;
}

const DISPLAY_NAMES: Record<string, string> = {
  pii_detection: 'PII Detection',
  tone_analysis: 'Tone Analysis',
  completeness_check: 'Completeness',
  accuracy_check: 'Accuracy',
  profanity_check: 'Profanity & Offensive Content',
  brand_voice_check: 'Brand Voice & Compliance',
};

const GuardrailCard: React.FC<Props> = ({ name, gr, isExpanded, onToggleExpand }) => {
  const label = DISPLAY_NAMES[name] ?? name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

  const status = gr.passed ? 'pass' : 'fail';

  const statusConfig = {
    pass: {
      border: 'border-l-green-500',
      bar: 'bg-green-500',
      badge: 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 border-green-200 dark:border-green-800',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      ),
      label: 'Passed',
    },
    fail: {
      border: 'border-l-red-500',
      bar: 'bg-red-500',
      badge: 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800',
      icon: (
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
        </svg>
      ),
      label: 'Failed',
    },
  };

  const config = statusConfig[status];

  const scorePercent = Math.round((gr.score / 10) * 100);

  return (
    <div
      className={`bg-white dark:bg-gray-800 rounded-xl shadow-sm border-l-4 ${config.border} overflow-hidden border border-gray-100 dark:border-gray-700 transition-all duration-300 ${
        isExpanded ? 'col-span-full' : ''
      }`}
    >
      <div className="p-5">
        {/* Header row */}
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-gray-800 dark:text-gray-100">{label}</h3>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium border ${config.badge} flex items-center gap-1`}>
              {config.icon}
              {config.label}
            </span>
          </div>
        </div>

        {/* Score and Confidence bars */}
        <div className={`flex mb-4 ${isExpanded ? 'flex-row gap-3' : 'flex-col gap-3'}`}>
          {/* Score bar */}
          <div className="flex-1 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 border border-gray-100 dark:border-gray-700">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Score</span>
              <span className="text-lg font-bold text-gray-800 dark:text-gray-100">{scorePercent}%</span>
            </div>
            <div className="h-2 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${config.bar}`}
                style={{ width: `${scorePercent}%` }}
              />
            </div>
          </div>

          {/* Confidence bar (if available) */}
          {gr.confidence !== undefined && (
            <div className="flex-1 bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 border border-gray-100 dark:border-gray-700">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide">Confidence</span>
                <span className="text-lg font-bold text-gray-800 dark:text-gray-100">{gr.confidence}%</span>
              </div>
              <div className="h-2 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500 bg-brand-blue"
                  style={{ width: `${gr.confidence}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Low confidence warning */}
        {gr.confidence !== undefined && gr.confidence < 50 && (
          <div className="mb-4 px-3 py-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <p className="text-xs text-yellow-700 dark:text-yellow-400 flex items-center gap-2">
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>Low confidence — consider manual review</span>
            </p>
          </div>
        )}

        {/* Expand/collapse button */}
        <button
          onClick={onToggleExpand}
          className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400 hover:underline"
        >
          <span>{isExpanded ? 'Hide details' : 'Show details'}</span>
          <svg
            className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Expanded content - Model Comparison */}
        {isExpanded && (
          <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
            {gr.model_comparison ? (
              <ModelComparisonPanel comparison={gr.model_comparison} reason={gr.reason} />
            ) : (
              gr.reason && (
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 border border-gray-100 dark:border-gray-700">
                  <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-2">Analysis</p>
                  <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{gr.reason}</p>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default GuardrailCard;