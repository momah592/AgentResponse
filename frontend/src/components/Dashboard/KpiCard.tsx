import React, { useEffect, useRef, useState } from 'react';

function useCountUp(target: number, duration = 800) {
  const [value, setValue] = useState(0);
  const raf = useRef<number | null>(null);
  useEffect(() => {
    if (!target) return;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - start) / duration, 1);
      setValue(Math.round((1 - Math.pow(1 - p, 3)) * target));
      if (p < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [target, duration]);
  return value;
}

interface KpiCardProps {
  label: string;
  value: string | number;
  suffix?: string;
  subtext?: string;
  icon: React.ReactNode;
}

export function KpiCard({ label, value, suffix = '', subtext, icon }: KpiCardProps) {
  const animated = useCountUp(typeof value === 'number' ? value : 0);
  const display = typeof value === 'number' ? `${animated.toLocaleString()}${suffix}` : value;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 p-5 shadow-sm flex items-start gap-4 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 cursor-default">
      <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-brand-blue dark:text-blue-400 flex-shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">{label}</p>
        <p className="text-2xl font-black text-gray-800 dark:text-gray-100 leading-none tabular-nums">{display}</p>
        {subtext && <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">{subtext}</p>}
      </div>
    </div>
  );
}