import React, { useState } from 'react';
import { GuardrailResult } from '../types';
import ModelComparisonPanel from './ModelComparisonPanel';

interface Props {
  name: string;
  gr: GuardrailResult;
}

const DISPLAY_NAMES: Record<string, string> = {
  pii_detection: 'PII Detection',
  tone_analysis: 'Tone Analysis',
  completeness_check: 'Completeness',
  accuracy_check: 'Accuracy',
  profanity_check: 'Profanity & Offensive Content',
  brand_voice_check: 'Brand Voice & Compliance',
};

const GuardrailCard: React.FC<Props> = ({ name, gr }) => {
  const [expanded, setExpanded] = useState(false);
  const label = DISPLAY_NAMES[name] ?? name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

  // Determine status
  const status = gr.passed ? 'pass' : gr.score >= 5 ? 'warning' : 'fail';
  
  // Determine confidence level
  const confidenceLevel = gr.confidence !== undefined 
    ? gr.confidence >= 70 ? 'HIGH' : gr.confidence >= 40 ? 'MED' : 'LOW'
    : null;

  // Border and status colors
  const borderColor = status === 'pass' ? 'border-l-green-500' : status === 'warning' ? 'border-l-yellow-500' : 'border-l-red-500';
  const statusBarColor = status === 'pass' ? 'bg-green-500' : status === 'warning' ? 'bg-yellow-500' : 'bg-red-500';
  
  const confidenceBadgeStyles = {
    HIGH: 'bg-green-100 text-green-700',
    MED: 'bg-yellow-100 text-yellow-700',
    LOW: 'bg-red-100 text-red-700',
  };

  // Calculate score percentage (assuming score is out of 10)
  const scorePercent = Math.round((gr.score / 10) * 100);

  return (
    <div className={`self-start bg-white rounded-lg shadow-sm border-l-4 ${borderColor} overflow-hidden`}>
      <div className="p-5">
        {/* Header row */}
        <div className="flex items-start justify-between mb-4">
          <h3 className="font-semibold text-gray-800">{label}</h3>
          {confidenceLevel && (
            <span className={`text-xs px-2 py-1 rounded font-medium ${confidenceBadgeStyles[confidenceLevel]}`}>
              {confidenceLevel}
            </span>
          )}
        </div>

        {/* Score bar */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-500">Score</span>
            <span className="font-semibold text-gray-800">{scorePercent}%</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${statusBarColor}`}
              style={{ width: `${scorePercent}%` }}
            />
          </div>
        </div>

        {/* Confidence bar (if available) */}
        {gr.confidence !== undefined && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-500">Confidence</span>
              <span className="font-semibold text-gray-800">{gr.confidence}%</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500 bg-brand-blue"
                style={{ width: `${gr.confidence}%` }}
              />
            </div>
          </div>
        )}

        {/* Low confidence warning */}
        {gr.confidence !== undefined && gr.confidence < 50 && (
          <div className="mb-4 px-3 py-2 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-xs text-yellow-700 flex items-center gap-2">
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>Low confidence — consider manual review</span>
            </p>
          </div>
        )}

        {/* Expand/collapse button */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center justify-between w-full text-sm text-brand-blue hover:underline"
        >
          <span>{expanded ? 'Hide details' : 'Show details'}</span>
          <svg 
            className={`w-4 h-4 transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`} 
            fill="none" 
            stroke="currentColor" 
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>

        {/* Expanded content */}
        {expanded && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            {gr.reason && (
              <p className="text-sm text-gray-600 leading-relaxed">{gr.reason}</p>
            )}
            
            {/* Model comparison panel */}
            {gr.model_comparison && (
              <div className="mt-4">
                <ModelComparisonPanel comparison={gr.model_comparison} />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default GuardrailCard;