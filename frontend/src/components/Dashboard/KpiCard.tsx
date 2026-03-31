import React from 'react';

interface KpiCardProps {
  label: string;
  value: string;
  icon: React.ReactNode;
}

export function KpiCard({ label, value, icon }: KpiCardProps) {
  return (
    <div className="bg-white rounded-lg border border-gray-100 shadow-sm p-5 flex items-center gap-4">
      <div className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-brand-blue flex-shrink-0">
        {icon}
      </div>
      <div>
        <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
        <p className="text-xl font-bold text-gray-800 mt-0.5">{value}</p>
      </div>
    </div>
  );
}