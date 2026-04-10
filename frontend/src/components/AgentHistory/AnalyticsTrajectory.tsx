import React, { useState, useRef, useEffect } from 'react';
import { EvaluationSummary } from './AgentHistoryPanel';

interface AnalyticsTrajectoryProps {
  agentId: string;
  evaluations: EvaluationSummary[];
}

const getCorrectedDate = (dateStr: string) => {
  if (!dateStr) return new Date();
  const utcFormatted = dateStr.endsWith('Z') || dateStr.includes('+')
    ? dateStr
    : `${dateStr}Z`;
  return new Date(utcFormatted);
};

export function AnalyticsTrajectory({ agentId, evaluations }: AnalyticsTrajectoryProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.getBoundingClientRect().width);
      }
    };
    
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  if (!evaluations || evaluations.length === 0) return null;

  const sortedData = [...evaluations]
    .sort((a, b) => getCorrectedDate(a.evaluated_at).getTime() - getCorrectedDate(b.evaluated_at).getTime())
    .map((ev) => {
      const date = getCorrectedDate(ev.evaluated_at);
      return {
        score: ev.score,
        monthLabel: date.toLocaleDateString('en-IE', {
          month: 'short',
          timeZone: 'Europe/Dublin',
        }),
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

  const avgScore = sortedData.reduce((sum, d) => sum + d.score, 0) / sortedData.length;

  const width = containerWidth || 800;
  const height = 280;
  const padding = { top: 30, right: 30, bottom: 40, left: 50 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const getPointX = (index: number) => {
    if (sortedData.length === 1) return padding.left + chartWidth / 2;
    return padding.left + (index / (sortedData.length - 1)) * chartWidth;
  };
  
  const getPointY = (score: number) => {
    return padding.top + chartHeight - (score / 10) * chartHeight;
  };

  const pointPositions = sortedData.map((d, i) => ({
    x: getPointX(i),
    y: getPointY(d.score),
    index: i,
  }));

  const generateMonotonePath = () => {
    const points = pointPositions;
    const n = points.length;
    if (n < 2) return `M ${points[0].x} ${points[0].y}`;
    if (n === 2) return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;

    const slopes: number[] = [];
    const dxs: number[] = [];
    const dys: number[] = [];

    for (let i = 0; i < n - 1; i++) {
      dxs[i] = points[i + 1].x - points[i].x;
      dys[i] = points[i + 1].y - points[i].y;
      slopes[i] = dys[i] / dxs[i];
    }

    const tangents: number[] = [slopes[0]];
    for (let i = 1; i < n - 1; i++) {
      tangents[i] = (slopes[i - 1] * slopes[i] <= 0) ? 0 : (slopes[i - 1] + slopes[i]) / 2;
    }
    tangents[n - 1] = slopes[n - 2];

    for (let i = 0; i < n - 1; i++) {
      if (Math.abs(slopes[i]) < 1e-6) {
        tangents[i] = 0;
        tangents[i + 1] = 0;
      } else {
        const alpha = tangents[i] / slopes[i];
        const beta = tangents[i + 1] / slopes[i];
        const s = alpha * alpha + beta * beta;
        if (s > 9) {
          const t = 3 / Math.sqrt(s);
          tangents[i] = t * alpha * slopes[i];
          tangents[i + 1] = t * beta * slopes[i];
        }
      }
    }

    let path = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < n - 1; i++) {
      const dx = dxs[i] / 3;
      const cp1x = points[i].x + dx;
      const cp1y = points[i].y + dx * tangents[i];
      const cp2x = points[i + 1].x - dx;
      const cp2y = points[i + 1].y - dx * tangents[i + 1];
      path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${points[i + 1].x} ${points[i + 1].y}`;
    }
    return path;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current || sortedData.length === 0) return;
    const rect = containerRef.current.getBoundingClientRect();
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    const scaledMouseX = (e.clientX - rect.left) * scaleX;
    const scaledMouseY = (e.clientY - rect.top) * scaleY;
    
    let closestIndex = 0;
    let closestDistance = Infinity;
    
    pointPositions.forEach((point, i) => {
      const dx = scaledMouseX - point.x;
      const dy = scaledMouseY - point.y;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = i;
      }
    });
    
    if (closestDistance < 80) setHoveredIndex(closestIndex);
    else setHoveredIndex(null);
  };

  const handleMouseLeave = () => setHoveredIndex(null);

  const hoveredData = hoveredIndex !== null ? sortedData[hoveredIndex] : null;
  const hoveredPosition = hoveredIndex !== null ? pointPositions[hoveredIndex] : null;

  return (
    /* Updated container for Dark Mode visibility */
    <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-100 dark:border-gray-800 shadow-sm p-6 transition-colors">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-brand-blue dark:text-blue-400">Performance Trend</h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Agent {agentId} — {evaluations.length} evaluations</p>
        </div>
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-green-500"></span><span className="text-gray-600 dark:text-gray-300">Passed (≥7)</span></div>
          <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full bg-red-500"></span><span className="text-gray-600 dark:text-gray-300">Failed (&lt;7)</span></div>
          <div className="flex items-center gap-2 border-l border-gray-200 dark:border-gray-700 pl-6"><div className="w-4 border-t-2 border-dashed border-green-500"></div><span className="text-gray-600 dark:text-gray-300">Pass (7)</span></div>
          <div className="flex items-center gap-2"><div className="w-4 border-t-2 border-dashed border-gray-400"></div><span className="text-gray-600 dark:text-gray-300">Avg ({avgScore.toFixed(1)})</span></div>
        </div>
      </div>

      <div ref={containerRef} className="relative" onMouseMove={handleMouseMove} onMouseLeave={handleMouseLeave}>
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" preserveAspectRatio="xMidYMid meet">
          {/* Grid lines updated to neutral gray (#9ca3af) for Dark Mode visibility */}
          {[0, 2, 4, 6, 8, 10].map((tick) => (
            <g key={tick}>
              <line x1={padding.left} y1={getPointY(tick)} x2={width - padding.right} y2={getPointY(tick)} stroke="currentColor" className="text-gray-100 dark:text-gray-800" strokeWidth={1} />
              <text x={padding.left - 12} y={getPointY(tick)} textAnchor="end" dominantBaseline="middle" fontSize={12} fill="#9ca3af">{tick}</text>
            </g>
          ))}

          {sortedData.map((d, i) => {
            const isFirstInMonth = i === 0 || d.monthLabel !== sortedData[i - 1].monthLabel;
            if (!isFirstInMonth) return null;

            return (
              <text
                key={i}
                x={getPointX(i)}
                y={height - padding.bottom + 20}
                textAnchor="middle"
                fontSize={12}
                fill="#9ca3af"
                className="font-medium"
              >
                {d.monthLabel}
              </text>
            );
          })}

          <line x1={padding.left} y1={getPointY(7)} x2={width - padding.right} y2={getPointY(7)} stroke="#22c55e" strokeWidth={1.5} strokeDasharray="6 4" />
          <line x1={padding.left} y1={getPointY(avgScore)} x2={width - padding.right} y2={getPointY(avgScore)} stroke="#9ca3af" strokeWidth={1} strokeDasharray="4 4" />

          {hoveredPosition && (
            <line x1={hoveredPosition.x} y1={padding.top} x2={hoveredPosition.x} y2={height - padding.bottom} stroke="currentColor" className="text-gray-300 dark:text-gray-600" strokeWidth={1} strokeDasharray="4 4" />
          )}

          <path d={generateMonotonePath()} fill="none" stroke="#255BE3" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />

          {pointPositions.map((point, i) => {
            const isPassing = sortedData[i].score >= 7;
            const isHovered = hoveredIndex === i;
            return (
              <circle
                key={i}
                cx={point.x}
                cy={point.y}
                r={isHovered ? 8 : 5}
                fill={isPassing ? '#22c55e' : '#ef4444'}
                stroke="white"
                strokeWidth={isHovered ? 3 : 2}
                style={{ transition: 'r 0.15s ease, stroke-width 0.15s ease' }}
              />
            );
          })}
        </svg>

        {/* TOOLTIP: Black in Light Mode, White in Dark Mode */}
        {hoveredData && hoveredPosition && (
          <div
            className="absolute bg-gray-900 text-white dark:bg-white dark:text-gray-900 px-3 py-2 rounded-lg shadow-xl text-sm pointer-events-none z-10 whitespace-nowrap transition-colors"
            style={{
              left: `${(hoveredPosition.x / width) * 100}%`,
              top: `${(hoveredPosition.y / height) * 100}%`,
              transform: 'translate(-50%, calc(-100% - 12px))',
            }}
          >
            <p className="font-bold border-b border-white/10 dark:border-gray-100 pb-1 mb-1">{hoveredData.fullDate}</p>
            <p className={`mt-1 font-medium ${hoveredData.score >= 7 ? 'text-green-400 dark:text-green-600' : 'text-red-400 dark:text-red-600'}`}>
              Score: <span className="text-white dark:text-gray-900">{hoveredData.score.toFixed(1)}</span>
            </p>
            {/* Tooltip Caret matching the box color */}
            <div className="absolute left-1/2 bottom-0 w-2 h-2 bg-gray-900 dark:bg-white transform -translate-x-1/2 translate-y-1/2 rotate-45" />
          </div>
        )}
      </div>
    </div>
  );
}