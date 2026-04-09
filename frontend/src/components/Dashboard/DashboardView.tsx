import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { KpiCard } from './KpiCard';
import { getDashboardStats, getTopAgents, DashboardStats, TopAgent } from '../../services/api';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function getFormattedDate(): string {
  return new Date().toLocaleDateString('en-IE', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Europe/Dublin',
  });
}

function getFirstName(username: string): string {
  const parts = username.split(/[_.]/);
  const first = parts[0];
  return first.charAt(0).toUpperCase() + first.slice(1);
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

// SVG icons
const ClipboardIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>
    <rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>
  </svg>
);

const ChartIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="18" y1="20" x2="18" y2="10"/>
    <line x1="12" y1="20" x2="12" y2="4"/>
    <line x1="6" y1="20" x2="6" y2="14"/>
  </svg>
);

const ShieldIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
  </svg>
);

const StarIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
  </svg>
);

export function DashboardView({ onSelectEvaluation }: { onSelectEvaluation?: (id: string, agentId?: string) => void }) {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [topAgents, setTopAgents] = useState<TopAgent[]>([]);
  const [topAgentsLoading, setTopAgentsLoading] = useState(true);

  useEffect(() => {
    getDashboardStats()
      .then(setStats)
      .catch(() => setStatsError('Failed to load dashboard stats. Check that the API is reachable.'))
      .finally(() => setStatsLoading(false));

    getTopAgents()
      .then(setTopAgents)
      .catch(() => {/* top agents unavailable */})
      .finally(() => setTopAgentsLoading(false));
  }, []);

  const greeting = getGreeting();
  const firstName = user ? getFirstName(user.username) : '';
  const dateString = getFormattedDate();

  return (
    <div className="space-y-6">

      {/* Greeting header */}
      <div className="mb-2 animate-fade-up">
        <h1 className="text-4xl font-bold" style={{ color: 'var(--brand-text)' }}>
          {greeting}, {firstName}
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2 text-lg">{dateString}</p>
      </div>

      {/* KPI Cards */}
      {statsLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-900 rounded-lg shadow-sm border border-gray-200 dark:border-gray-800 h-24 animate-pulse transition-colors" />
          ))}
        </div>
      ) : statsError ? (
        <div className="p-6 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-lg transition-colors">
          <p className="text-red-700 dark:text-red-400 font-medium">{statsError}</p>
        </div>
      ) : stats ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 stagger-children">
          <KpiCard
            label="Total Evaluations"
            value={stats.total_evaluations}
            icon={<ClipboardIcon />}
          />
          <KpiCard
            label="Average Score"
            value={stats.total_evaluations === 0 ? '—' : stats.average_score}
            suffix=" / 10"
            icon={<ChartIcon />}
          />
          <KpiCard
            label="Compliance Rate"
            value={stats.total_evaluations === 0 ? '—' : Math.round(stats.compliance_rate * 100)}
            suffix="%"
            icon={<ShieldIcon />}
          />
          <KpiCard
            label="Top Agent"
            value={stats.top_agent_id ?? '—'}
            subtext={stats.top_agent_score ? `Avg ${stats.top_agent_score.toFixed(1)} / 10` : undefined}
            icon={<StarIcon />}
          />
        </div>
      ) : null}

      {/* Top Agents Leaderboard */}
      {!topAgentsLoading && topAgents.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden transition-colors">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Top Agents</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left py-3 px-6 text-xs uppercase text-gray-500 dark:text-gray-400 font-medium tracking-wide w-10">
                    #
                  </th>
                  <th className="text-left py-3 px-6 text-xs uppercase text-gray-500 dark:text-gray-400 font-medium tracking-wide">
                    Agent
                  </th>
                  <th className="text-left py-3 px-6 text-xs uppercase text-gray-500 dark:text-gray-400 font-medium tracking-wide">
                    Avg Score
                  </th>
                  <th className="text-left py-3 px-6 text-xs uppercase text-gray-500 dark:text-gray-400 font-medium tracking-wide">
                    Evaluations
                  </th>
                </tr>
              </thead>
              <tbody>
                {topAgents.slice(0, 5).map((agent, idx) => (
                  <tr key={agent.agent_id} className="border-b border-gray-100 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                    <td className="py-4 px-6 text-sm text-gray-400 dark:text-gray-500 font-medium">{idx + 1}</td>
                    <td className="py-4 px-6 text-sm font-medium text-gray-800 dark:text-gray-200">{agent.agent_id}</td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-sm font-semibold ${getScoreStyle(agent.average_score)}`}>
                        {agent.average_score.toFixed(1)}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-sm text-gray-600 dark:text-gray-400">{agent.total_evaluations}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recent Evaluations Table */}
      {stats && stats.recent_evaluations.length > 0 && (
        <div className="bg-white dark:bg-gray-900 rounded-lg shadow-sm border border-gray-200 dark:border-gray-800 overflow-hidden transition-colors">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800">
            <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Recent Evaluations</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50">
                  <th className="text-left py-3 px-6 text-xs uppercase text-gray-500 dark:text-gray-400 font-medium tracking-wide">
                    Timestamp
                  </th>
                  <th className="text-left py-3 px-6 text-xs uppercase text-gray-500 dark:text-gray-400 font-medium tracking-wide">
                    Agent
                  </th>
                  <th className="text-left py-3 px-6 text-xs uppercase text-gray-500 dark:text-gray-400 font-medium tracking-wide">
                    Score
                  </th>
                  <th className="text-left py-3 px-6 text-xs uppercase text-gray-500 dark:text-gray-400 font-medium tracking-wide">
                    Status
                  </th>
                  <th className="text-left py-3 px-6 text-xs uppercase text-gray-500 dark:text-gray-400 font-medium tracking-wide">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_evaluations.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-gray-100 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors"
                  >
                    <td className="py-4 px-6 text-sm text-gray-600 dark:text-gray-400">
                      {formatDateTime(item.evaluated_at)}
                    </td>
                    <td className="py-4 px-6 text-sm font-medium text-gray-800 dark:text-gray-200">
                      {item.agent_id}
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex items-center justify-center px-3 py-1 rounded-full text-sm font-semibold ${getScoreStyle(item.score)}`}>
                        {item.score.toFixed(1)}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`inline-flex px-3 py-1 rounded text-xs font-medium ${getStatusStyle(item.score)}`}>
                        {getStatusLabel(item.score)}
                      </span>
                    </td>
                    <td className="py-4 px-6">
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
          </div>
        </div>
      )}

      {/* Empty state */}
      {stats && stats.total_evaluations === 0 && (
        <div className="p-8 text-center bg-white dark:bg-gray-900 rounded-lg shadow-sm border border-gray-200 dark:border-gray-800 transition-colors">
          <p className="text-gray-500 dark:text-gray-400">No evaluations yet. Submit your first one to see stats here.</p>
        </div>
      )}

    </div>
  );
}