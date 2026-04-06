import { useState, useEffect } from 'react';
import api from '../services/api';

interface CarbonData {
  total_kg_co2: number;
  evaluations_tracked: number;
  last_updated: string;
}

export default function CarbonWidget() {
  const [data, setData] = useState<CarbonData | null>(null);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    api.get('/metrics/carbon')
      .then(({ data }) => setData(data))
      .catch(() => {});
  }, []);

  if (!data) return null;

  const formattedDate = new Date(data.last_updated).toLocaleString('en-IE', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div
      className="relative"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <button
        className="p-2 rounded-full border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
        aria-label="Carbon footprint"
        title="Carbon footprint"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-green-600 dark:text-green-400">
          <path d="M12 22V12"/>
          <path d="M12 12C12 12 7 9 7 5a5 5 0 0 1 10 0c0 4-5 7-5 7z"/>
          <path d="M12 12c0 0-3 2-3 5"/>
        </svg>
      </button>

      {hovered && (
        <div className="absolute right-0 top-10 z-50 w-52 rounded-xl bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 text-green-800 dark:text-green-300 text-xs shadow-lg p-3 space-y-1.5">
          <p className="font-semibold text-sm text-green-700 dark:text-green-300">Carbon footprint</p>
          <div className="flex justify-between">
            <span className="text-green-600 dark:text-green-400">CO₂</span>
            <span className="font-mono font-medium">{data.total_kg_co2.toFixed(6)} kg</span>
          </div>
          <div className="flex justify-between">
            <span className="text-green-600 dark:text-green-400">Evaluations</span>
            <span className="font-medium">{data.evaluations_tracked.toLocaleString()}</span>
          </div>
          <p className="text-green-500 dark:text-green-500 text-[10px] pt-0.5">Updated {formattedDate}</p>
        </div>
      )}
    </div>
  );
}