import React from 'react';
import { ResponseQualityMetric, QualityMetric } from '../types';

interface MetricsPanelProps {
  responseQuality: ResponseQualityMetric;
}

const METRIC_CONFIG = [
  {
    key: 'relevance' as const,
    label: 'Relevance',
    description: 'Stayed on topic',
    gradient: 'from-blue-500 to-blue-600',
    bg: 'bg-blue-50',
    border: 'border-blue-100',
    text: 'text-blue-600',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    key: 'clarity' as const,
    label: 'Clarity',
    description: 'Easy to understand',
    gradient: 'from-purple-500 to-purple-600',
    bg: 'bg-purple-50',
    border: 'border-purple-100',
    text: 'text-purple-600',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
      </svg>
    ),
  },
  {
    key: 'conciseness' as const,
    label: 'Conciseness',
    description: 'Efficient wording',
    gradient: 'from-teal-500 to-teal-600',
    bg: 'bg-teal-50',
    border: 'border-teal-100',
    text: 'text-teal-600',
    icon: (
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
];

interface MetricCardProps {
  config: typeof METRIC_CONFIG[0];
  metric: QualityMetric;
}

const MetricCard: React.FC<MetricCardProps> = ({ config, metric }) => {
  const scorePercent = metric.score * 10;

  return (
    <div className={`rounded-xl p-4 border ${config.bg} ${config.border} relative overflow-hidden`}>
      {/* Background decoration */}
      <div className={`absolute top-0 right-0 w-20 h-20 bg-gradient-to-br ${config.gradient} opacity-10 rounded-full -translate-y-1/2 translate-x-1/2`} />
      
      <div className="relative">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className={`p-1.5 rounded-lg ${config.bg} ${config.text}`}>
              {config.icon}
            </div>
            <div>
              <p className="font-semibold text-gray-800">{config.label}</p>
              <p className="text-xs text-gray-400">{config.description}</p>
            </div>
          </div>
          <span className={`text-2xl font-bold ${config.text}`}>
            {metric.score}
            <span className="text-xs text-gray-400 font-normal">/10</span>
          </span>
        </div>

        {/* Progress bar */}
        <div className="h-2 bg-white/70 rounded-full overflow-hidden mb-3">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${config.gradient} transition-all duration-700`}
            style={{ width: `${scorePercent}%` }}
          />
        </div>

        {/* Reason */}
        <p className="text-xs text-gray-600">{metric.reason}</p>
      </div>
    </div>
  );
};

const MetricsPanel: React.FC<MetricsPanelProps> = ({ responseQuality }) => {
  // Calculate average score
  const avgScore = (
    responseQuality.relevance.score +
    responseQuality.clarity.score +
    responseQuality.conciseness.score
  ) / 3;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 h-full">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide">
          Communication Quality
        </h3>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-400">Average:</span>
          <span className="text-lg font-bold text-brand-blue">{avgScore.toFixed(1)}</span>
          <span className="text-xs text-gray-400">/10</span>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="space-y-3">
        {METRIC_CONFIG.map((config) => (
          <MetricCard
            key={config.key}
            config={config}
            metric={responseQuality[config.key]}
          />
        ))}
      </div>

      {/* Confidence Footer */}
      <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
        <span className="text-xs text-gray-400">Model Confidence</span>
        <div className="flex items-center gap-2">
          <div className="w-24 h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full bg-brand-blue transition-all duration-500"
              style={{ width: `${responseQuality.confidence}%` }}
            />
          </div>
          <span className="text-xs font-medium text-gray-600">{responseQuality.confidence}%</span>
        </div>
      </div>
    </div>
  );
};

export default MetricsPanel;