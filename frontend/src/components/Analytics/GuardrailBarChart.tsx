import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { GuardrailAverageItem } from '../../services/api';

const DISPLAY_NAMES: Record<string, string> = {
  pii_detection: 'PII Detection',
  tone_analysis: 'Tone Analysis',
  completeness: 'Completeness',
  accuracy: 'Accuracy',
  profanity_check: 'Profanity & Offensive Content',
  brand_voice: 'Brand Voice & Compliance',
};

interface GuardrailBarChartProps {
  data: GuardrailAverageItem[];
}

export function GuardrailBarChart({ data }: GuardrailBarChartProps) {
  if (!data || data.length === 0) return null;

  const chartData = data.map(item => ({
    name: DISPLAY_NAMES[item.guardrail_name] ?? item.guardrail_name,
    score: item.average_score,
  }));

  return (
    <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-6">
      <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--brand-text)' }}>
        Average Score by Guardrail
      </h2>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={chartData} layout="vertical" margin={{ left: 160, right: 20, top: 5, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis type="number" domain={[0, 10]} tick={{ fontSize: 12 }} />
          <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={155} />
          <Tooltip formatter={(v) => [(Number(v)).toFixed(1), 'Avg Score']} />
          <Bar dataKey="score" radius={[0, 4, 4, 0]}>
            {chartData.map((entry, i) => (
              <Cell
                key={i}
                fill={entry.score >= 7 ? '#22c55e' : entry.score >= 5 ? '#f59e0b' : '#ef4444'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}