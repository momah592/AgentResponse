import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { GuardrailAverageItem } from '../../services/api';

const DISPLAY_NAMES: Record<string, string> = {
  pii_detection: 'PII Detection',
  tone_analysis: 'Tone Analysis',
  completeness_check: 'Completeness',
  accuracy_check: 'Accuracy',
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
      <div className="bg-gray-900 text-white dark:bg-white dark:text-gray-900 px-3 py-2 rounded-lg shadow-xl text-sm border-none">
        <p className="font-bold border-b border-white/10 dark:border-gray-100 pb-1 mb-1">{data.name}</p>
        <p className={`mt-1 font-medium ${isPassing ? 'text-green-400 dark:text-green-600' : 'text-red-400 dark:text-red-600'}`}>
          Score: <span className="text-white dark:text-gray-900">{data.score.toFixed(1)}</span> / 10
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
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm p-6 transition-colors">
      <div className="mb-6">
        <h3 className="text-lg font-semibold text-brand-blue dark:text-blue-400">Average Score by Guardrail</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Performance breakdown across all guardrails</p>
      </div>
      
      <div className="flex items-center gap-4 text-sm mb-6">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-green-500"></span>
          <span className="text-gray-600 dark:text-gray-300 font-medium">Passing</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
          <span className="text-gray-600 dark:text-gray-300 font-medium">Failing</span>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 30, top: 5, bottom: 5 }}>
          <XAxis
            type="number"
            domain={[0, 10]}
            tick={{ fontSize: 11, fill: '#9ca3af' }}
            tickLine={false}
            axisLine={{ stroke: '#9ca3af', opacity: 0.2 }}
          />
          
          <YAxis
            type="category"
            dataKey="name"
            tick={{ fontSize: 12, fill: '#9ca3af', fontWeight: 500 }}
            tickLine={false}
            axisLine={false}
            width={130}
          />

          <Tooltip 
            content={<CustomTooltip />} 
            cursor={{ fill: 'currentColor', className: 'text-gray-500/10 dark:text-white/10' }} 
          />

          <Bar dataKey="score" radius={[0, 4, 4, 0]} barSize={20}>
            {chartData.map((entry, i) => (
              /* Changed logic to only return green (Passing) or red (Failing) */
              <Cell
                key={i}
                fill={entry.score >= 7 ? '#22c55e' : '#ef4444'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}