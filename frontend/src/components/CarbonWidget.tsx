import { useState, useEffect } from 'react';
import api from '../services/api';

interface CarbonData {
  total_kg_co2: number;
  evaluations_tracked: number;
  last_updated: string;
}

export default function CarbonWidget() {
  const [data, setData] = useState<CarbonData | null>(null);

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
    <div className="inline-flex flex-col gap-1 px-3 py-2 rounded-xl bg-green-50 border border-green-200 text-green-800 dark:bg-green-950 dark:border-green-800 dark:text-green-300 text-xs shadow-sm min-w-[180px]">
      <div className="flex items-center gap-1.5 font-semibold text-sm">
        <span>??</span>
        <span>Carbon Footprint</span>
      </div>
      <div className="flex justify-between gap-3">
        <span className="text-green-600 dark:text-green-400">CO2</span>
        <span className="font-mono font-medium">{data.total_kg_co2.toFixed(6)} kg</span>
      </div>
      <div className="flex justify-between gap-3">
        <span className="text-green-600 dark:text-green-400">Evaluations</span>
        <span className="font-medium">{data.evaluations_tracked.toLocaleString()}</span>
      </div>
      <div className="text-green-500 dark:text-green-500 text-[10px] mt-0.5">
        Updated {formattedDate}
      </div>
    </div>
  );
}
