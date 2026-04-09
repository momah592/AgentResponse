import React from 'react';
import { CustomerContext } from '../types';

interface CustomerContextBannerProps {
  context: CustomerContext;
}

const SENTIMENT_CONFIG: Record<string, { bg: string; text: string; icon: string }> = {
  cooperative: { 
    bg: 'bg-green-100 dark:bg-green-900/30', 
    text: 'text-green-700 dark:text-green-400', 
    icon: '😊' 
  },
  neutral: { 
    bg: 'bg-gray-100 dark:bg-gray-700/50', 
    text: 'text-gray-600 dark:text-gray-400', 
    icon: '😐' 
  },
  hostile: { 
    bg: 'bg-red-100 dark:bg-red-900/30', 
    text: 'text-red-700 dark:text-red-400', 
    icon: '😠' 
  },
};

const CLARITY_CONFIG: Record<string, { bg: string; text: string; icon: string }> = {
  clear: { 
    bg: 'bg-green-100 dark:bg-green-900/30', 
    text: 'text-green-700 dark:text-green-400', 
    icon: '✓' 
  },
  vague: { 
    bg: 'bg-yellow-100 dark:bg-yellow-900/30', 
    text: 'text-yellow-700 dark:text-yellow-400', 
    icon: '?' 
  },
  incoherent: { 
    bg: 'bg-red-100 dark:bg-red-900/30', 
    text: 'text-red-700 dark:text-red-400', 
    icon: '✗' 
  },
};

export const CustomerContextBanner: React.FC<CustomerContextBannerProps> = ({ context }) => {
  const sentimentStyle = SENTIMENT_CONFIG[context.customer_sentiment] ?? SENTIMENT_CONFIG.neutral;
  const clarityStyle = CLARITY_CONFIG[context.problem_clarity] ?? CLARITY_CONFIG.vague;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6 transition-colors">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide">
          Call Context
        </h3>
        <span className="text-xs font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-3 py-1 rounded-full border border-blue-100 dark:border-blue-800">
          Does not affect agent score
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 border border-gray-100 dark:border-gray-600">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full ${sentimentStyle.bg} flex items-center justify-center text-lg`}>
              {sentimentStyle.icon}
            </div>
            <div>
              <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide">Customer Sentiment</p>
              <p className={`text-lg font-semibold capitalize ${sentimentStyle.text}`}>
                {context.customer_sentiment}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 border border-gray-100 dark:border-gray-600">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full ${clarityStyle.bg} flex items-center justify-center text-lg font-bold ${clarityStyle.text}`}>
              {clarityStyle.icon}
            </div>
            <div>
              <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide">Problem Clarity</p>
              <p className={`text-lg font-semibold capitalize ${clarityStyle.text}`}>
                {context.problem_clarity}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 border border-gray-100 dark:border-gray-600">
        <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-2">Context Summary</p>
        <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{context.context_summary}</p>
      </div>
    </div>
  );
};


export default CustomerContextBanner;