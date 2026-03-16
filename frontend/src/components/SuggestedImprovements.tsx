import React from 'react';

interface Suggestion {
  guardrail: string;
  issue: string;
  suggestion: string;
  priority: 'high' | 'medium' | 'low';
}

interface Props {
  suggestions: Suggestion[];
}

const priorityStyles: Record<Suggestion['priority'], string> = {
  high:   'border-red-400 bg-red-50',
  medium: 'border-amber-400 bg-amber-50',
  low:    'border-blue-400 bg-blue-50',
};

const priorityBadgeStyles: Record<Suggestion['priority'], string> = {
  high:   'bg-red-100 text-red-700',
  medium: 'bg-amber-100 text-amber-700',
  low:    'bg-blue-100 text-blue-700',
};

const formatGuardrailName = (name: string) =>
  name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

export default function SuggestedImprovements({ suggestions }: Props) {
  if (!suggestions || suggestions.length === 0) {
    return (
      <p className="text-sm text-green-600 font-medium">
        No improvements needed — all guardrails passed!
      </p>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
        Suggested Improvements
      </h3>

      <ul className="space-y-3">
        {suggestions.map((s, i) => (
          <li key={i} className={`border-l-4 rounded p-3 ${priorityStyles[s.priority]}`}>

            {/* Guardrail name + priority badge */}
            <div className="flex justify-between items-center mb-1">
              <p className="text-sm font-bold text-gray-700">
                {formatGuardrailName(s.guardrail)}
              </p>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${priorityBadgeStyles[s.priority]}`}>
                {s.priority.charAt(0).toUpperCase() + s.priority.slice(1)}
              </span>
            </div>

            {/* What went wrong */}
            <p className="text-xs text-gray-500 mb-1">{s.issue}</p>

            {/* Actionable suggestion */}
            <p className="text-sm text-gray-700">{s.suggestion}</p>

          </li>
        ))}
      </ul>
    </div>
  );
}