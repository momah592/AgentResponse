import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface EvaluationSummary {
  id: string;
  score: number;
  status: string;
  evaluated_at: string;
}

interface AnalyticsTrajectoryProps {
  agentId: string;
  evaluations: EvaluationSummary[];
}

export function AnalyticsTrajectory({
  agentId,
  evaluations,
}: AnalyticsTrajectoryProps) {
  if (!evaluations || evaluations.length < 2) {
    return (
      <div className="p-6 text-center text-grey-500 bg-grey-50 rounded-lg">
        <p>Not enough evaluations to show a trend yet.</p>
      </div>
    );
  }

  // Map evaluations to chart data and sort ascending (oldest first)
  const chartData = [...evaluations]
    .sort((a, b) => new Date(a.evaluated_at).getTime() - new Date(b.evaluated_at).getTime())
    .map((e) => ({
      date: new Date(e.evaluated_at).toLocaleDateString('en-IE', {
        day: '2-digit',
        month: 'short',
      }),
      score: e.score,
      fullDate: e.evaluated_at,
    }));

  return (
    <div className="p-6 bg-white rounded-lg shadow">
      <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--brand-text)' }}>Performance Trend — {agentId}</h2>
      <ResponsiveContainer width="100%" height={400}>
        <LineChart data={chartData} margin={{ top: 5, right: 30, left: 50, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          <XAxis
            dataKey="date"
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
          />
          <YAxis
            domain={[0, 10]}
            stroke="#6b7280"
            style={{ fontSize: '12px' }}
            label={{ value: 'Score', angle: -90, position: 'insideLeft', offset: 10 }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#ffffff',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              padding: '8px',
            }}
            formatter={(value) => [(value as number).toFixed(1), 'Score']}
          />
          <Legend
            wrapperStyle={{ paddingTop: '20px' }}
            iconType="line"
          />
          <Line
            type="monotone"
            dataKey="score"
            stroke="#7c3aed"
            strokeWidth={3}
            dot={{ fill: '#7c3aed', r: 5 }}
            activeDot={{ r: 7 }}
            name="Evaluation Score"
            isAnimationActive={true}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}