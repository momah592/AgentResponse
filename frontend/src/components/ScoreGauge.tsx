import React, { useEffect, useState } from 'react';

interface Props {
  score: number;
}

const BRAND_BLUE = '#255BE3';

const ScoreGauge: React.FC<Props> = ({ score }) => {
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference * (1 - Math.min(Math.max(score / 10, 0), 1));
  const [offset, setOffset] = useState(circumference);

  useEffect(() => {
    const id = requestAnimationFrame(() => setOffset(targetOffset));
    return () => cancelAnimationFrame(id);
  }, [targetOffset]);

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="180" height="180" className="-rotate-90">
        {/* Track - uses Tailwind for dark mode swap */}
        <circle 
          cx="90" cy="90" r={radius} 
          fill="none" 
          stroke="currentColor" 
          className="text-gray-200 dark:text-gray-700" 
          strokeWidth="12" 
        />
        {/* Progress */}
        <circle
          cx="90" cy="90" r={radius}
          fill="none"
          stroke={BRAND_BLUE}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1s ease' }}
        />
      </svg>
      <div className="absolute text-center">
        <span className="text-5xl font-black" style={{ color: BRAND_BLUE }}>{score.toFixed(1)}</span>
        <span className="block text-sm text-gray-400 dark:text-gray-500 font-semibold -mt-1">/ 10</span>
      </div>
    </div>
  );
};

export default ScoreGauge;