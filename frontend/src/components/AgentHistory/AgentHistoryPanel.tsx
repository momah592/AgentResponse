import { useState } from 'react';
import api from '../../services/api';
import ExportReportButton from '../ExportReportButton';
import { AggregatedImprovements } from '../AggregatedImprovements';

export interface EvaluationSummary {
  id: string;
  score: number;
  status: string;
  evaluated_at: string;
}

interface AgentHistoryPanelProps {
  onSelectEvaluation?: (evaluationId: string, agentId?: string) => void;
  onDataLoaded?: (evaluations: EvaluationSummary[], agentId: string) => void;
  initialAgentId?: string;
  initialEvaluations?: EvaluationSummary[];
}

const getScoreStyle = (score: number) => {
  return score >= 7 
    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
    : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
};

const getStatusStyle = (score: number) => {
  return score >= 7 
    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
    : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
};

const getStatusLabel = (score: number) => {
  return score >= 7 ? 'PASSED' : 'FAILED';
};

/**
 * UTC DATE FIX:
 * Backend returns dates without 'Z' suffix, so JS treats them as local time.
 * We append 'Z' to force UTC interpretation, then format for Europe/Dublin.
 */
const getCorrectedDate = (dateStr: string) => {
  if (!dateStr) return new Date();
  const utcFormatted = dateStr.endsWith('Z') || dateStr.includes('+')
    ? dateStr
    : `${dateStr}Z`;
  return new Date(utcFormatted);
};

const formatDateTime = (dateString: string) => {
  return getCorrectedDate(dateString).toLocaleDateString('en-IE', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Dublin',
  });
};

export function AgentHistoryPanel({
  onSelectEvaluation,
  onDataLoaded,
  initialAgentId = '',
  initialEvaluations = [],
}: AgentHistoryPanelProps) {
  const [inputValue, setInputValue] = useState(initialAgentId);
  const [searchedAgentId, setSearchedAgentId] = useState<string | null>(
    initialAgentId || null
  );
  const [evaluations, setEvaluations] = useState<EvaluationSummary[]>(initialEvaluations);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(initialEvaluations.length > 0 || !!initialAgentId);

  const handleSearch = async () => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;

    setLoading(true);
    setError(null);
    setHasSearched(true);
    setSearchedAgentId(trimmed);
    setEvaluations([]);

    try {
      const { data } = await api.get(`/calls/analytics/agent/${trimmed}`);
      const sorted = [...(data.evaluations?.items || [])].sort(
        (a, b) => new Date(b.evaluated_at).getTime() - new Date(a.evaluated_at).getTime()
      );
      setEvaluations(sorted);
      onDataLoaded?.(sorted, trimmed);
    } catch (err: any) {
      if (err?.response?.status === 404) {
        setEvaluations([]);
        onDataLoaded?.([], trimmed);
      } else {
        setError('Failed to load agent history. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <div className="space-y-5">
      {/* Search */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm p-5 transition-colors">
        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">Agent ID</label>
        <div className="flex gap-3">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g. A001"
            className="flex-1 px-4 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-blue focus:border-transparent transition-shadow"
          />
          <button
            onClick={handleSearch}
            disabled={!inputValue.trim() || loading}
            className="bg-brand-blue text-white px-6 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm p-8 transition-colors">
          <div className="space-y-3">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-10 bg-gray-100 dark:bg-gray-800 rounded-lg animate-pulse" style={{ animationDelay: `${i * 100}ms` }} />
            ))}
          </div>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="p-5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-xl transition-colors">
          <p className="text-red-700 dark:text-red-400 text-sm font-medium">{error}</p>
        </div>
      )}

      {/* Empty */}
      {!loading && !error && hasSearched && evaluations.length === 0 && (
        <div className="p-8 text-center bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm transition-colors">
          <p className="text-gray-500 dark:text-gray-400 text-sm">
            No evaluations found for agent <strong>{searchedAgentId}</strong>.
          </p>
        </div>
      )}

      {/* Results */}
      {!loading && !error && evaluations.length > 0 && (
        <>
          {/* History table */}
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden transition-colors">
            <div className="flex justify-between items-center px-5 py-4 border-b border-gray-100 dark:border-gray-800">
              <h2 className="text-base font-bold text-brand-blue">
                Evaluation History — {searchedAgentId}
              </h2>
              {searchedAgentId && <ExportReportButton agentId={searchedAgentId} />}
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-400 dark:text-gray-500 uppercase tracking-widest border-b border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left py-3 px-5 font-medium">Date & Time</th>
                  <th className="text-left py-3 px-5 font-medium">Score</th>
                  <th className="text-left py-3 px-5 font-medium">Status</th>
                  <th className="text-left py-3 px-5 font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {evaluations.map((evaluation) => (
                  <tr
                    key={evaluation.id}
                    className="border-b border-gray-50 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors"
                  >
                    <td className="py-3 px-5 text-gray-600 dark:text-gray-400">{formatDateTime(evaluation.evaluated_at)}</td>
                    <td className="py-3 px-5">
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${getScoreStyle(evaluation.score)}`}>
                        {evaluation.score.toFixed(1)}
                      </span>
                    </td>
                    <td className="py-3 px-5">
                      <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-medium ${getStatusStyle(evaluation.score)}`}>
                        {getStatusLabel(evaluation.score)}
                      </span>
                    </td>
                    <td className="py-3 px-5">
                      <button
                        onClick={() => onSelectEvaluation?.(evaluation.id, searchedAgentId || undefined)}
                        className="px-4 py-1.5 bg-brand-blue text-white rounded-md text-sm font-medium hover:opacity-90 transition-opacity"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Aggregated improvements */}
          {searchedAgentId && (
            <AggregatedImprovements
              agentId={searchedAgentId}
              totalEvaluations={evaluations.length}
            />
          )}
        </>
      )}
    </div>
  );
}