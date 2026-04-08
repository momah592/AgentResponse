import React from 'react';
import { EvaluationResponse } from '../types';

interface Props {
  processingTime: EvaluationResponse['processing_time'];
}

const formatTime = (seconds: number): string => {
  if (!seconds || seconds === 0) return '—';
  if (seconds < 1) return `${Math.round(seconds * 1000)}ms`;
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${mins}m ${secs}s`;
};

const ProcessingTime: React.FC<Props> = ({ processingTime: pt }) => {
  // Don't render if all values are 0 or missing
  if (!pt || (pt.total === 0 && pt.transcription === 0 && pt.evaluation === 0 && pt.redaction === 0)) {
    return null;
  }

  // Calculate "other" time
  const otherTime = Math.max(0, pt.total - pt.transcription - pt.evaluation - pt.redaction);

  const metrics = [
    {
      label: 'Total',
      value: pt.total,
      icon: (
        <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      bg: 'bg-blue-50',
      border: 'border-blue-200',
      iconBg: 'bg-blue-200',
      textColor: 'text-brand-blue',
    },
    {
      label: 'Transcription',
      value: pt.transcription,
      icon: (
        <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
        </svg>
      ),
      bg: 'bg-purple-50',
      border: 'border-purple-200',
      iconBg: 'bg-purple-200',
      textColor: 'text-purple-700',
    },
    {
      label: 'Evaluation',
      value: pt.evaluation,
      icon: (
        <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      bg: 'bg-green-50',
      border: 'border-green-200',
      iconBg: 'bg-green-200',
      textColor: 'text-green-700',
    },
    {
      label: 'Redaction',
      value: pt.redaction,
      icon: (
        <svg className="w-5 h-5 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
      ),
      bg: 'bg-amber-50',
      border: 'border-amber-200',
      iconBg: 'bg-amber-200',
      textColor: 'text-amber-700',
    },
    {
      label: 'Other',
      value: otherTime,
      icon: (
        <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z" />
        </svg>
      ),
      bg: 'bg-gray-50',
      border: 'border-gray-200',
      iconBg: 'bg-gray-200',
      textColor: 'text-gray-700',
    },
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
      <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-4">
        Processing Time
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className={`${metric.bg} ${metric.border} border rounded-lg p-4 text-center`}
          >
            <div className={`w-10 h-10 ${metric.iconBg} rounded-full flex items-center justify-center mx-auto mb-2`}>
              {metric.icon}
            </div>
            <p className="text-xs text-gray-500 mb-1">{metric.label}</p>
            <p className={`text-xl font-bold ${metric.textColor}`}>
              {formatTime(metric.value)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProcessingTime;