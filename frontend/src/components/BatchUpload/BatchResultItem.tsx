import { useState } from 'react';
import { BatchResultItem as BatchResultItemType } from '../../services/api';
import EvaluationReport from '../EvaluationReport';
import { EvaluationResponse } from '../../types';

interface Props {
  item: BatchResultItemType;
  agentId?: string;
}

export function BatchResultItem({ item, agentId }: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className={`border rounded-lg overflow-hidden ${
        item.status === 'success' 
          ? 'border-gray-200 dark:border-gray-700' 
          : 'border-red-200 dark:border-red-800'
      }`}
    >
      <div
        className={`flex items-center justify-between px-4 py-3 ${
          item.status === 'success' 
            ? 'bg-white dark:bg-gray-800' 
            : 'bg-red-50 dark:bg-red-900/30'
        }`}
      >
        <span
          className={`text-sm font-medium ${
            item.status === 'success' 
              ? 'text-gray-800 dark:text-gray-200' 
              : 'text-red-700 dark:text-red-400'
          }`}
        >
          {item.status === 'success' ? '✓' : '✗'} {item.filename}
        </span>

        <div className="flex items-center gap-3 flex-shrink-0">
          {item.status === 'success' && (
            <>
              <span className="text-sm font-bold text-gray-800 dark:text-gray-200">
                {(item as unknown as EvaluationResponse).overall_score?.toFixed(1)}/10
              </span>
              <button
                onClick={() => setExpanded(!expanded)}
                className="text-xs text-brand-blue dark:text-blue-400 hover:underline"
              >
                {expanded ? 'Hide ▲' : 'View report ▼'}
              </button>
            </>
          )}
          {item.status === 'failed' && (
            <span className="text-xs text-red-600 dark:text-red-400">{item.error}</span>
          )}
        </div>
      </div>

      {item.status === 'success' && expanded && (
        <div className="border-t border-gray-100 dark:border-gray-700 p-6 bg-gray-50 dark:bg-gray-900">
          <EvaluationReport 
            data={item as unknown as EvaluationResponse} 
            agentId={agentId}
          />
        </div>
      )}
    </div>
  );
}