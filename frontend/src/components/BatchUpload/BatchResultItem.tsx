import { useState } from 'react';
import { BatchResultItem as BatchResultItemType } from '../../services/api';
import EvaluationReport from '../EvaluationReport';
import { EvaluationResponse } from '../../types';

interface Props {
  item: BatchResultItemType;
}

export function BatchResultItem({ item }: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className={`border rounded-lg overflow-hidden ${
        item.status === 'success' ? 'border-gray-200' : 'border-red-200'
      }`}
    >
      <div
        className={`flex items-center justify-between px-4 py-3 ${
          item.status === 'success' ? 'bg-white' : 'bg-red-50'
        }`}
      >
        <span
          className={`text-sm font-medium ${
            item.status === 'success' ? 'text-gray-800' : 'text-red-700'
          }`}
        >
          {item.status === 'success' ? '✓' : '✗'} {item.filename}
        </span>

        <div className="flex items-center gap-3 flex-shrink-0">
          {item.status === 'success' && (
            <>
              <span className="text-sm font-bold text-gray-800">
                {(item as unknown as EvaluationResponse).overall_score?.toFixed(1)}/10
              </span>
              <button
                onClick={() => setExpanded(!expanded)}
                className="text-xs text-brand-blue hover:underline"
              >
                {expanded ? 'Hide ▲' : 'View report ▼'}
              </button>
            </>
          )}
          {item.status === 'failed' && (
            <span className="text-xs text-red-600">{item.error}</span>
          )}
        </div>
      </div>

      {item.status === 'success' && expanded && (
        <div className="border-t border-gray-100 p-6 bg-[#F5F6FA]">
          <EvaluationReport data={item as unknown as EvaluationResponse} />
        </div>
      )}
    </div>
  );
}