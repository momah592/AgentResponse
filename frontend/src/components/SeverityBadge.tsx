import React from 'react';

interface Props {
  severity?: string;
  passed: boolean;
}

const SeverityBadge: React.FC<Props> = ({ severity, passed }) => {
  if (passed) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-green-100 text-green-700 border border-green-200">
        <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
        Passed
      </span>
    );
  }

  const map: Record<string, { label: string; classes: string; dot: string }> = {
    critical: { label: 'Critical',  classes: 'bg-red-100 text-red-700 border-red-200',          dot: 'bg-red-500' },
    high:     { label: 'High',      classes: 'bg-red-100 text-red-700 border-red-200',          dot: 'bg-red-500' },
    medium:   { label: 'Medium',    classes: 'bg-orange-100 text-orange-700 border-orange-200', dot: 'bg-orange-500' },
    low:      { label: 'Low',       classes: 'bg-yellow-100 text-yellow-700 border-yellow-200', dot: 'bg-yellow-500' },
  };

  const s = map[severity?.toLowerCase() ?? ''] ?? map.medium;

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border ${s.classes}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${s.dot} inline-block`} />
      {s.label}
    </span>
  );
};

export default SeverityBadge;