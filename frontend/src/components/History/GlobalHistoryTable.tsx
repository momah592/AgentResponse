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
  const showLeft = current > 3;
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
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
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

  const handleSelectStatus = (status: string) => {
    setStatusFilter(status);
    setShowStatusDropdown(false);
  };

  const hasActiveFilters = agentFilter || statusFilter || dateFrom || dateTo;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSearch();
  };

  const textInputClass = "w-full h-10 px-3 border border-gray-200 rounded-lg text-sm text-gray-700 bg-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-brand-blue focus:border-transparent transition-all";
  
  const dateInputClass = "w-full h-10 px-3 border border-gray-200 rounded-lg text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-brand-blue focus:border-transparent transition-all [&::-webkit-calendar-picker-indicator]:opacity-50 [&::-webkit-calendar-picker-indicator]:hover:opacity-100 [&::-webkit-calendar-picker-indicator]:cursor-pointer";

  const windowedPages = getWindowedPages(page, totalPages);

  const getStatusDisplayText = () => {
    if (!statusFilter) return 'All statuses';
    return statusFilter === 'PASSED' ? 'Passed' : 'Failed';
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
        <div className="flex flex-wrap items-end gap-4">

          {/* Agent ID with autocomplete */}
          <div className="flex flex-col min-w-[180px] relative">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Agent ID</label>
            <input
              type="text"
              value={agentFilter}
              onChange={e => handleAgentInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onFocus={() => agentFilter && setShowSuggestions(true)}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
              placeholder="e.g. A001"
              className={textInputClass}
              autoComplete="off"
            />
            {showSuggestions && agentSuggestions.length > 0 && (
              <div className="absolute top-full left-0 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg z-20 overflow-hidden">
                {agentSuggestions.map(a => (
                  <button
                    key={a}
                    onMouseDown={() => handleSelectAgent(a)}
                    className="w-full text-left px-3 py-2.5 text-sm text-gray-700 hover:bg-blue-50 hover:text-brand-blue transition-colors"
                  >
                    {a}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Status - Custom Dropdown */}
          <div className="flex flex-col min-w-[160px] relative">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Status</label>
            <button
              type="button"
              onClick={() => setShowStatusDropdown(!showStatusDropdown)}
              onBlur={() => setTimeout(() => setShowStatusDropdown(false), 150)}
              className="w-full h-10 px-3 pr-10 border border-gray-200 rounded-lg text-sm text-gray-700 bg-white text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-blue focus:border-transparent transition-all relative"
            >
              <span className="flex items-center gap-2">
                {statusFilter && (
                  <span className={`w-2 h-2 rounded-full ${statusFilter === 'PASSED' ? 'bg-green-500' : 'bg-red-500'}`}></span>
                )}
                {getStatusDisplayText()}
              </span>
              <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-gray-400">
                <svg className={`w-4 h-4 transition-transform ${showStatusDropdown ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </div>
            </button>
            {showStatusDropdown && (
              <div className="absolute top-full left-0 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg z-20 overflow-hidden">
                <button
                  type="button"
                  onMouseDown={() => handleSelectStatus('')}
                  className={`w-full text-left px-3 py-2.5 text-sm transition-colors ${
                    statusFilter === '' ? 'bg-blue-50 text-brand-blue font-medium' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  All statuses
                </button>
                <button
                  type="button"
                  onMouseDown={() => handleSelectStatus('PASSED')}
                  className={`w-full text-left px-3 py-2.5 text-sm transition-colors flex items-center gap-2 ${
                    statusFilter === 'PASSED' ? 'bg-blue-50 text-brand-blue font-medium' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  Passed
                </button>
                <button
                  type="button"
                  onMouseDown={() => handleSelectStatus('FAILED')}
                  className={`w-full text-left px-3 py-2.5 text-sm transition-colors flex items-center gap-2 ${
                    statusFilter === 'FAILED' ? 'bg-blue-50 text-brand-blue font-medium' : 'text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full bg-red-500"></span>
                  Failed
                </button>
              </div>
            )}
          </div>

          {/* From date */}
          <div className="flex flex-col min-w-[170px]">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">From date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className={dateInputClass}
            />
          </div>

          {/* To date */}
          <div className="flex flex-col min-w-[170px]">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">To date</label>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={e => setDateTo(e.target.value)}
              className={dateInputClass}
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-2">
            <button
              onClick={handleSearch}
              className="h-10 px-5 bg-brand-blue text-white text-sm font-semibold rounded-lg hover:opacity-90 transition-opacity flex items-center gap-2"
            >
              <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
              </svg>
              Search
            </button>
            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="h-10 px-4 bg-white border border-gray-200 text-gray-600 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Known agents */}
        {agentList.length > 0 && !agentFilter && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-xs text-gray-400 font-medium">Known agents:</span>
              {agentList.map(a => (
                <button
                  key={a}
                  onClick={() => handleSelectAgent(a)}
                  className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full font-medium hover:bg-blue-100 transition-colors border border-blue-100"
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Active filter chips */}
        {hasActiveFilters && (
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex flex-wrap gap-2 items-center">
              <span className="text-xs text-gray-400 font-medium">Active filters:</span>
              {agentFilter && (
                <span className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full font-medium border border-blue-100">
                  Agent: {agentFilter}
                </span>
              )}
              {statusFilter && (
                <span className="text-xs bg-purple-50 text-purple-700 px-2.5 py-1 rounded-full font-medium border border-purple-100">
                  {statusFilter}
                </span>
              )}
              {dateFrom && (
                <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium border border-gray-200">
                  From: {dateFrom}
                </span>
              )}
              {dateTo && (
                <span className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full font-medium border border-gray-200">
                  To: {dateTo}
                </span>
              )}
            </div>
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
                  <tr key={item.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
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
                      <span className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-sm font-semibold ${getScoreStyle(item.score)}`}>
                        {item.score.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-3 py-1 rounded text-xs font-medium ${getStatusStyle(item.score)}`}>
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