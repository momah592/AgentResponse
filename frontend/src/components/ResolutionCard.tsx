import React from 'react';
import { ResolutionMetric, EndSentiment } from '../types';

interface ResolutionCardProps {
  resolution: ResolutionMetric;
}

const SENTIMENT_CONFIG: Record<EndSentiment, { color: string; bg: string; border: string; emoji: string; label: string }> = {
  satisfied:  { color: 'text-green-700',  bg: 'bg-green-100',  border: 'border-green-200',  emoji: '😊', label: 'Satisfied'  },
  neutral:    { color: 'text-gray-700',   bg: 'bg-gray-100',   border: 'border-gray-200',   emoji: '😐', label: 'Neutral'    },
  frustrated: { color: 'text-orange-700', bg: 'bg-orange-100', border: 'border-orange-200', emoji: '😤', label: 'Frustrated' },
  escalated:  { color: 'text-red-700',    bg: 'bg-red-100',    border: 'border-red-200',    emoji: '🔺', label: 'Escalated'  },
};

const ResolutionCard: React.FC<ResolutionCardProps> = ({ resolution }) => {
  const sentiment = SENTIMENT_CONFIG[resolution.customer_end_sentiment] ?? SENTIMENT_CONFIG.neutral;
  const passed = resolution.resolution_success;
  const scorePercent = resolution.resolution_score * 10;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 h-full">
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-5">
        Resolution Outcome
      </h3>

      {/* Score Circle and Status */}
      <div className="flex items-center gap-6 mb-6">
        {/* Circular Progress */}
        <div className="relative w-24 h-24 flex-shrink-0">
          <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50" cy="50" r="40"
              fill="none"
              stroke="#E5E7EB"
              strokeWidth="8"
            />
            <circle
              cx="50" cy="50" r="40"
              fill="none"
              stroke={passed ? '#22C55E' : '#EF4444'}
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${scorePercent * 2.51} 251`}
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`text-xl font-bold ${passed ? 'text-green-600' : 'text-red-600'}`}>
              {scorePercent}%
            </span>
          </div>
        </div>

        {/* Status Badge */}
        <div>
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-semibold ${
            passed 
              ? 'bg-green-100 text-green-700 border border-green-200' 
              : 'bg-red-100 text-red-700 border border-red-200'
          }`}>
            <div className={`w-5 h-5 rounded-full flex items-center justify-center ${
              passed ? 'bg-green-500' : 'bg-red-500'
            } text-white`}>
              {passed ? (
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                </svg>
              )}
            </div>
            {passed ? 'Issue Resolved' : 'Unresolved'}
          </div>
          
          {/* Confidence */}
          <p className="text-xs text-gray-400 mt-2">
            Confidence: <span className="font-medium text-gray-600">{resolution.confidence}%</span>
          </p>
        </div>
      </div>

      {/* Issue & Summary */}
      <div className="space-y-3 mb-5">
        <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Initial Issue</p>
          <p className="text-sm text-gray-700">{resolution.initial_issue}</p>
        </div>
        <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
          <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Resolution Summary</p>
          <p className="text-sm text-gray-700">{resolution.resolution_summary}</p>
        </div>
      </div>

      {/* Customer Sentiment */}
      <div className={`flex items-center gap-3 px-4 py-3 rounded-lg border ${sentiment.bg} ${sentiment.border}`}>
        <span className="text-2xl">{sentiment.emoji}</span>
        <div>
          <p className="text-xs text-gray-500">Customer End Sentiment</p>
          <p className={`font-semibold ${sentiment.color}`}>{sentiment.label}</p>
        </div>
      </div>

      {/* Low confidence warning */}
      {resolution.confidence < 50 && (
        <div className="mt-4 px-3 py-2 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center gap-2">
          <svg className="w-4 h-4 text-yellow-600 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className="text-xs text-yellow-700">Low confidence — consider manual review</p>
        </div>
      )}
    </div>
  );
};

export default ResolutionCard;