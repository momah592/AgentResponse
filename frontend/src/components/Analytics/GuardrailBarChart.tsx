import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { GuardrailAverageItem } from '../../services/api';

const DISPLAY_NAMES: Record<string, string> = {
  pii_detection: 'PII Detection',
  tone_analysis: 'Tone Analysis',
  completeness: 'Completeness',
  accuracy: 'Accuracy',
  profanity_check: 'Profanity Check',
  brand_voice_check: 'Brand Voice',
};

interface GuardrailBarChartProps {
  data: GuardrailAverageItem[];
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    const isPassing = data.score >= 7;
    return (
      <div className="bg-gray-800 text-white px-3 py-2 rounded-lg shadow-lg text-sm">
        <p className="font-medium">{data.name}</p>
        <p className={`mt-1 ${isPassing ? 'text-green-300' : 'text-red-300'}`}>
          Score: <span className="font-bold text-white">{data.score.toFixed(1)}</span> / 10
        </p>
      </div>
    );
  }
  return null;
};

export function GuardrailBarChart({ data }: GuardrailBarChartProps) {
  if (!data || data.length === 0) return null;

  const chartData = data
    .map(item => ({
      name: DISPLAY_NAMES[item.guardrail_name] ?? item.guardrail_name,
      score: item.average_score,
    }))
    .sort((a, b) => b.score - a.score);

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-brand-blue">Average Score by Guardrail</h3>
        <p className="text-sm text-gray-500 mt-1">Performance breakdown across all guardrails</p>
      </div>
      
      <div className="flex items-center gap-4 text-sm mb-4">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-green-500"></span>
          <span className="text-gray-600">Passing (≥7)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-amber-500"></span>
          <span className="text-gray-600">Warning (5-7)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-red-500"></span>
          <span className="text-gray-600">Failing (&lt;5)</span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 30, top: 5, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={true} vertical={false} />
          <XAxis
            type="number"
            domain={[0, 10]}
            ticks={[0, 2, 4, 6, 8, 10]}
            tick={{ fontSize: 12, fill: '#6b7280' }}
            tickLine={false}
            axisLine={{ stroke: '#e5e7eb' }}
          />
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 13, fill: '#374151', fontWeight: 500 }}
            tickLine={false}
            axisLine={false}
            width={140}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
          <Bar dataKey="score" radius={[0, 6, 6, 0]} barSize={24}>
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