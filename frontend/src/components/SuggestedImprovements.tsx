import React, { useState } from 'react';

interface Suggestion {
  guardrail: string;
  issue: string;
  suggestion: string;
  priority: 'high' | 'medium' | 'low';
}

interface Props {
  suggestions: Suggestion[];
}

const priorityConfig: Record<Suggestion['priority'], { 
  bg: string; 
  border: string; 
  badge: string; 
  icon: string;
  iconBg: string;
  label: string;
}> = {
  high: {
    bg: 'bg-red-50 dark:bg-red-950/40',
    border: 'border-red-200 dark:border-red-900',
    badge: 'bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800',
    icon: '!',
    iconBg: 'bg-red-500',
    label: 'High Priority',
  },
  medium: {
    bg: 'bg-amber-50 dark:bg-amber-950/40',
    border: 'border-amber-200 dark:border-amber-900',
    badge: 'bg-amber-100 dark:bg-amber-900/50 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800',
    icon: '!',
    iconBg: 'bg-amber-500',
    label: 'Medium Priority',
  },
  low: {
    bg: 'bg-blue-50 dark:bg-blue-950/40',
    border: 'border-blue-200 dark:border-blue-900',
    badge: 'bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800',
    icon: 'i',
    iconBg: 'bg-blue-500',
    label: 'Low Priority',
  },
};

const formatGuardrailName = (name: string) =>
  name.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

export default function SuggestedImprovements({ suggestions }: Props) {
  const [expandedIndices, setExpandedIndices] = useState<Set<number>>(new Set());

  const toggleExpanded = (index: number) => {
    setExpandedIndices(prev => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  if (!suggestions || suggestions.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
        <h3 className="text-sm font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-4">
          Suggested Improvements
        </h3>
        <div className="flex items-center gap-3 p-4 bg-green-50 dark:bg-green-950/40 border border-green-200 dark:border-green-900 rounded-lg">
          <div className="w-8 h-8 rounded-full bg-green-500 text-white flex items-center justify-center flex-shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <p className="text-sm text-green-700 dark:text-green-400 font-medium">
            No improvements needed — all guardrails passed!
          </p>
        </div>
      </div>
    );
  }

  const priorityOrder = { high: 0, medium: 1, low: 2 };
  const sortedSuggestions = [...suggestions].sort(
    (a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]
  );

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide">
          Suggested Improvements
        </h3>
        <span className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full">
          {suggestions.length} {suggestions.length === 1 ? 'suggestion' : 'suggestions'}
        </span>
      </div>

      <div className="space-y-3">
        {sortedSuggestions.map((s, i) => {
          const config = priorityConfig[s.priority];
          const isExpanded = expandedIndices.has(i);

          return (
            <div 
              key={i} 
              className={`rounded-lg border ${config.border} ${config.bg} overflow-hidden`}
            >
              {/* Header */}
              <div className="p-4">
                <div className="flex items-start gap-3">
                  <div className={`w-6 h-6 rounded-full ${config.iconBg} text-white flex items-center justify-center flex-shrink-0 text-xs font-bold`}>
                    {config.icon}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <p className="font-semibold text-gray-800 dark:text-gray-100">
                        {formatGuardrailName(s.guardrail)}
                      </p>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full border flex-shrink-0 ${config.badge}`}>
                        {config.label}
                      </span>
                    </div>

                    {/* Expanded Content */}
                    {isExpanded && (
                      <div className="space-y-3 mb-3">
                        {/* Issue - Updated with bg-white and shadow-sm for light mode */}
                        <div className="bg-white dark:bg-gray-900/50 rounded-lg p-3 border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
                          <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1 font-semibold">Issue</p>
                          <p className="text-sm text-gray-700 dark:text-gray-200">{s.issue}</p>
                        </div>

                        {/* Suggestion - Updated with bg-white and shadow-sm for light mode */}
                        <div className="bg-white dark:bg-gray-900/50 rounded-lg p-3 border border-gray-200 dark:border-gray-700 shadow-sm dark:shadow-none">
                          <p className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1 font-semibold">Recommended Action</p>
                          <p className="text-sm text-gray-700 dark:text-gray-200">{s.suggestion}</p>
                        </div>
                      </div>
                    )}

                    <button
                      onClick={() => toggleExpanded(i)}
                      className="flex items-center gap-1 text-sm text-gray-600 dark:text-gray-400 hover:underline"
                    >
                      <span>{isExpanded ? 'Hide details' : 'Show details'}</span>
                      <svg 
                        className={`w-4 h-4 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} 
                        fill="none" 
                        stroke="currentColor" 
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}