import React from 'react';
import { ResolutionMetric, EndSentiment } from '../types';

interface ResolutionCardProps {
  resolution: ResolutionMetric;
}

// Updated config with explicit dark mode variants
const SENTIMENT_CONFIG: Record<EndSentiment, { color: string; bg: string; border: string; emoji: string; label: string }> = {
  satisfied: { 
    color: 'text-green-700 dark:text-green-400', 
    bg: 'bg-green-100 dark:bg-green-900/30', 
    border: 'border-green-200 dark:border-green-800', 
    emoji: '😊', label: 'Satisfied' 
  },
  neutral: { 
    color: 'text-gray-700 dark:text-gray-300', 
    bg: 'bg-gray-100 dark:bg-gray-700/50', 
    border: 'border-gray-200 dark:border-gray-600', 
    emoji: '😐', label: 'Neutral' 
  },
  frustrated: { 
    color: 'text-orange-700 dark:text-orange-400', 
    bg: 'bg-orange-100 dark:bg-orange-900/30', 
    border: 'border-orange-200 dark:border-orange-800', 
    emoji: '😤', label: 'Frustrated' 
  },
  escalated: { 
    color: 'text-red-700 dark:text-red-400', 
    bg: 'bg-red-100 dark:bg-red-900/30', 
    border: 'border-red-200 dark:border-red-800', 
    emoji: '🔺', label: 'Escalated' 
  },
};

const ResolutionCard: React.FC<ResolutionCardProps> = ({ resolution }) => {
  const sentiment = SENTIMENT_CONFIG[resolution.customer_end_sentiment] ?? SENTIMENT_CONFIG.neutral;
  const passed = resolution.resolution_success;
  const scorePercent = resolution.resolution_score * 10;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 h-full transition-colors">
      <h3 className="text-sm font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-5">
        Resolution Outcome
      </h3>

      {/* Score Circle and Status */}
      <div className="flex items-center gap-6 mb-6">
        <div className="relative w-24 h-24 flex-shrink-0">
          <svg className="w-24 h-24 -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50" cy="50" r="40"
              fill="none"
              stroke="currentColor"
              strokeWidth="8"
              className="text-gray-200 dark:text-gray-700" // Use Tailwind for the track color
            />
            <circle
              cx="50" cy="50" r="40"
              fill="none"
              stroke={passed ? '#22C55E' : '#EF4444'} // Keep these as semantic hex or use CSS variables
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray={`${scorePercent * 2.51} 251`}
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={`text-xl font-bold ${passed ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {scorePercent}%
            </span>
          </div>
        </div>

        {/* Status Badge */}
        <div>
          <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full font-semibold ${
            passed 
              ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800' 
              : 'bg-red-100 dark:bg-red-900/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800'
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
          
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
            Confidence: <span className="font-medium text-gray-600 dark:text-gray-300">{resolution.confidence}%</span>
          </p>
        </div>
      </div>

      {/* Issue & Summary Boxes */}
      <div className="space-y-3 mb-5">
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 border border-gray-100 dark:border-gray-600">
          <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">Initial Issue</p>
          <p className="text-sm text-gray-700 dark:text-gray-300">{resolution.initial_issue}</p>
        </div>
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3 border border-gray-100 dark:border-gray-600">
          <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">Resolution Summary</p>
          <p className="text-sm text-gray-700 dark:text-gray-300">{resolution.resolution_summary}</p>
        </div>
      </div>

      {/* Sentiment Box */}
      <div className={`flex items-center gap-3 px-4 py-3 rounded-lg border transition-colors ${sentiment.bg} ${sentiment.border}`}>
        <span className="text-2xl">{sentiment.emoji}</span>
        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400">Customer End Sentiment</p>
          <p className={`font-semibold ${sentiment.color}`}>{sentiment.label}</p>
        </div>
      </div>

      {/* Warning Box */}
      {resolution.confidence < 50 && (
        <div className="mt-4 px-3 py-2 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800/50 rounded-lg flex items-center gap-2">
          <svg className="w-4 h-4 text-yellow-600 dark:text-yellow-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <p className="text-xs text-yellow-700 dark:text-yellow-400">Low confidence — consider manual review</p>
        </div>
      )}
    </div>
  );
};

export default ResolutionCard;