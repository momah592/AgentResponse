import React from 'react';
import { ResolutionMetric, EndSentiment } from '../types';

interface ResolutionCardProps {
  resolution: ResolutionMetric;
}

const SENTIMENT_CONFIG: Record<EndSentiment, { colour: string; emoji: string; label: string }> = {
  satisfied:  { colour: 'text-green-600 bg-green-50 border-green-200',    emoji: '😊', label: 'Satisfied'  },
  neutral:    { colour: 'text-gray-600 bg-gray-50 border-gray-200',       emoji: '😐', label: 'Neutral'    },
  frustrated: { colour: 'text-orange-600 bg-orange-50 border-orange-200', emoji: '😤', label: 'Frustrated' },
  escalated:  { colour: 'text-red-600 bg-red-50 border-red-200',          emoji: '🔺', label: 'Escalated'  },
};

const ResolutionCard: React.FC<ResolutionCardProps> = ({ resolution }) => {
  const sentiment = SENTIMENT_CONFIG[resolution.customer_end_sentiment] ?? SENTIMENT_CONFIG.neutral;
  const passed = resolution.resolution_success;

  return (
    <div className={`self-start p-4 rounded-xl border transition-all duration-200 ${
      passed ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-200'
    }`}>

      {/* Top row */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-bold text-gray-800 text-sm">Resolution Outcome</p>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full border ${
              passed
                ? 'bg-green-100 text-green-700 border-green-200'
                : 'bg-red-100 text-red-700 border-red-200'
            }`}>
              {passed ? 'Resolved' : 'Unresolved'}
            </span>
          </div>
        </div>

        {/* Score + icon */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={`text-xl font-black ${passed ? 'text-green-600' : 'text-red-600'}`}>
            {resolution.resolution_score}
          </span>
          <span className={`text-lg font-bold ${passed ? 'text-green-500' : 'text-red-500'}`}>
            {passed ? '✓' : '✗'}
          </span>
        </div>
      </div>

      {/* Score bar */}
      <div className="mt-3 h-1.5 bg-gray-200 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            passed ? 'bg-green-500' : resolution.resolution_score >= 5 ? 'bg-orange-400' : 'bg-red-500'
          }`}
          style={{ width: `${resolution.resolution_score * 10}%` }}
        />
      </div>

      {/* Issue and summary*/}
      <div className="mt-3 space-y-1">
        <p className="text-xs text-gray-600">
          <span className="font-medium text-gray-700">Issue: </span>{resolution.initial_issue}
        </p>
        <p className="text-xs text-gray-600">
          <span className="font-medium text-gray-700">Outcome: </span>{resolution.resolution_summary}
        </p>
      </div>

      {/* Sentiment chip — coloured per spec */}
      <div className={`mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium ${sentiment.colour}`}>
        <span>{sentiment.emoji}</span>
        <span>Customer left {sentiment.label}</span>
      </div>

      {/* Low confidence warning */}
      {resolution.confidence < 50 && (
        <p className="text-xs text-yellow-600 mt-2 flex items-center gap-1">
          <span>⚠</span>
          <span>Low confidence ({resolution.confidence}%) — consider manual review</span>
        </p>
      )}

    </div>
  );
};

export default ResolutionCard;