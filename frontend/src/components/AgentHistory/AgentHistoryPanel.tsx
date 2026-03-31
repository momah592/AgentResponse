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
  onSelectEvaluation?: (evaluationId: string) => void;
  onDataLoaded?: (evaluations: EvaluationSummary[], agentId: string) => void;
  initialAgentId?: string;
  initialEvaluations?: EvaluationSummary[];
}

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
        // Agent exists but no data — treat as empty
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

  const getStatusColor = (status: string) =>
    status.toLowerCase() === 'passed'
      ? 'bg-green-100 text-green-800'
      : 'bg-red-100 text-red-800';

  const getStatusLabel = (status: string) =>
    status.toLowerCase() === 'passed' ? 'Compliant' : 'Non-Compliant';

  return (
    <div className="space-y-4">
      {/* Search bar */}
      <div className="bg-white rounded-lg shadow p-6">
        <label className="block text-sm font-semibold text-grey-700 mb-2">
          Agent ID
        </label>
        <div className="flex gap-3">
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g. A001"
            className="flex-1 px-4 py-2 border border-grey-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleSearch}
            disabled={!inputValue.trim() || loading}
            className="bg-blue-900 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
      </div>

      {/* Results */}
      {loading && (
        <div className="flex items-center justify-center p-8 bg-white rounded-lg shadow">
          <div className="text-grey-600">Loading history...</div>
        </div>
      )}

      {error && !loading && (
        <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700 font-medium">{error}</p>
        </div>
      )}

      {!loading && !error && hasSearched && evaluations.length === 0 && (
        <div className="p-8 text-center bg-white rounded-lg shadow">
          <p className="text-grey-500">
            No evaluations found for agent <strong>{searchedAgentId}</strong>.
          </p>
        </div>
      )}

      {!loading && !error && evaluations.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold" style={{ color: '#255BE3' }}>
              Evaluation History — {searchedAgentId}
            </h2>
            {searchedAgentId && <ExportReportButton agentId={searchedAgentId} />}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-grey-200 bg-grey-50">
                  <th className="text-left py-3 px-4 font-semibold text-grey-700">
                    Date &amp; Time
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-grey-700">
                    Score
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-grey-700">
                    Status
                  </th>
                  <th className="text-left py-3 px-4 font-semibold text-grey-700">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {evaluations.map((evaluation) => (
                  <tr
                    key={evaluation.id}
                    className="border-b border-grey-100 hover:bg-grey-50 transition-colors"
                  >
                    <td className="py-3 px-4 text-grey-900">
                      {formatDateTime(evaluation.evaluated_at)}
                    </td>
                    <td className="py-3 px-4 text-grey-900 font-semibold">
                      {evaluation.score.toFixed(1)} / 10
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-3 py-1 rounded text-sm font-medium ${getStatusColor(
                          evaluation.status
                        )}`}
                      >
                        {getStatusLabel(evaluation.status)}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => onSelectEvaluation?.(evaluation.id)}
                        className="bg-blue-900 text-white px-4 py-2 rounded font-medium hover:bg-blue-800 transition-colors"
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