import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { EvaluationSummary } from './AgentHistoryPanel';

interface AnalyticsTrajectoryProps {
  agentId: string;
  evaluations: EvaluationSummary[];
}

export function AnalyticsTrajectory({ agentId, evaluations }: AnalyticsTrajectoryProps) {
  if (!evaluations || evaluations.length === 0) return null;

  const chartData = [...evaluations]
    .sort((a, b) => new Date(a.evaluated_at).getTime() - new Date(b.evaluated_at).getTime())
    .map((ev, index) => {
      const date = new Date(ev.evaluated_at);
      return {
        index,
        date: date.toLocaleDateString('en-IE', {
          day: 'numeric',
          month: 'short',
          timeZone: 'Europe/Dublin',
        }),
        score: ev.score,
        fullDate: date.toLocaleDateString('en-IE', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Europe/Dublin',
        }),
      };
    });

  const avgScore = evaluations.reduce((sum, ev) => sum + ev.score, 0) / evaluations.length;

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const isPassing = data.score >= 7;
      return (
        <div className="bg-gray-800 text-white px-3 py-2 rounded-lg shadow-lg text-sm">
          <p className="font-medium">{data.fullDate}</p>
          <p className={`mt-1 ${isPassing ? 'text-green-300' : 'text-red-300'}`}>
            Score: <span className="font-bold text-white">{data.score.toFixed(1)}</span>
          </p>
        </div>
      );
    }
    return null;
  };

  const CustomDot = (props: any) => {
    const { cx, cy, payload } = props;
    if (cx === undefined || cy === undefined) return null;
    const isPassing = payload.score >= 7;
    return (
      <circle
        cx={cx}
        cy={cy}
        r={5}
        fill={isPassing ? '#22c55e' : '#ef4444'}
        stroke="white"
        strokeWidth={2}
      />
    );
  };

  const CustomActiveDot = (props: any) => {
    const { cx, cy, payload } = props;
    if (cx === undefined || cy === undefined) return null;
    const isPassing = payload.score >= 7;
    return (
      <circle
        cx={cx}
        cy={cy}
        r={8}
        fill={isPassing ? '#22c55e' : '#ef4444'}
        stroke="white"
        strokeWidth={3}
      />
    );
  };

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-brand-blue">Performance Trend</h3>
          <p className="text-sm text-gray-500 mt-1">Agent {agentId} — {evaluations.length} evaluations</p>
        </div>
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-green-500"></span>
            <span className="text-gray-600">Passed (≥7)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500"></span>
            <span className="text-gray-600">Failed (&lt;7)</span>
          </div>
          <div className="flex items-center gap-2 border-l border-gray-200 pl-6">
            <span className="w-4 h-0.5 bg-green-500" style={{ borderTop: '2px dashed #22c55e' }}></span>
            <span className="text-gray-600">Pass line (7)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-0.5 bg-gray-400" style={{ borderTop: '2px dashed #9ca3af' }}></span>
            <span className="text-gray-600">Avg ({avgScore.toFixed(1)})</span>
          </div>
        </div>
      </div>

      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={chartData} margin={{ top: 20, right: 30, left: 10, bottom: 10 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12, fill: '#6b7280' }}
            tickLine={false}
            axisLine={{ stroke: '#e5e7eb' }}
          />
          <YAxis
            domain={[0, 10]}
            ticks={[0, 2, 4, 6, 8, 10]}
            tick={{ fontSize: 12, fill: '#6b7280' }}
            tickLine={false}
            axisLine={{ stroke: '#e5e7eb' }}
          />
          <Tooltip content={<CustomTooltip />} />
          <ReferenceLine
            y={7}
            stroke="#22c55e"
            strokeDasharray="6 4"
            strokeWidth={1.5}
          />
          <ReferenceLine
            y={avgScore}
            stroke="#9ca3af"
            strokeDasharray="4 4"
            strokeWidth={1}
          />
          <Line
            type="monotone"
            dataKey="score"
            stroke="#255BE3"
            strokeWidth={2.5}
            dot={<CustomDot />}
            activeDot={<CustomActiveDot />}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}