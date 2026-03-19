import { useState, useEffect } from 'react';
import api from '../../services/api';

export interface EvaluationSummary {
  id: string;
  score: number;
  status: string;
  evaluated_at: string;
}

interface AgentHistoryPanelProps {
  agentId: string;
  onSelectEvaluation?: (evaluationId: string) => void;
  onDataLoaded?: (evaluations: EvaluationSummary[]) => void;
}

export function AgentHistoryPanel({
  agentId,
  onSelectEvaluation,
  onDataLoaded,
}: AgentHistoryPanelProps) {
  const [evaluations, setEvaluations] = useState<EvaluationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!agentId.trim()) {
      setEvaluations([]);
      setLoading(false);
      setError(null);
      return;
    }

    const fetchHistory = async () => {
      try {
        setLoading(true);
        setError(null);
        const { data } = await api.get(`/calls/analytics/agent/${agentId}`);

        // Sort by evaluated_at, newest first
        const sorted = [...(data.evaluations || [])].sort(
          (a, b) =>
            new Date(b.evaluated_at).getTime() -
            new Date(a.evaluated_at).getTime()
        );

        setEvaluations(sorted);
        onDataLoaded?.(sorted);
      } catch (err) {
        setError('Failed to load agent history.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, [agentId]);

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

  const getStatusColor = (status: string) => {
    return status.toLowerCase() === 'passed'
      ? 'bg-green-100 text-green-800'
      : 'bg-red-100 text-red-800';
  };

  const getStatusLabel = (status: string) => {
    return status.toLowerCase() === 'passed' ? 'Compliant' : 'Non-Compliant';
  };

  if (!agentId.trim()) {
    return (
      <div className="p-8 text-center text-grey-500">
        <p>Enter an agent ID above to view evaluation history.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-grey-600">Loading history...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-lg">
        <p className="text-red-700 font-medium">Error: {error}</p>
      </div>
    );
  }

  if (evaluations.length === 0) {
    return (
      <div className="p-8 text-center text-grey-500">
        <p>No evaluations found for agent {agentId}.</p>
      </div>
    );
  }

  return (
    <div className="p-6 bg-white rounded-lg shadow">
     <h2 className="text-2xl font-bold mb-6" style={{ color: '#255BE3' }}>Evaluation History</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-grey-200 bg-grey-50">
              <th className="text-left py-3 px-4 font-semibold text-grey-700">
                Date & Time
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
                className="border-b border-grey-100 hover:bg-grey-50 transition-colours"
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
                    className="bg-blue-900 text-white px-4 py-2 rounded font-medium hover:bg-blue-800 transition-colours"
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
  );
}