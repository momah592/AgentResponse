import React from 'react';

const stats = [
  {
    label: 'Total Evaluations',
    value: '1,847',
    trend: '+12.5%',
    icon: (
      <svg width="22" height="22" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"
          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
      </svg>
    ),
  },
  {
    label: 'Average Compliance Score',
    value: '87.3%',
    trend: '+3.2%',
    icon: (
      <svg width="22" height="22" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"
          d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    label: 'Flagged Conversations',
    value: '23',
    trend: '+5.4%',
    icon: (
      <svg width="22" height="22" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"
          d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      </svg>
    ),
  },
  {
    label: 'Active Agents',
    value: '42',
    trend: '+8.1%',
    icon: (
      <svg width="22" height="22" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8"
          d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2h-2" />
      </svg>
    ),
  },
];

const recentEvaluations = [
  { id: 'EV-2847', agent: 'AGT-102', score: 94.5, status: 'Compliant', flagged: false },
  { id: 'EV-2846', agent: 'AGT-056', score: 78.2, status: 'Review', flagged: true },
  { id: 'EV-2845', agent: 'AGT-091', score: 91.0, status: 'Compliant', flagged: false },
  { id: 'EV-2844', agent: 'AGT-034', score: 61.4, status: 'Failed', flagged: true },
];

const topAgents = [
  { rank: 1, id: 'AGT-102', score: 93.2 },
  { rank: 2, id: 'AGT-056', score: 89.7 },
  { rank: 3, id: 'AGT-091', score: 87.5 },
];

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
};

const formatDate = () =>
  new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const styles: Record<string, string> = {
    Compliant: 'bg-green-50 text-green-700 border border-green-200',
    Review: 'bg-yellow-50 text-yellow-700 border border-yellow-200',
    Failed: 'bg-red-50 text-red-700 border border-red-200',
  };
  return (
    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${styles[status] ?? ''}`}>
      {status}
    </span>
  );
};

const DashboardView: React.FC = () => {
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Greeting */}
      <div>
        <h1 className="text-3xl font-bold text-brand-blue">{getGreeting()}, Jane</h1>
        <p className="text-gray-400 text-sm mt-1">{formatDate()}</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-start justify-between mb-4">
              <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-brand-blue">
                {stat.icon}
              </div>
              <span className="text-xs font-semibold text-green-600 bg-green-50 px-2 py-0.5 rounded-full">
                ↗ {stat.trend}
              </span>
            </div>
            {/* Stat value  */}
            <p className="text-2xl font-bold text-brand-blue">{stat.value}</p>
            <p className="text-sm text-gray-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent Evaluations */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            {/* Section title */}
            <h2 className="text-base font-bold text-brand-blue">Recent Evaluations</h2>
            <button className="text-sm text-brand-blue hover:underline font-medium">View all</button>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                {['ID', 'Agent', 'Score', 'Status', 'Flagged'].map((h) => (
                  <th key={h} className="text-left text-xs font-semibold text-gray-400 uppercase tracking-wide pb-2 pr-4">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {recentEvaluations.map((ev) => (
                <tr key={ev.id} className="hover:bg-gray-50 transition-colors">
                  <td className="py-3 pr-4 text-gray-600 font-mono text-xs">{ev.id}</td>
                  <td className="py-3 pr-4 text-gray-600 font-mono text-xs">{ev.agent}</td>
                  {/* Score */}
                  <td className="py-3 pr-4 font-semibold text-brand-blue">{ev.score}</td>
                  <td className="py-3 pr-4"><StatusBadge status={ev.status} /></td>
                  <td className="py-3 text-gray-400 text-sm">{ev.flagged ? '⚑' : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Top Agents */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <h2 className="text-base font-bold text-brand-blue mb-4">Top Agents</h2>
          <div className="space-y-3">
            {topAgents.map((agent) => (
              <div key={agent.id} className="flex items-center gap-3">
                <span className="w-6 h-6 rounded-md bg-blue-50 text-brand-blue text-xs font-bold flex items-center justify-center flex-shrink-0">
                  {agent.rank}
                </span>
                <span className="flex-1 text-sm font-medium text-gray-700 font-mono">{agent.id}</span>
                {/* Score */}
                <span className="text-sm font-bold text-gray-900">{agent.score}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;