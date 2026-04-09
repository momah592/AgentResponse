import React, { useState, useRef, useEffect } from 'react';
import { EvaluationSummary } from './AgentHistoryPanel';

interface AnalyticsTrajectoryProps {
  agentId: string;
  evaluations: EvaluationSummary[];
}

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
        date: date.toLocaleDateString('en-IE', {
          day: 'numeric',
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

  // Monotone cubic interpolation (same as Recharts)
  const generateMonotonePath = () => {
    const points = pointPositions;
    const n = points.length;

    if (n < 2) {
      return `M ${points[0].x} ${points[0].y}`;
    }

    if (n === 2) {
      return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
    }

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
      if (slopes[i - 1] * slopes[i] <= 0) {
        tangents[i] = 0;
      } else {
        tangents[i] = (slopes[i - 1] + slopes[i]) / 2;
      }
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
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    const scaledMouseX = mouseX * scaleX;
    const scaledMouseY = mouseY * scaleY;
    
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
    
    const maxDistance = 80;
    if (closestDistance < maxDistance) {
      setHoveredIndex(closestIndex);
    } else {
      setHoveredIndex(null);
    }
  };

  const handleMouseLeave = () => setHoveredIndex(null);

  const hoveredData = hoveredIndex !== null ? sortedData[hoveredIndex] : null;
  const hoveredPosition = hoveredIndex !== null ? pointPositions[hoveredIndex] : null;

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
      {/* Header */}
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
            <div className="w-4 border-t-2 border-dashed border-green-500"></div>
            <span className="text-gray-600">Pass (7)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 border-t-2 border-dashed border-gray-400"></div>
            <span className="text-gray-600">Avg ({avgScore.toFixed(1)})</span>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div
        ref={containerRef}
        className="relative"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto"
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Grid lines */}
          {[0, 2, 4, 6, 8, 10].map((tick) => (
            <g key={tick}>
              <line
                x1={padding.left}
                y1={getPointY(tick)}
                x2={width - padding.right}
                y2={getPointY(tick)}
                stroke="#f1f5f9"
                strokeWidth={1}
              />
              <text
                x={padding.left - 12}
                y={getPointY(tick)}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize={12}
                fill="#6b7280"
              >
                {tick}
              </text>
            </g>
          ))}

          {/* X-axis labels */}
          {sortedData.map((d, i) => (
            <text
              key={i}
              x={getPointX(i)}
              y={height - padding.bottom + 20}
              textAnchor="middle"
              fontSize={12}
              fill="#6b7280"
            >
              {d.date}
            </text>
          ))}

          {/* Pass threshold line */}
          <line
            x1={padding.left}
            y1={getPointY(7)}
            x2={width - padding.right}
            y2={getPointY(7)}
            stroke="#22c55e"
            strokeWidth={1.5}
            strokeDasharray="6 4"
          />

          {/* Average line */}
          <line
            x1={padding.left}
            y1={getPointY(avgScore)}
            x2={width - padding.right}
            y2={getPointY(avgScore)}
            stroke="#9ca3af"
            strokeWidth={1}
            strokeDasharray="4 4"
          />

          {/* Hover vertical line */}
          {hoveredPosition && (
            <line
              x1={hoveredPosition.x}
              y1={padding.top}
              x2={hoveredPosition.x}
              y2={height - padding.bottom}
              stroke="#cbd5e1"
              strokeWidth={1}
              strokeDasharray="4 4"
            />
          )}

          {/* Smooth monotone curve */}
          <path
            d={generateMonotonePath()}
            fill="none"
            stroke="#255BE3"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data points */}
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

        {/* Tooltip */}
        {hoveredData && hoveredPosition && (
          <div
            className="absolute bg-gray-800 text-white px-3 py-2 rounded-lg shadow-lg text-sm pointer-events-none z-10 whitespace-nowrap"
            style={{
              left: `${(hoveredPosition.x / width) * 100}%`,
              top: `${(hoveredPosition.y / height) * 100}%`,
              transform: 'translate(-50%, calc(-100% - 12px))',
            }}
          >
            <p className="font-medium">{hoveredData.fullDate}</p>
            <p className={`mt-1 ${hoveredData.score >= 7 ? 'text-green-300' : 'text-red-300'}`}>
              Score: <span className="font-bold text-white">{hoveredData.score.toFixed(1)}</span>
            </p>
            <div
              className="absolute left-1/2 bottom-0 w-2 h-2 bg-gray-800 transform -translate-x-1/2 translate-y-1/2 rotate-45"
            />
          </div>
        )}
      </div>
    </div>
  );
}