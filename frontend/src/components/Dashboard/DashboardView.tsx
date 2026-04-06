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
  });
}

function getFirstName(username: string): string {
  const parts = username.split(/[_.]/);
  const first = parts[0];
  return first.charAt(0).toUpperCase() + first.slice(1);
}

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
    <div className="max-w-6xl mx-auto space-y-6">

      {/* Greeting header */}
      <div className="mb-2">
        <h1 className="text-4xl font-bold" style={{ color: '#255BE3' }}>
          {greeting}, {firstName}
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2 text-lg">{dateString}</p>
      </div>

      {/* KPI Cards */}
      {statsLoading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 h-24 animate-pulse" />
          ))}
        </div>
      ) : statsError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/20 p-4 flex items-start gap-3">
          <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          <p className="text-sm font-medium text-red-700 dark:text-red-400">{statsError}</p>
        </div>
      ) : stats ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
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
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Top Agents</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide border-b border-gray-100 dark:border-gray-700">
                <th className="px-5 py-3 text-left w-8">#</th>
                <th className="px-5 py-3 text-left">Agent</th>
                <th className="px-5 py-3 text-left">Avg Score</th>
                <th className="px-5 py-3 text-left">Evaluations</th>
              </tr>
            </thead>
            <tbody>
              {topAgents.slice(0, 5).map((agent, idx) => (
                <tr key={agent.agent_id} className="border-b border-gray-50 dark:border-gray-700">
                  <td className="px-5 py-3 text-gray-400 dark:text-gray-500 font-medium">{idx + 1}</td>
                  <td className="px-5 py-3 font-medium text-gray-800 dark:text-gray-200">{agent.agent_id}</td>
                  <td className="px-5 py-3">
                    <span className={`font-bold ${agent.average_score >= 7.5 ? 'text-green-600' : agent.average_score >= 5 ? 'text-yellow-600' : 'text-red-600'}`}>
                      {agent.average_score.toFixed(1)}
                    </span>
                    <span className="text-gray-400 text-xs"> / 10</span>
                  </td>
                  <td className="px-5 py-3 text-gray-500 dark:text-gray-400">{agent.total_evaluations}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Recent Evaluations Table */}
      {stats && stats.recent_evaluations.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 dark:border-gray-700">
            <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Recent Evaluations</h2>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wide border-b border-gray-100 dark:border-gray-700">
                <th className="px-5 py-3 text-left">Date</th>
                <th className="px-5 py-3 text-left">Agent</th>
                <th className="px-5 py-3 text-left">Score</th>
                <th className="px-5 py-3 text-left">Status</th>
                <th className="px-5 py-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent_evaluations.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-gray-50 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
                >
                  <td className="px-5 py-3 text-gray-600 dark:text-gray-400">
                    {new Date(item.evaluated_at).toLocaleDateString('en-IE', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-5 py-3 font-medium text-gray-800 dark:text-gray-200">{item.agent_id}</td>
                  <td className="px-5 py-3 font-bold text-gray-800 dark:text-gray-200">{item.score.toFixed(1)}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                      item.status === 'PASSED'
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                        : item.status === 'WARNING'
                        ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                    }`}>
                      {item.status}
                    </span>
                  </td>
                  <td className="px-5 py-3">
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
      )}

      {/* Empty state */}
      {stats && stats.total_evaluations === 0 && (
        <div className="text-center py-16 text-gray-400 dark:text-gray-500">
          <p className="text-sm">No evaluations yet. Submit your first one to see stats here.</p>
        </div>
      )}

    </div>
  );
}