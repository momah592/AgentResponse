import { useState } from 'react';
import { createBatchEvaluation, BatchEvaluationResponse, BatchResultItem as BatchResultItemType } from '../../services/api';
import { BatchResultItem } from './BatchResultItem';

const VALID_TYPES = ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/x-m4a', 'audio/webm'];
const MAX_SIZE_BYTES = 25 * 1024 * 1024;
const MAX_FILES = 10;
const ESTIMATED_SECONDS_PER_FILE = 26;

type FileStatus = 'pending' | 'uploading' | 'succeeded' | 'failed';

interface FileProgress {
  name: string;
  size: number;
  status: FileStatus;
}

/* ------------------------------------------------------------------ */
/*  Per-file status row (shown during / after processing)              */
/* ------------------------------------------------------------------ */

function FileStatusRow({ file }: { file: FileProgress }) {
  return (
    <div
      className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-300 ${
        file.status === 'succeeded' ? 'bg-green-50 border border-green-100' :
        file.status === 'failed'    ? 'bg-red-50 border border-red-100' :
        file.status === 'uploading' ? 'bg-blue-50 border border-blue-100' :
                                      'bg-gray-50 border border-gray-100'
      }`}
    >
      {/* Icon */}
      <div className="flex-shrink-0">
        {file.status === 'uploading' && (
          <svg className="w-4 h-4 text-blue-500 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
        )}
        {file.status === 'pending' && (
          <svg className="w-4 h-4 text-gray-400 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
        )}
        {file.status === 'succeeded' && (
          <svg className="w-4 h-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
        {file.status === 'failed' && (
          <svg className="w-4 h-4 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        )}
      </div>

      {/* Filename */}
      <span className={`truncate ${
        file.status === 'succeeded' ? 'text-green-700' :
        file.status === 'failed'    ? 'text-red-700' :
        file.status === 'uploading' ? 'text-blue-700' :
                                      'text-gray-500'
      }`}>
        {file.name}
      </span>

      {/* Size */}
      <span className="ml-auto text-xs text-gray-400 flex-shrink-0">
        {(file.size / 1024 / 1024).toFixed(1)} MB
      </span>

      {/* Status label */}
      <span className={`text-xs font-medium flex-shrink-0 ${
        file.status === 'succeeded' ? 'text-green-600' :
        file.status === 'failed'    ? 'text-red-600' :
        file.status === 'uploading' ? 'text-blue-500' :
                                      'text-gray-400'
      }`}>
        {file.status === 'succeeded' && 'Done'}
        {file.status === 'failed'    && 'Failed'}
        {file.status === 'uploading' && 'Processing…'}
        {file.status === 'pending'   && 'Queued'}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Main form                                                          */
/* ------------------------------------------------------------------ */

export function BatchUploadForm() {
  const [agentId, setAgentId] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<{ agentId?: string; files?: string[] }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<BatchEvaluationResponse | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fileProgress, setFileProgress] = useState<FileProgress[]>([]);

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    const fileErrors: string[] = [];

    if (selected.length > MAX_FILES) {
      fileErrors.push(`Maximum ${MAX_FILES} files allowed. You selected ${selected.length}.`);
    }

    selected.forEach(file => {
      if (!VALID_TYPES.includes(file.type)) {
        fileErrors.push(`"${file.name}": unsupported format. Use MP3, WAV, M4A, or WebM.`);
      } else if (file.size > MAX_SIZE_BYTES) {
        fileErrors.push(`"${file.name}": exceeds 25MB limit.`);
      }
    });

    setErrors(prev => ({ ...prev, files: fileErrors }));
    if (fileErrors.length === 0) setFiles(selected);
    else setFiles([]);
  };

  const handleSubmit = async () => {
    const newErrors: { agentId?: string; files?: string[] } = {};
    if (!agentId.trim()) newErrors.agentId = 'Agent ID is required';
    if (files.length === 0) newErrors.files = ['Please select at least one audio file.'];
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    /* Initialise per-file progress rows */
    setFileProgress(
      files.map((f) => ({ name: f.name, size: f.size, status: 'uploading' as FileStatus }))
    );

    setIsLoading(true);
    setSubmitError(null);
    setResult(null);

    try {
      const data = await createBatchEvaluation(agentId, files);
      setResult(data);

      /* Mark each file as succeeded or failed based on results */
      setFileProgress((prev) =>
        prev.map((fp, idx) => {
          const item = data.results[idx];
          if (!item) return { ...fp, status: 'failed' };
          return {
            ...fp,
            status: item.status === 'failed' ? 'failed' : 'succeeded',
          };
        })
      );
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Batch evaluation failed.');
      /* Mark all files as failed on network / server error */
      setFileProgress((prev) => prev.map((fp) => ({ ...fp, status: 'failed' })));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
      <div className="px-6 py-5 border-b border-gray-100">
        <h2 className="text-lg font-semibold text-brand-blue">Submit Conversation for Evaluation</h2>
      </div>
      <div className="p-6 space-y-4">

        {/* Agent ID */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Agent ID *
          </label>
          <input
            type="text"
            value={agentId}
            onChange={e => {
              setAgentId(e.target.value);
              setErrors(prev => ({ ...prev, agentId: undefined }));
            }}
            placeholder="Enter agent ID"
            className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent ${
              errors.agentId ? 'border-red-500' : 'border-gray-300'
            }`}
          />
          {errors.agentId && <p className="mt-1 text-sm text-red-600">{errors.agentId}</p>}
        </div>

        {/* File input */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Audio Files *{' '}
            </label>
          <input
            type="file"
            accept="audio/*"
            multiple
            onChange={handleFilesChange}
            className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent ${
              errors.files?.length ? 'border-red-500' : 'border-gray-300'
            }`}
          />

          {/* Static file list (before submit) */}
          {files.length > 0 && !isLoading && !result && (
            <ul className="mt-2 space-y-1">
              {files.map((f, i) => (
                <li key={i} className="text-sm text-green-600">
                  ✓ {f.name} ({(f.size / 1024 / 1024).toFixed(1)} MB)
                </li>
              ))}
            </ul>
          )}

          {errors.files?.map((e, i) => (
            <p key={i} className="mt-1 text-sm text-red-600">{e}</p>
          ))}
        </div>

        {/* Submit */}
        <div className="pt-4">
          <button
            onClick={handleSubmit}
            disabled={isLoading}
            className="w-full bg-brand-blue text-white py-2 px-4 rounded-md hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 transition-opacity font-medium disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isLoading
              ? `Evaluating ${files.length} file${files.length > 1 ? 's' : ''}…`
              : 'Submit Files for Evaluation'}
          </button>
        </div>

        {/* Per-file progress rows + estimated time (visible while loading) */}
        {isLoading && fileProgress.length > 0 && (
          <div className="space-y-2 pt-2">
            <p className="text-xs text-gray-500 text-center font-medium">
              Estimated: ~{files.length * ESTIMATED_SECONDS_PER_FILE}s
            </p>
            {fileProgress.map((fp, i) => (
              <FileStatusRow key={i} file={fp} />
            ))}
          </div>
        )}

        {/* Per-file progress rows (visible after completion, before results expand) */}
        {!isLoading && fileProgress.length > 0 && !result && (
          <div className="space-y-2 pt-2">
            {fileProgress.map((fp, i) => (
              <FileStatusRow key={i} file={fp} />
            ))}
          </div>
        )}

        {submitError && <p className="text-sm text-red-600">{submitError}</p>}

        {/* Results */}
        {result && (
          <div className="space-y-3 pt-2 border-t border-gray-100 mt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-800">Results</h3>
              <div className="flex gap-3 text-xs">
                <span className="text-green-600 font-medium">✓ {result.succeeded} succeeded</span>
                {result.failed > 0 && (
                  <span className="text-red-600 font-medium">✗ {result.failed} failed</span>
                )}
              </div>
            </div>

            {/* Final per-file status summary */}
            <div className="space-y-1.5">
              {fileProgress.map((fp, i) => (
                <FileStatusRow key={i} file={fp} />
              ))}
            </div>

            {result.results.map((item: BatchResultItemType, i: number) => (
              <BatchResultItem key={i} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}