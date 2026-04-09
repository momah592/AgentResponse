import { useState, useEffect } from 'react';
import { listEvaluations, GlobalEvaluationItem } from '../../services/api';

interface GlobalHistoryTableProps {
  onSelectEvaluation?: (evaluationId: string, agentId?: string) => void;
}

const PAGE_SIZE = 20;

const getScoreStyle = (score: number) => {
  return score >= 7 
    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
    : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
};

const getStatusLabel = (score: number) => {
  return score >= 7 ? 'PASSED' : 'FAILED';
};

const getStatusStyle = (score: number) => {
  return score >= 7 
    ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' 
    : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400';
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
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Dublin',
  });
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

  const textInputClass = "px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-blue focus:border-transparent transition-shadow";
  
  // Notice dark:[color-scheme:dark] and the invert rules for the calendar indicator
  const dateInputClass = "px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-brand-blue focus:border-transparent transition-shadow [&::-webkit-calendar-picker-indicator]:opacity-50 [&::-webkit-calendar-picker-indicator]:hover:opacity-100 [&::-webkit-calendar-picker-indicator]:cursor-pointer dark:[color-scheme:dark] dark:[&::-webkit-calendar-picker-indicator]:invert";

  const windowedPages = getWindowedPages(page, totalPages);

  const statusOptions = [
    { value: '', label: 'All statuses', dot: 'bg-gray-300 dark:bg-gray-600' },
    { value: 'PASSED', label: 'PASSED', dot: 'bg-green-500' },
    { value: 'FAILED', label: 'FAILED', dot: 'bg-red-500' },
  ];

  const selectedStatusOption = statusOptions.find(o => o.value === statusFilter) || statusOptions[0];

  return (
    <div className="flex flex-col gap-4">
      {/* Filters */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm p-4 transition-colors">
        <div className="flex flex-wrap items-end gap-3">
          {/* Agent ID with autocomplete */}
          <div className="flex flex-col gap-1 min-w-0 relative">
            <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Agent ID</label>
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
              <div className="absolute top-full left-0 mt-1 w-48 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-20 overflow-hidden">
                {agentSuggestions.map(a => (
                  <button
                    key={a}
                    onMouseDown={() => handleSelectAgent(a)}
                    className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-brand-blue dark:hover:text-blue-400 transition-colors"
                  >
                    {a}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Status - Custom dropdown */}
          <div className="flex flex-col gap-1 relative">
            <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Status</label>
            <button
              type="button"
              onClick={() => setShowStatusDropdown(!showStatusDropdown)}
              onBlur={() => setTimeout(() => setShowStatusDropdown(false), 150)}
              className={`${textInputClass} pr-8 flex items-center gap-2 min-w-[140px] cursor-pointer`}
            >
              <span className={`w-2 h-2 rounded-full ${selectedStatusOption.dot}`}></span>
              <span>{selectedStatusOption.label}</span>
              <svg
                width="14"
                height="14"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                className={`absolute right-2 text-gray-400 dark:text-gray-500 transition-transform ${showStatusDropdown ? 'rotate-180' : ''}`}
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {showStatusDropdown && (
              <div className="absolute top-full left-0 mt-1 w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-20 overflow-hidden">
                {statusOptions.map(option => (
                  <button
                    key={option.value}
                    onMouseDown={() => handleSelectStatus(option.value)}
                    className={`w-full text-left px-3 py-2 text-sm flex items-center gap-2 transition-colors ${
                      statusFilter === option.value
                        ? 'bg-blue-50 dark:bg-blue-900/30 text-brand-blue dark:text-blue-400'
                        : 'text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${option.dot}`}></span>
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">From date</label>
            <input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className={dateInputClass}
            />
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">To date</label>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={e => setDateTo(e.target.value)}
              className={dateInputClass}
            />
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
              <button 
                onClick={handleClearFilters} 
                className="px-3 py-2 border border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 text-sm font-medium rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Agent chips */}
        {agentList.length > 0 && !agentFilter && (
          <div className="mt-3 pt-3 border-t border-gray-50 dark:border-gray-800">
            <p className="text-xs text-gray-400 dark:text-gray-500 mb-2">Known agents — click to filter:</p>
            <div className="flex flex-wrap gap-1.5">
              {agentList.map(a => (
                <button
                  key={a}
                  onClick={() => handleSelectAgent(a)}
                  className="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-2.5 py-1 rounded-full font-medium hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        )}

        {hasActiveFilters && (
          <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-gray-50 dark:border-gray-800">
            <span className="text-xs text-gray-400 dark:text-gray-500">Active filters:</span>
            {agentFilter && <span className="text-xs bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded-full font-medium">Agent: {agentFilter}</span>}
            {statusFilter && <span className="text-xs bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 px-2 py-0.5 rounded-full font-medium">{statusFilter}</span>}
            {dateFrom && <span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full font-medium">From: {dateFrom}</span>}
            {dateTo && <span className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full font-medium">To: {dateTo}</span>}
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden transition-colors">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-400 dark:text-gray-500">Loading...</div>
        ) : error ? (
          <div className="p-8 text-center text-sm text-red-500 dark:text-red-400">{error}</div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-400 dark:text-gray-500">No evaluations found.</div>
        ) : (
          <>
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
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
                    className="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                  >
                    <td className="px-6 py-4 text-gray-600 dark:text-gray-300">
                      {formatDateTime(item.evaluated_at)}
                    </td>
                    <td className="px-6 py-4 font-semibold text-gray-800 dark:text-gray-200">{item.agent_id}</td>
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

            {/* Pagination */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-gray-100 dark:border-gray-800 text-sm text-gray-500 dark:text-gray-400">
              <span>
                Showing {(page - 1) * PAGE_SIZE + 1} to {Math.min(page * PAGE_SIZE, total)} of {total} results
              </span>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  ‹
                </button>
                {windowedPages.map((p, i) =>
                  p === '...' ? (
                    <span key={`ellipsis-${i}`} className="w-8 h-8 flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm">
                      ...
                    </span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`w-8 h-8 flex items-center justify-center rounded-md text-sm font-medium transition-colors ${
                        p === page
                          ? 'bg-brand-blue text-white border-transparent'
                          : 'border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800'
                      }`}
                    >
                      {p}
                    </button>
                  )
                )}
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="w-8 h-8 flex items-center justify-center rounded-md border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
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