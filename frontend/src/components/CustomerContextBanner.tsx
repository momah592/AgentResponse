import React from 'react';
import { CustomerContext } from '../types';

interface CustomerContextBannerProps {
  context: CustomerContext;
}

const SENTIMENT_CONFIG: Record<string, { bg: string; text: string; icon: string }> = {
  cooperative: { bg: 'bg-green-100', text: 'text-green-700', icon: '😊' },
  neutral:     { bg: 'bg-gray-100', text: 'text-gray-600', icon: '😐' },
  hostile:     { bg: 'bg-red-100', text: 'text-red-700', icon: '😠' },
};

const CLARITY_CONFIG: Record<string, { bg: string; text: string; icon: string }> = {
  clear:      { bg: 'bg-green-100', text: 'text-green-700', icon: '✓' },
  vague:      { bg: 'bg-yellow-100', text: 'text-yellow-700', icon: '?' },
  incoherent: { bg: 'bg-red-100', text: 'text-red-700', icon: '✗' },
};

export const CustomerContextBanner: React.FC<CustomerContextBannerProps> = ({ context }) => {
  const sentimentStyle = SENTIMENT_CONFIG[context.customer_sentiment] ?? SENTIMENT_CONFIG.neutral;
  const clarityStyle = CLARITY_CONFIG[context.problem_clarity] ?? CLARITY_CONFIG.vague;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">
          Call Context
        </h3>
        <span className="text-xs font-medium text-blue-600 bg-blue-50 px-3 py-1 rounded-full border border-blue-100">
          Does not affect agent score
        </span>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        {/* Customer Sentiment */}
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full ${sentimentStyle.bg} flex items-center justify-center text-lg`}>
              {sentimentStyle.icon}
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">Customer Sentiment</p>
              <p className={`text-lg font-semibold capitalize ${sentimentStyle.text}`}>
                {context.customer_sentiment}
              </p>
            </div>
          </div>
        </div>

        {/* Problem Clarity */}
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full ${clarityStyle.bg} flex items-center justify-center text-lg font-bold ${clarityStyle.text}`}>
              {clarityStyle.icon}
            </div>
            <div>
              <p className="text-xs text-gray-400 uppercase tracking-wide">Problem Clarity</p>
              <p className={`text-lg font-semibold capitalize ${clarityStyle.text}`}>
                {context.problem_clarity}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="bg-gray-50 rounded-lg p-4 border border-gray-100">
        <p className="text-xs text-gray-400 uppercase tracking-wide mb-2">Context Summary</p>
        <p className="text-sm text-gray-700 leading-relaxed">{context.context_summary}</p>
      </div>
    </div>
  );
};

export default CustomerContextBanner;