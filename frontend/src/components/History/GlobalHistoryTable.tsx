import { useState, useEffect } from 'react';
import { listEvaluations, GlobalEvaluationItem } from '../../services/api';

interface GlobalHistoryTableProps {
  onSelectEvaluation?: (evaluationId: string, agentId?: string) => void;
}

const PAGE_SIZE = 20;

const getScoreStyle = (score: number) => {
  return score >= 7 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700';
};

const getStatusLabel = (score: number) => {
  return score >= 7 ? 'PASSED' : 'FAILED';
};

const getStatusStyle = (score: number) => {
  return score >= 7 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700';
};

function getWindowedPages(current: number, total: number): (number | '...')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages: (number | '...')[] = [];
  const showLeft  = current > 3;
  const showRight = current < total - 2;
  pages.push(1);
  if (showLeft) pages.push('...');
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) {
    pages.push(p);
  }
  if (showRight) pages.push('...');
  pages.push(total);
  return pages;
}

export function GlobalHistoryTable({ onSelectEvaluation }: GlobalHistoryTableProps) {
  const [items, setItems] = useState<GlobalEvaluationItem[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [agentFilter, setAgentFilter] = useState('');
  const [agentList, setAgentList] = useState<string[]>([]);
  const [agentSuggestions, setAgentSuggestions] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async (currentPage: number, agent: string, status: string, from: string, to: string) => {
    setLoading(true);
    setError(null);
    try {
      const result = await listEvaluations({
        page: currentPage,
        page_size: PAGE_SIZE,
        agent_id: agent || undefined,
        status: status || undefined,
        date_from: from || undefined,
        date_to: to ? `${to}T23:59:59` : undefined,
      });
      setItems(result.items);
      setTotal(result.total);
      setTotalPages(result.total_pages);
      const agents = Array.from(new Set(result.items.map((i: GlobalEvaluationItem) => i.agent_id)));
      setAgentList(prev => Array.from(new Set([...prev, ...agents])));
    } catch {
      setError('Failed to load evaluations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(page, agentFilter, statusFilter, dateFrom, dateTo);
  }, [page]);

  const handleSearch = () => {
    setPage(1);
    setShowSuggestions(false);
    fetchData(1, agentFilter, statusFilter, dateFrom, dateTo);
  };

  const handleClearFilters = () => {
    setAgentFilter('');
    setStatusFilter('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
    fetchData(1, '', '', '', '');
  };

  const handleAgentInput = (val: string) => {
    setAgentFilter(val);
    if (val.trim()) {
      setAgentSuggestions(agentList.filter(a => a.toLowerCase().includes(val.toLowerCase())));
      setShowSuggestions(true);
    } else {
      setShowSuggestions(false);
    }
  };

  const handleSelectAgent = (agent: string) => {
    setAgentFilter(agent);
    setShowSuggestions(false);
    setPage(1);
    fetchData(1, agent, statusFilter, dateFrom, dateTo);
  };

  const hasActiveFilters = agentFilter || statusFilter || dateFrom || dateTo;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  const inputClass = "px-3 py-2 border border-gray-200 rounded-lg text-sm bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-brand-blue focus:border-transparent transition-shadow";

  const windowedPages = getWindowedPages(page, totalPages);

  return (
    <div className="flex flex-col gap-4">
      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
        <div className="flex flex-wrap items-end gap-3">
          {/* Agent ID with autocomplete */}
          <div className="flex flex-col gap-1 min-w-0 relative">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Agent ID</label>
            <input
              type="text"
              value={agentFilter}
              onChange={e => handleAgentInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => agentFilter && setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              placeholder="e.g. A001"
              className={inputClass}
              autoComplete="off"
            />
            {showSuggestions && agentSuggestions.length > 0 && (
              <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-20 overflow-hidden">
                {agentSuggestions.map(a => (
                  <button
                    key={a}
                    onMouseDown={() => handleSelectAgent(a)}
                    className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-blue-50 hover:text-brand-blue transition-colors"
                  >
                    {a}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</label>
            <div className="relative">
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className={`${inputClass} pr-8 appearance-none cursor-pointer`}
              >
                <option value="">All statuses</option>
                <option value="PASSED">PASSED</option>
                <option value="FAILED">FAILED</option>
                <option value="WARNING">WARNING</option>
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-2 flex items-center text-gray-400">
                <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">From date</label>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className={inputClass} />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">To date</label>
            <input type="date" value={dateTo} min={dateFrom || undefined} onChange={e => setDateTo(e.target.value)} className={inputClass} />
          </div>

          <div className="flex gap-2 pb-0.5">
            <button
              onClick={handleSearch}
              className="px-4 py-2 bg-brand-blue text-white text-sm font-medium rounded-lg hover:opacity-90 transition-opacity flex items-center gap-2"
            >
              <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
              Search
            </button>
            {hasActiveFilters && (
              <button onClick={handleClearFilters} className="px-3 py-2 border border-gray-200 text-gray-500 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors">
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Agent list for discovery */}
        {agentList.length > 0 && !agentFilter && (
          <div className="mt-3 pt-3 border-t border-gray-50">
            <p className="text-xs text-gray-400 mb-2">Known agents — click to filter:</p>
            <div className="flex flex-wrap gap-1.5">
              {agentList.map(a => (
                <button
                  key={a}
                  onClick={() => handleSelectAgent(a)}
                  className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full font-medium hover:bg-blue-100 transition-colors"
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        )}

        {hasActiveFilters && (
          <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-gray-50">
            <span className="text-xs text-gray-400">Active filters:</span>
            {agentFilter && <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">Agent: {agentFilter}</span>}
            {statusFilter && <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full font-medium">{statusFilter}</span>}
            {dateFrom && <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-medium">From: {dateFrom}</span>}
            {dateTo && <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-medium">To: {dateTo}</span>}
          </div>
        )}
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
                <tr className="text-xs text-gray-500 uppercase tracking-wide border-b border-gray-200 bg-gray-50">
                  <th className="px-6 py-3 text-left font-medium">Timestamp</th>
                  <th className="px-6 py-3 text-left font-medium">Agent ID</th>
                  <th className="px-6 py-3 text-left font-medium">Score</th>
                  <th className="px-6 py-3 text-left font-medium">Status</th>
                  <th className="px-6 py-3 text-left font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4 text-gray-600">
                      {new Date(item.evaluated_at).toLocaleDateString('en-IE', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        timeZone: 'Europe/Dublin',
                      })}
                    </td>
                    <td className="px-6 py-4 font-semibold text-gray-800">{item.agent_id}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-sm font-semibold ${getScoreStyle(item.score)}`}
                      >
                        {item.score.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex px-3 py-1 rounded text-xs font-medium ${getStatusStyle(item.score)}`}
                      >
                        {getStatusLabel(item.score)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => onSelectEvaluation?.(item.id, item.agent_id)}
                        className="px-4 py-1.5 bg-brand-blue text-white rounded-md text-sm font-medium hover:opacity-90 transition-opacity"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Windowed Pagination */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 text-sm text-gray-500">
              <span>
                Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min(page * PAGE_SIZE, total)} of {total} results
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  ‹
                </button>
                {windowedPages.map((p, i) =>
                  p === '...' ? (
                    <span key={`ellipsis-${i}`} className="w-8 h-8 flex items-center justify-center text-gray-400 text-sm">
                      ...
                    </span>
                  ) : (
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
                  )
                )}
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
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