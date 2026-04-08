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
  pii_detection:      'PII Detection',
  tone_analysis:      'Tone Analysis',
  completeness_check: 'Completeness',
  completeness:       'Completeness',
  accuracy_check:     'Accuracy',
  accuracy:           'Accuracy',
  profanity_check:    'Profanity & Offensive Content',
  brand_voice_check:  'Brand Voice & Compliance',
  brand_voice:        'Brand Voice & Compliance',
};

const PRIORITY_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };

const priorityStyles = {
  high:   { bar: 'bg-red-500',    badge: 'bg-red-100 text-red-700',    border: 'border-red-200',   bg: 'bg-red-50' },
  medium: { bar: 'bg-amber-400',  badge: 'bg-amber-100 text-amber-700', border: 'border-amber-200', bg: 'bg-amber-50' },
  low:    { bar: 'bg-blue-400',   badge: 'bg-blue-100 text-blue-700',   border: 'border-blue-200',  bg: 'bg-blue-50' },
};

function FrequencyBar({ count, total }: { count: number; total: number }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="flex items-center gap-2 mt-1.5">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-brand-blue rounded-full transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs text-gray-400 w-14 text-right flex-shrink-0">
        {count} of {total} calls
      </span>
    </div>
  );
}

export function AggregatedImprovements({ agentId, totalEvaluations }: Props) {
  const [aggregated, setAggregated] = useState<AggregatedGuardrail[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    if (!agentId) return;
    setLoading(true);
    setError(null);

    // Fetch all evaluation IDs for this agent, then gather suggestions
    api.get(`/calls/analytics/agent/${agentId}`)
      .then(async ({ data }) => {
        const items: { id: string }[] = data?.evaluations?.items ?? [];

        // Fetch full details for each evaluation to get suggestions
        const details = await Promise.allSettled(
          items.map((item) => api.get(`/evaluations/evaluations/${item.id}`).then(r => r.data))
        );

        // Aggregate suggestions by guardrail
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

        // Convert to sorted array — sort by count desc, then priority
        const result: AggregatedGuardrail[] = Object.entries(guardrailMap)
          .map(([guardrail, data]) => {
            const topPriority = data.priorities.sort(
              (a, b) => PRIORITY_ORDER[a] - PRIORITY_ORDER[b]
            )[0] ?? 'low';
            return {
              guardrail,
              count: data.count,
              totalEvaluations: items.length,
              topSuggestion: data.suggestions[data.suggestions.length - 1], // most recent
              topIssue: data.issues[data.issues.length - 1],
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
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 space-y-3">
        <div className="h-4 bg-gray-100 rounded w-48 animate-pulse" />
        {[...Array(3)].map((_, i) => (
          <div key={i} className="h-16 bg-gray-50 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
        <p className="text-sm text-red-500">{error}</p>
      </div>
    );
  }

  if (aggregated.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 text-center">
        <div className="text-green-500 text-2xl mb-2">✓</div>
        <p className="text-sm font-medium text-gray-600">No recurring issues found</p>
        <p className="text-xs text-gray-400 mt-1">This agent has passed all guardrails consistently.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-gray-50 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-gray-800">Recurring Issues</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Patterns across {totalEvaluations} evaluation{totalEvaluations !== 1 ? 's' : ''}
          </p>
        </div>
        <span className="text-xs bg-orange-100 text-orange-700 font-semibold px-2 py-0.5 rounded-full">
          {aggregated.length} area{aggregated.length !== 1 ? 's' : ''} to improve
        </span>
      </div>

      <div className="divide-y divide-gray-50">
        {aggregated.map((item) => {
          const styles = priorityStyles[item.priority];
          const displayName = DISPLAY_NAMES[item.guardrail] ?? item.guardrail.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
          const isExpanded = expanded === item.guardrail;

          return (
            <div key={item.guardrail} className="px-5 py-4">
              <button
                onClick={() => setExpanded(isExpanded ? null : item.guardrail)}
                className="w-full text-left"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-1.5 h-8 rounded-full flex-shrink-0 ${styles.bar}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-800 leading-none">{displayName}</p>
                      <FrequencyBar count={item.count} total={item.totalEvaluations} />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full capitalize ${styles.badge}`}>
                      {item.priority}
                    </span>
                    <svg
                      width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                      className={`text-gray-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`}
                    >
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </div>
                </div>
              </button>

              {isExpanded && (
                <div className={`mt-3 rounded-lg border p-3.5 space-y-2 ${styles.border} ${styles.bg}`}>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Typical issue</p>
                    <p className="text-sm text-gray-700">{item.topIssue}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Suggested improvement</p>
                    <p className="text-sm text-gray-700">{item.topSuggestion}</p>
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