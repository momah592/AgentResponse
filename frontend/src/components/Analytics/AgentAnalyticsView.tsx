import React, { useState } from 'react';
import {
  getAgentAnalytics,
  getAgentGuardrailAverages,
  AgentAnalyticsResponse,
  GuardrailAverageItem,
} from '../../services/api';
import { AnalyticsTrajectory } from '../AgentHistory/AnalyticsTrajectory';
import { GuardrailBarChart } from './GuardrailBarChart';
import { KpiCard } from '../Dashboard/KpiCard';

interface AgentAnalyticsViewProps {
  initialAgentId: string;
  initialData: AgentAnalyticsResponse | null;
  initialGuardrailData: GuardrailAverageItem[];
  onStateChange: (
    agentId: string,
    data: AgentAnalyticsResponse | null,
    guardrailData: GuardrailAverageItem[]
  ) => void;
}

export function AgentAnalyticsView({
  initialAgentId,
  initialData,
  initialGuardrailData,
  onStateChange,
}: AgentAnalyticsViewProps) {
  const [inputValue, setInputValue] = useState(initialAgentId);
  const [agentData, setAgentData] = useState<AgentAnalyticsResponse | null>(initialData);
  const [guardrailData, setGuardrailData] = useState<GuardrailAverageItem[]>(initialGuardrailData);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async () => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    setLoading(true);
    setError(null);
    setAgentData(null);
    setGuardrailData([]);

    try {
      const [analytics, guardrails] = await Promise.all([
        getAgentAnalytics(trimmed),
        getAgentGuardrailAverages(trimmed).catch(() => null),
      ]);
      const newGuardrailData = guardrails?.guardrail_averages ?? [];
      setAgentData(analytics);
      setGuardrailData(newGuardrailData);
      onStateChange(trimmed, analytics, newGuardrailData);
    } catch (err: any) {
      if (err?.response?.status === 404) {
        setError(`No evaluations found for agent "${trimmed}".`);
      } else {
        setError('Failed to load analytics. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      {/* Search bar */}
      <div className="bg-white rounded-lg shadow p-6">
        <label className="block text-sm font-semibold text-grey-700 mb-2">Agent ID</label>
        <div className="flex gap-3">
          <input
            type="text"
            value={inputValue}
            onChange={e => setInputValue(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="e.g. A001"
            className="flex-1 px-4 py-2 border border-grey-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleSearch}
            disabled={loading || !inputValue.trim()}
            className="px-6 py-2 bg-brand-blue text-white rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>

      {agentData && (
        <>
          <div className="grid grid-cols-3 gap-4">
            <KpiCard
              label="Total Evaluations"
              value={agentData.total_evaluations.toString()}
              icon={
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
              }
            />
            <KpiCard
              label="Average Score"
              value={`${agentData.average_score.toFixed(1)} / 10`}
              icon={
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
                </svg>
              }
            />
            <KpiCard
              label="Compliance Rate"
              value={`${Math.round(agentData.compliance_rate * 100)}%`}
              icon={
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              }
            />
          </div>

          <AnalyticsTrajectory
            agentId={agentData.agent_id}
            evaluations={agentData.evaluations.items}
          />

          <GuardrailBarChart data={guardrailData} />
        </>
      )}
    </div>
  );
}