import { useState, useEffect } from 'react';
import api from '../services/api';

interface RawSuggestion {
  guardrail: string;
  issue: string;
  suggestion: string;
  priority: 'high' | 'medium' | 'low';
}

interface AggregatedGuardrail {
  guardrail: string;
  count: number;
  totalEvaluations: number;
  topSuggestion: string;
  topIssue: string;
  priority: 'high' | 'medium' | 'low';
}

interface Props {
  agentId: string;
  totalEvaluations: number;
}

const DISPLAY_NAMES: Record<string, string> = {
  pii_detection: 'PII Detection',
  tone_analysis: 'Tone Analysis',
  completeness_check: 'Completeness',
  completeness: 'Completeness',
  accuracy_check: 'Accuracy',
  accuracy: 'Accuracy',
  profanity_check: 'Profanity & Offensive Content',
  brand_voice_check: 'Brand Voice & Compliance',
  brand_voice: 'Brand Voice & Compliance',
};

const PRIORITY_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

const priorityConfig = {
  high: {
    bg: 'bg-gradient-to-r from-red-50 to-red-100/50 dark:from-red-950/20 dark:to-red-900/10',
    border: 'border-red-200 dark:border-red-900/50',
    badge: 'bg-red-500 text-white',
    icon: 'bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400',
    bar: 'bg-red-500',
    expandBg: 'bg-red-50 dark:bg-red-950/10',
  },
  medium: {
    bg: 'bg-gradient-to-r from-amber-50 to-amber-100/50 dark:from-amber-950/20 dark:to-amber-900/10',
    border: 'border-amber-200 dark:border-amber-900/50',
    badge: 'bg-amber-500 text-white',
    icon: 'bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400',
    bar: 'bg-amber-500',
    expandBg: 'bg-amber-50 dark:bg-amber-950/10',
  },
  low: {
    bg: 'bg-gradient-to-r from-blue-50 to-blue-100/50 dark:from-blue-950/20 dark:to-blue-900/10',
    border: 'border-blue-200 dark:border-blue-900/50',
    badge: 'bg-blue-500 text-white',
    icon: 'bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400',
    bar: 'bg-blue-500',
    expandBg: 'bg-blue-50 dark:bg-blue-950/10',
  },
};

const priorityIcons = {
  high: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
    </svg>
  ),
  medium: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  low: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
};

export function AggregatedImprovements({ agentId, totalEvaluations }: Props) {
  const [aggregated, setAggregated] = useState<AggregatedGuardrail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    if (!agentId) return;
    setLoading(true);
    setError(null);

    api.get(`/calls/analytics/agent/${agentId}`)
      .then(async ({ data }) => {
        const items: { id: string }[] = data?.evaluations?.items ?? [];

        const details = await Promise.allSettled(
          items.map((item) => api.get(`/evaluations/evaluations/${item.id}`).then(r => r.data))
        );

        const guardrailMap: Record<string, {
          count: number;
          issues: string[];
          suggestions: string[];
          priorities: ('high' | 'medium' | 'low')[];
        }> = {};

        details.forEach(result => {
          if (result.status !== 'fulfilled') return;
          const suggestions: RawSuggestion[] = result.value?.suggestions ?? [];
          suggestions.forEach(s => {
            const key = s.guardrail;
            if (!guardrailMap[key]) {
              guardrailMap[key] = { count: 0, issues: [], suggestions: [], priorities: [] };
            }
            guardrailMap[key].count++;
            guardrailMap[key].issues.push(s.issue);
            guardrailMap[key].suggestions.push(s.suggestion);
            guardrailMap[key].priorities.push(s.priority);
          });
        });

        const result: AggregatedGuardrail[] = Object.entries(guardrailMap)
          .map(([guardrail, mapData]) => {
            const topPriority = mapData.priorities.sort(
              (a, b) => PRIORITY_ORDER[a] - PRIORITY_ORDER[b]
            )[0] ?? 'low';
            return {
              guardrail,
              count: mapData.count,
              totalEvaluations: items.length,
              topSuggestion: mapData.suggestions[mapData.suggestions.length - 1],
              topIssue: mapData.issues[mapData.issues.length - 1],
              priority: topPriority,
            };
          })
          .sort((a, b) => {
            if (b.count !== a.count) return b.count - a.count;
            return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
          });

        setAggregated(result);
      })
      .catch(() => setError('Could not load improvement data.'))
      .finally(() => setLoading(false));
  }, [agentId]);

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-800 animate-pulse"></div>
          <div>
            <div className="h-4 bg-gray-100 dark:bg-gray-800 rounded w-32 animate-pulse"></div>
            <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded w-48 mt-2 animate-pulse"></div>
          </div>
        </div>
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 bg-gray-50 dark:bg-gray-800/50 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm p-6">
        <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm font-medium">{error}</p>
        </div>
      </div>
    );
  }

  if (aggregated.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm p-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center flex-shrink-0">
            <svg className="w-6 h-6 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div>
            <p className="font-semibold text-gray-800 dark:text-gray-100">No Recurring Issues</p>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Consistent performance across {totalEvaluations} evaluations.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden transition-colors">
      {/* Header */}
      <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-amber-600 dark:text-amber-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-800 dark:text-gray-100">Areas for Improvement</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                {aggregated.length} recurring {aggregated.length === 1 ? 'pattern' : 'patterns'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Items */}
      <div className="p-4 space-y-3">
        {aggregated.map((item) => {
          const config = priorityConfig[item.priority];
          const displayName = DISPLAY_NAMES[item.guardrail] ?? item.guardrail.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
          const isExpanded = expanded === item.guardrail;
          const percentage = Math.round((item.count / item.totalEvaluations) * 100);

          return (
            <div
              key={item.guardrail}
              className={`rounded-xl border ${config.border} ${config.bg} overflow-hidden transition-all duration-200`}
            >
              <button
                onClick={() => setExpanded(isExpanded ? null : item.guardrail)}
                className="w-full p-4 text-left"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg ${config.icon} flex items-center justify-center flex-shrink-0`}>
                    {priorityIcons[item.priority]}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <p className="font-semibold text-gray-800 dark:text-gray-100">{displayName}</p>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${config.badge}`}>
                        {item.priority.toUpperCase()}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 bg-white/50 dark:bg-gray-800/50 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${config.bar} transition-all duration-500`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                      <span className="text-xs font-medium text-gray-600 dark:text-gray-400 w-20 text-right">
                        {item.count} / {item.totalEvaluations} calls
                      </span>
                    </div>
                  </div>

                  <svg
                    className={`w-5 h-5 text-gray-400 dark:text-gray-500 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                    fill="none" stroke="currentColor" viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </button>

              {isExpanded && (
                <div className="px-4 pb-4">
                  <div className="ml-0 sm:ml-14 space-y-3">
                    {/* Typical Issue Card */}
                    <div className="bg-white dark:bg-gray-800/60 rounded-lg p-4 border border-gray-100 dark:border-gray-700/50 shadow-sm">
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <svg className="w-3.5 h-3.5 text-red-600 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1">Typical Issue</p>
                          <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed">{item.topIssue}</p>
                        </div>
                      </div>
                    </div>
                    
                    {/* Recommended Action Card */}
                    <div className="bg-white dark:bg-gray-800/60 rounded-lg p-4 border border-gray-100 dark:border-gray-700/50 shadow-sm">
                      <div className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <svg className="w-3.5 h-3.5 text-green-600 dark:text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-1">Recommended Action</p>
                          <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed">{item.topSuggestion}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}