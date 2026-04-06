import { useState } from 'react';
import api from '../../services/api';
import ExportReportButton from '../ExportReportButton';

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
  if (score >= 9.0) return 'bg-green-100 text-green-700';
  if (score >= 8.0) return 'bg-blue-100 text-blue-700';
  if (score >= 7.0) return 'bg-yellow-100 text-yellow-700';
  return 'bg-red-100 text-red-700';
};

const getStatusStyle = (status: string) => {
  const s = status.toLowerCase();
  if (s === 'passed') return 'bg-green-100 text-green-700';
  if (s === 'warning') return 'bg-yellow-100 text-yellow-700';
  return 'bg-red-100 text-red-700';
};

const getStatusLabel = (status: string) => {
  const s = status.toLowerCase();
  if (s === 'passed') return 'PASSED';
  if (s === 'warning') return 'Review';
  return 'FAILED';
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
        (a, b) =>
          new Date(b.evaluated_at).getTime() -
          new Date(a.evaluated_at).getTime()
      );

      setEvaluations(sorted);
      onDataLoaded?.(sorted, trimmed);
    } catch (err: any) {
      if (err?.response?.status === 404) {
        setEvaluations([]);
        onDataLoaded?.([], trimmed);
      } else {
        setError('Failed to load agent history. Please try again.');
        console.error(err);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearch();
  };

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IE', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6">
      {/* Search bar */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <label className="block text-xs uppercase text-gray-500 font-medium tracking-wide mb-2">
          Agent ID
        </label>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <svg
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search by Agent ID..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <button
            onClick={handleSearch}
            disabled={!inputValue.trim() || loading}
            className="px-6 py-2 bg-brand-blue text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center p-8 bg-white rounded-lg shadow-sm border border-gray-200">
          <div className="text-gray-500">Loading history...</div>
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700 font-medium">{error}</p>
        </div>
      )}

      {/* Empty state */}
      {!loading && !error && hasSearched && evaluations.length === 0 && (
        <div className="p-8 text-center bg-white rounded-lg shadow-sm border border-gray-200">
          <p className="text-gray-500">
            No evaluations found for agent <strong>{searchedAgentId}</strong>.
          </p>
        </div>
      )}

      {/* Results table */}
      {!loading && !error && evaluations.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
          {/* Header */}
          <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-800">
              Evaluation History — Agent {searchedAgentId}
            </h2>
            {searchedAgentId && <ExportReportButton agentId={searchedAgentId} />}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left py-3 px-6 text-xs uppercase text-gray-500 font-medium tracking-wide">
                    Timestamp
                  </th>
                  <th className="text-left py-3 px-6 text-xs uppercase text-gray-500 font-medium tracking-wide">
                    Score
                  </th>
                  <th className="text-left py-3 px-6 text-xs uppercase text-gray-500 font-medium tracking-wide">
                    Status
                  </th>
                  <th className="text-left py-3 px-6 text-xs uppercase text-gray-500 font-medium tracking-wide">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {evaluations.map((evaluation) => (
                  <tr
                    key={evaluation.id}
                    className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                  >
                    <td className="py-4 px-6 text-sm text-gray-600">
                      {formatDateTime(evaluation.evaluated_at)}
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-sm font-semibold ${getScoreStyle(
                          evaluation.score
                        )}`}
                      >
                        {evaluation.score.toFixed(1)}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span
                        className={`inline-flex px-3 py-1 rounded text-xs font-medium ${getStatusStyle(
                          evaluation.status
                        )}`}
                      >
                        {getStatusLabel(evaluation.status)}
                      </span>
                    </td>
                    <td className="py-4 px-6">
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
        </div>
      )}
    </div>
  );
}