import React from 'react';
import { CustomerContext } from '../types';

interface CustomerContextBannerProps {
  context: CustomerContext;
}

const SENTIMENT_STYLES: Record<string, string> = {
  cooperative: 'bg-green-100 text-green-700',
  neutral:     'bg-gray-100 text-gray-600',
  hostile:     'bg-red-100 text-red-700',
};

const CLARITY_STYLES: Record<string, string> = {
  clear:      'bg-green-100 text-green-700',
  vague:      'bg-yellow-100 text-yellow-700',
  incoherent: 'bg-red-100 text-red-700',
};

export const CustomerContextBanner: React.FC<CustomerContextBannerProps> = ({ context }) => {
  return (
    <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">

      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <p className="font-bold text-gray-800 text-sm">Call Context — Customer Behaviour</p>
        <span className="text-xs font-medium text-blue-500 bg-blue-100 px-2 py-0.5 rounded-full">
          Does not affect agent score
        </span>
      </div>

      {/* Badges */}
      <div className="flex items-center gap-4 mb-3">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-500">Customer sentiment:</span>
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${
            SENTIMENT_STYLES[context.customer_sentiment] ?? 'bg-gray-100 text-gray-600'
          }`}>
            {context.customer_sentiment}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-500">Problem clarity:</span>
          <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${
            CLARITY_STYLES[context.problem_clarity] ?? 'bg-gray-100 text-gray-600'
          }`}>
            {context.problem_clarity}
          </span>
        </div>
      </div>

      {/* Summary */}
      <p className="text-xs text-gray-500 italic leading-relaxed">{context.context_summary}</p>

    </div>
  );
};

export default CustomerContextBanner;