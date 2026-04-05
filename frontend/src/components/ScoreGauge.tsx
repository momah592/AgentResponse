import React, { useEffect, useState } from 'react';

interface Props {
  score: number;
}

const ScoreGauge: React.FC<Props> = ({ score }) => {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference * (1 - Math.min(Math.max(score / 10, 0), 1));
  const [offset, setOffset] = useState(circumference);

  useEffect(() => {
    const id = requestAnimationFrame(() => setOffset(targetOffset));
    return () => cancelAnimationFrame(id);
  }, [targetOffset]);

  const color =
    score >= 7.5 ? '#22c55e' :
    score >= 5   ? '#f59e0b' :
                   '#ef4444';

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="140" height="140" className="-rotate-90">
        {/* Track */}
        <circle cx="70" cy="70" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="10" />
        {/* Progress */}
        <circle
          cx="70" cy="70" r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s ease' }}
        />
      </svg>
      <div className="absolute text-center">
        <span className="text-4xl font-black" style={{ color }}>{score}</span>
        <span className="block text-xs text-gray-400 font-semibold -mt-1">/ 10</span>
      </div>
    </div>
  );
};

export default ScoreGauge;