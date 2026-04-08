import { useState, useRef, useEffect } from 'react';
import api from '../services/api';

interface Props {
  evaluationId?: string;
  agentId?: string;
  fullWidth?: boolean;
  evaluationDate?: string;
}

const DownloadIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);

const SpinnerIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="animate-spin">
    <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
  </svg>
);

const CheckIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12"/>
  </svg>
);

type Format = 'docx' | 'csv';

export default function ExportReportButton({ evaluationId, agentId, evaluationDate }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState<Format | null>(null);
  const [success, setSuccess] = useState<Format | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const formatDate = (dateString?: string) => {
    const date = dateString ? new Date(dateString) : new Date();
    const day = String(date.getDate()).padStart(2, '0');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const handleExport = async (format: Format) => {
    if (loading) return;
    setLoading(format);
    setOpen(false);

    try {
      let url: string;
      let filename: string;
      
      const timestamp = evaluationDate ? formatDate(evaluationDate) : formatDate();

      if (evaluationId) {
        url = `/reports/evaluation/${evaluationId}?format=${format}`;        
        filename = `Agent_${agentId || 'Unknown'}_Evaluation_${timestamp}.${format}`;
      } else if (agentId) {
        url = `/reports/agent/${agentId}?format=${format}`;
        filename = `Agent_${agentId}_Summary_${formatDate()}.${format}`;
      } else {
        throw new Error('No evaluationId or agentId provided');
      }

      const { data: blob } = await api.get(url, { responseType: 'blob' });
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objectUrl);

      setSuccess(format);
      setTimeout(() => setSuccess(null), 2000);
    } catch {
      alert('Export failed. Please try again.');
    } finally {
      setLoading(null);
    }
  };

  const isLoading = loading !== null;
  const isSuccess = success !== null;

  return (
    <div ref={ref} className="relative inline-block">
      <button
        onClick={() => !isLoading && setOpen(o => !o)}
        disabled={isLoading}
        title="Export report"
        className={`
          flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium
          transition-all duration-200 select-none shadow-sm
          ${isSuccess
            ? 'bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-700 text-green-700 dark:text-green-400'
            : 'bg-white dark:bg-brand-blue border border-gray-200 dark:border-brand-blue text-gray-600 dark:text-white hover:border-brand-blue hover:text-brand-blue hover:bg-blue-50 dark:hover:bg-blue-600 dark:hover:border-blue-600'
          }
          disabled:opacity-50 disabled:cursor-not-allowed
        `}
      >
        {isLoading ? <SpinnerIcon /> : isSuccess ? <CheckIcon /> : <DownloadIcon />}
        <span className="hidden sm:inline">
          {isLoading ? `Exporting ${loading?.toUpperCase()}…` : isSuccess ? 'Downloaded!' : 'Export'}
        </span>
        {!isLoading && !isSuccess && (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
            className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`}>
            <polyline points="6 9 12 15 18 9"/>
          </svg>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-44 bg-white dark:bg-gray-800 rounded-xl border border-gray-100 dark:border-gray-700 shadow-lg z-50 overflow-hidden">
          <div className="px-3 py-2 border-b border-gray-50 dark:border-gray-700">
            <p className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider">Download as</p>
          </div>

          <button
            onClick={() => handleExport('docx')}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-blue-50 dark:hover:bg-blue-900/30 hover:text-brand-blue dark:hover:text-blue-400 transition-colors group"
          >
            <div className="w-7 h-7 rounded-md bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 flex items-center justify-center flex-shrink-0 group-hover:bg-blue-200 dark:group-hover:bg-blue-900 transition-colors">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
              </svg>
            </div>
            <div className="text-left">
              <p className="font-medium leading-none">Word Document</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">.docx</p>
            </div>
          </button>

          <button
            onClick={() => handleExport('csv')}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-green-50 dark:hover:bg-green-900/30 hover:text-green-700 dark:hover:text-green-400 transition-colors group"
          >
            <div className="w-7 h-7 rounded-md bg-green-100 dark:bg-green-900/50 text-green-600 dark:text-green-400 flex items-center justify-center flex-shrink-0 group-hover:bg-green-200 dark:group-hover:bg-green-900 transition-colors">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2"/>
                <line x1="3" y1="9" x2="21" y2="9"/>
                <line x1="3" y1="15" x2="21" y2="15"/>
                <line x1="9" y1="3" x2="9" y2="21"/>
              </svg>
            </div>
            <div className="text-left">
              <p className="font-medium leading-none">Spreadsheet</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">.csv</p>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}