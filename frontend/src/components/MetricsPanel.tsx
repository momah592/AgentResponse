import React from 'react';
import { ResponseQualityMetric, QualityMetric } from '../types';

interface MetricsPanelProps {
  responseQuality: ResponseQualityMetric;
}

// Config for each metric — label and a short description shown below the name
const METRIC_CONFIG = [
  {
    key:         'relevance'   as const,
    label:       'Relevance',
    description: 'Stayed on topic',
    colour:      'blue',
  },
  {
    key:         'clarity'     as const,
    label:       'Clarity',
    description: 'Easy to understand',
    colour:      'purple',
  },
  {
    key:         'conciseness' as const,
    label:       'Conciseness',
    description: 'Efficient wording',
    colour:      'teal',
  },
];

// Tailwind colour map — needed because Tailwind purges dynamic class names
const COLOUR_CLASSES: Record<string, { bar: string; bg: string; border: string }> = {
  blue:   { bar: 'bg-blue-500',   bg: 'bg-blue-50',   border: 'border-blue-100' },
  purple: { bar: 'bg-purple-500', bg: 'bg-purple-50', border: 'border-purple-100' },
  teal:   { bar: 'bg-teal-500',   bg: 'bg-teal-50',   border: 'border-teal-100' },
};

interface MetricCardProps {
  label:       string;
  description: string;
  metric:      QualityMetric;
  colour:      string;
}

const MetricCard: React.FC<MetricCardProps> = ({ label, description, metric, colour }) => {
// ↑ Added <MetricCardProps> generic — fixes ts(7026) error (spec had this untyped)
  const classes = COLOUR_CLASSES[colour];

  return (
    <div className={`flex-1 rounded-xl p-4 border ${classes.bg} ${classes.border}`}>

      {/* Label and score */}
      <div className="flex justify-between items-start mb-1">
        <div>
          <p className="text-sm font-semibold text-gray-700">{label}</p>
          <p className="text-xs text-gray-400">{description}</p>
        </div>
        <span className="text-lg font-bold text-gray-800">
          {metric.score}
          <span className="text-xs text-gray-400">/10</span>
        </span>
      </div>

      {/* Score bar */}
      <div className="h-1.5 bg-white rounded-full overflow-hidden my-2">
        <div
          className={`h-1.5 rounded-full transition-all duration-700 ${classes.bar}`}
          style={{ width: `${metric.score * 10}%` }}
        />
      </div>

      {/* Reason text */}
      <p className="text-xs text-gray-500 mt-1 line-clamp-2">{metric.reason}</p>

    </div>
  );
};

const MetricsPanel: React.FC<MetricsPanelProps> = ({ responseQuality }) => {
// ↑ Added <MetricsPanelProps> generic — fixes ts(7026) error (spec had this untyped
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-6">
      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
        Communication Quality
      </h3>

      {/* Three cards side by side, stack on small screens */}
      <div className="flex flex-col sm:flex-row gap-3">
        {METRIC_CONFIG.map(({ key, label, description, colour }) => (
          <MetricCard
            key={key}
            label={label}
            description={description}
            metric={responseQuality[key]}
            colour={colour}
          />
        ))}
      </div>

      {/* Overall confidence */}
      <p className="text-xs text-gray-400 mt-2 text-right">
        Confidence: {responseQuality.confidence}%
      </p>
    </div>
  );
};

export default MetricsPanel;