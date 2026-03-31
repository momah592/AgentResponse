import { useState, useEffect } from 'react';
import { listEvaluations, GlobalEvaluationItem } from '../../services/api';

interface GlobalHistoryTableProps {
  onSelectEvaluation?: (evaluationId: string) => void;
}

const PAGE_SIZE = 20;

const getScoreStyle = (score: number) => {
  if (score >= 8.5) return 'bg-green-100 text-green-700';
  if (score >= 7.0) return 'bg-blue-100 text-blue-700';
  if (score >= 5.5) return 'bg-yellow-100 text-yellow-700';
  return 'bg-red-100 text-red-700';
};

const getStatusStyle = (status: string) => {
  if (status === 'PASSED')  return 'border border-green-400 text-green-700 bg-green-50';
  if (status === 'WARNING') return 'border border-yellow-400 text-yellow-700 bg-yellow-50';
  return 'border border-red-300 text-red-600 bg-red-50';
};

export function GlobalHistoryTable({ onSelectEvaluation }: GlobalHistoryTableProps) {
  const [items, setItems] = useState<GlobalEvaluationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [agentFilter, setAgentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async (currentPage: number, agent: string, status: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await listEvaluations({
        page: currentPage,
        page_size: PAGE_SIZE,
        agent_id: agent || undefined,
        status: status || undefined,
      });
      setItems(result.items);
      setTotal(result.total);
      setTotalPages(result.total_pages);
    } catch {
      setError('Failed to load evaluations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(page, agentFilter, statusFilter);
  }, [page]);

  const handleSearch = () => {
    setPage(1);
    fetchData(1, agentFilter, statusFilter);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Filters */}
      <div className="flex items-end gap-3">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-500">Agent ID</label>
          <input
            type="text"
            value={agentFilter}
            onChange={e => setAgentFilter(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Filter by agent..."
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-gray-500">Status</label>
          <div className="relative">
            <select
              value={statusFilter}
              onChange={e => {
                setStatusFilter(e.target.value);
                setPage(1);
                fetchData(1, agentFilter, e.target.value);
              }}
              className="appearance-none px-3 py-2 pr-8 border border-gray-300 rounded-md text-sm bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-brand-blue cursor-pointer"
            >
              <option value="">All statuses</option>
              <option value="PASSED">PASSED</option>
              <option value="FAILED">FAILED</option>
              <option value="WARNING">WARNING</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-gray-400">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
        </div>
        <button
          onClick={handleSearch}
          className="px-4 py-2 bg-brand-blue text-white text-sm font-medium rounded-md hover:opacity-90 transition-opacity"
        >
          Search
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-400">Loading...</div>
        ) : error ? (
          <div className="p-8 text-center text-sm text-red-500">{error}</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-400">No evaluations found.</div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-400 uppercase tracking-widest border-b border-gray-100">
                  <th className="px-6 py-4 text-left font-medium">Date</th>
                  <th className="px-6 py-4 text-left font-medium">Agent ID</th>
                  <th className="px-6 py-4 text-left font-medium">Score</th>
                  <th className="px-6 py-4 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => (
                  <tr
                    key={item.id}
                    onClick={() => onSelectEvaluation?.(item.id)}
                    className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <td className="px-6 py-4 text-gray-500">
                      {new Date(item.evaluated_at).toLocaleDateString('en-IE', {
                        day: 'numeric', month: 'short', year: 'numeric',
                        hour: '2-digit', minute: '2-digit',
                      })}
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-800">{item.agent_id}</td>
                    <td className="px-6 py-4">
                      <span className={`text-xs font-semibold px-3 py-1 rounded-full ${getScoreStyle(item.score)}`}>
                        {item.score.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`text-xs font-medium px-3 py-1 rounded-full ${getStatusStyle(item.status)}`}>
                        {item.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Pagination */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 text-sm text-gray-500">
              <span>
                Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min(page * PAGE_SIZE, total)} of {total} results
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  ‹
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-8 h-8 flex items-center justify-center rounded-md text-sm font-medium transition-colors ${
                      p === page
                        ? 'bg-brand-blue text-white'
                        : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  ›
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}