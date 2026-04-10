import { useRef, useState, DragEvent } from 'react';
import { createBatchEvaluation, BatchEvaluationResponse, BatchResultItem as BatchResultItemType } from '../../services/api';
import { BatchResultItem } from './BatchResultItem';

const VALID_TYPES = ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/x-m4a', 'audio/webm'];
const MAX_SIZE_BYTES = 200 * 1024 * 1024;
const MAX_FILES = 10;
const BATCH_TIME_WARNING_THRESHOLD = 7;
const BASE_SECONDS_PER_FILE = 10;
const SECONDS_PER_MB = 3;

type FileStatus = 'pending' | 'uploading' | 'succeeded' | 'failed';

interface FileProgress {
  name: string;
  size: number;
  status: FileStatus;
}

const CloudUploadIcon: React.FC = () => (
  <div className="w-16 h-16 rounded-full bg-blue-100 dark:bg-blue-900/40 flex items-center justify-center">
    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-brand-blue dark:text-blue-400">
      <polyline points="16 16 12 12 8 16" />
      <line x1="12" y1="12" x2="12" y2="21" />
      <path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" />
    </svg>
  </div>
);

function FileStatusRow({ file }: { file: FileProgress }) {
  return (
    <div className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-300 ${
      file.status === 'succeeded' ? 'bg-green-50 dark:bg-green-900/30 border border-green-100 dark:border-green-800' :
      file.status === 'failed'    ? 'bg-red-50 dark:bg-red-900/30 border border-red-100 dark:border-red-800' :
      file.status === 'uploading' ? 'bg-blue-50 dark:bg-blue-900/30 border border-blue-100 dark:border-blue-800' :
                                    'bg-gray-50 dark:bg-gray-700 border border-gray-100 dark:border-gray-600'
    }`}>
      <div className="flex-shrink-0">
        {(file.status === 'uploading' || file.status === 'pending') && (
          <svg className="w-4 h-4 text-blue-500 dark:text-blue-400 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
        )}
        {file.status === 'succeeded' && (
          <svg className="w-4 h-4 text-green-500 dark:text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        )}
        {file.status === 'failed' && (
          <svg className="w-4 h-4 text-red-500 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        )}
      </div>

      <span className={`truncate ${
        file.status === 'succeeded' ? 'text-green-700 dark:text-green-400' :
        file.status === 'failed'    ? 'text-red-700 dark:text-red-400' :
        file.status === 'uploading' ? 'text-blue-700 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'
      }`}>
        {file.name}
      </span>

      <span className="ml-auto text-xs text-gray-400 dark:text-gray-500 flex-shrink-0">
        {(file.size / 1024 / 1024).toFixed(1)} MB
      </span>

      <span className={`text-xs font-medium flex-shrink-0 ${
        file.status === 'succeeded' ? 'text-green-600 dark:text-green-400' :
        file.status === 'failed'    ? 'text-red-600 dark:text-red-400' :
        file.status === 'uploading' ? 'text-blue-500 dark:text-blue-400' : 'text-gray-400 dark:text-gray-500'
      }`}>
        {file.status === 'succeeded' && 'Done'}
        {file.status === 'failed'    && 'Failed'}
        {file.status === 'uploading' && 'Processing…'}
        {file.status === 'pending'   && 'Queued'}
      </span>
    </div>
  );
}

function estimateProcessingTime(files: File[]): number {
  const totalSizeMB = files.reduce((sum, f) => sum + f.size, 0) / (1024 * 1024);
  return Math.ceil(files.length * BASE_SECONDS_PER_FILE + totalSizeMB * SECONDS_PER_MB);
}

function formatEstimatedTime(seconds: number): string {
  if (seconds < 60) return `~${seconds}s`;
  const minutes = Math.ceil(seconds / 60);
  return `~${minutes} minute${minutes > 1 ? 's' : ''}`;
}

export function BatchUploadForm() {
  const [agentId, setAgentId] = useState('');
  const [submittedAgentId, setSubmittedAgentId] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [fileWarnings, setFileWarnings] = useState<string[]>([]);
  const [maxFilesWarning, setMaxFilesWarning] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<BatchEvaluationResponse | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [fileProgress, setFileProgress] = useState<FileProgress[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const mergeFiles = (incoming: File[]) => {
    const warnings: string[] = [];

    const valid = incoming.filter(file => {
      if (!VALID_TYPES.includes(file.type)) {
        warnings.push(`"${file.name}": unsupported format. Use MP3, WAV, or M4A.`);
        return false;
      }
      if (file.size > MAX_SIZE_BYTES) {
        warnings.push(`"${file.name}": exceeds 200 MB limit.`);
        return false;
      }
      return true;
    });

    setFiles(prev => {
      const existing = new Set(prev.map(f => `${f.name}:${f.size}`));
      const toAdd = valid.filter(f => !existing.has(`${f.name}:${f.size}`));
      const merged = [...prev, ...toAdd];
      
      if (merged.length > MAX_FILES) {
        setMaxFilesWarning(true);
        return merged.slice(0, MAX_FILES);
      }
      return merged;
    });

    setFileWarnings(warnings);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeFile = (index: number) => {
    setFiles(prev => {
      const newFiles = prev.filter((_, i) => i !== index);
      if (newFiles.length < MAX_FILES) {
        setMaxFilesWarning(false);
      }
      return newFiles;
    });
  };

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => mergeFiles(Array.from(e.target.files ?? []));
  const onDragOver = (e: DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const onDragLeave = () => setIsDragging(false);
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    mergeFiles(Array.from(e.dataTransfer.files));
  };

  const handleSubmit = async () => {
    if (!isFormValid) return;

    const lockedAgentId = agentId.trim();
    setSubmittedAgentId(lockedAgentId);
    setIsLoading(true);
    setSubmitError(null);
    setResult(null);
    setFileProgress(files.map(f => ({ name: f.name, size: f.size, status: 'uploading' })));

    try {
      const data = await createBatchEvaluation(lockedAgentId, files);
      setResult(data);
      setFileProgress(prev =>
        prev.map((fp, idx) => {
          const item = data.results[idx];
          if (!item) return { ...fp, status: 'failed' };
          return { ...fp, status: item.status === 'failed' ? 'failed' : 'succeeded' };
        })
      );
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Batch evaluation failed.');
      setFileProgress(prev => prev.map(fp => ({ ...fp, status: 'failed' })));
    } finally {
      setIsLoading(false);
    }
  };

  const estimatedSeconds = estimateProcessingTime(files);
  const totalSizeMB = files.reduce((sum, f) => sum + f.size, 0) / (1024 * 1024);
  const showTimeWarning = (files.length > BATCH_TIME_WARNING_THRESHOLD || totalSizeMB > 50) && !isLoading && !result;
  const isFormValid = agentId.trim() !== '' && files.length > 0;

  return (
    <div className="w-full bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
      <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-brand-blue dark:text-blue-400">Submit Batch for Evaluation</h2>
      </div>

      <div className="p-6 space-y-4">

        {/* Agent ID */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Agent ID *</label>
          <input
            type="text"
            value={agentId}
            disabled={isLoading}
            onChange={e => setAgentId(e.target.value)}
            placeholder="e.g. A001"
            className="w-full px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Enter the ID of the agent being evaluated. This is used to track performance over time.
          </p>
        </div>

        {/* Drag-and-drop zone — hidden while processing or after results */}
        {!isLoading && !result && (
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Audio Files *</label>

            <label
              htmlFor="batch_audio_files"
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              className={`flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200 ${
                isDragging
                  ? 'border-brand-blue bg-blue-50 dark:bg-blue-900/20 scale-[1.01]'
                  : 'border-blue-200 dark:border-blue-800 bg-gray-50 dark:bg-gray-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-brand-blue'
              }`}
            >
              <div className="flex flex-col items-center justify-center gap-3 pointer-events-none">
                <CloudUploadIcon />
                <p className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                  {isDragging ? 'Drop files to upload' : 'Drag audio files here or click to browse'}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">Supported formats: MP3, WAV, M4A. Max 200 MB per file.</p>
                <p className="text-xs text-gray-400 dark:text-gray-500">Up to {MAX_FILES} files per batch</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                id="batch_audio_files"
                accept="audio/*"
                multiple
                className="hidden"
                onChange={handleFilesChange}
              />
            </label>

            {/* Info message - fixed position above file list */}
            <div className="mt-3">
              <div className="flex items-start space-x-2 text-[11px] leading-relaxed text-gray-500 dark:text-gray-400 bg-blue-50 dark:bg-blue-900/30 p-2.5 rounded-lg border border-blue-100 dark:border-blue-800">
                <span className="text-blue-500 dark:text-blue-400 font-bold">ℹ</span>
                <span>This system evaluates call centre agent interactions. Upload recordings of an agent speaking with a customer.</span>
              </div>
            </div>

            {/* Max files warning */}
            {maxFilesWarning && (
              <div className="mt-2 flex items-start gap-2 text-sm text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 p-2.5 rounded-lg border border-amber-100 dark:border-amber-800">
                <span className="font-bold">⚠</span>
                <span>Maximum {MAX_FILES} files allowed. Extra files were ignored.</span>
              </div>
            )}

            {/* File validation warnings */}
            {fileWarnings.length > 0 && (
              <div className="mt-2 space-y-1">
                {fileWarnings.map((warning, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 p-2.5 rounded-lg border border-amber-100 dark:border-amber-800">
                    <span className="font-bold">⚠</span>
                    <span>{warning}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Selected files with individual remove buttons */}
            {files.length > 0 && (
              <ul className="mt-3 space-y-1">
                {files.map((f, i) => (
                  <li key={`${f.name}:${f.size}`} className="flex items-center justify-between text-sm text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-900/20 px-3 py-1.5 rounded-lg">
                    <span className="truncate">✓ {f.name} ({(f.size / 1024 / 1024).toFixed(1)} MB)</span>
                    <button
                      type="button"
                      onClick={() => removeFile(i)}
                      className="ml-2 flex-shrink-0 text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                      aria-label={`Remove ${f.name}`}
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Time warning */}
            {showTimeWarning && files.length > 0 && (
              <div className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 p-2.5 rounded-lg border border-amber-100 dark:border-amber-800">
                <span className="font-bold">⚠</span>
                <span>
                  {files.length} file{files.length > 1 ? 's' : ''} selected ({totalSizeMB.toFixed(1)} MB total) — estimated processing time is {formatEstimatedTime(estimatedSeconds)}.
                </span>
              </div>
            )}
          </div>
        )}

        {/* Submit button */}
        {!result && (
          <div className="pt-2">
            <button
              onClick={handleSubmit}
              disabled={isLoading || !isFormValid}
              className="w-full bg-brand-blue text-white py-3 px-4 rounded-lg hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 dark:focus:ring-offset-gray-800 transition-all font-semibold shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isLoading
                ? `Evaluating ${files.length} file${files.length > 1 ? 's' : ''}…`
                : 'Submit Files for Evaluation'}
            </button>
            {!isFormValid && !isLoading && (
              <p className="mt-2 text-xs text-gray-400 dark:text-gray-500 text-center">
                {!agentId.trim() && files.length === 0
                  ? 'Enter an Agent ID and upload audio files to continue'
                  : !agentId.trim()
                  ? 'Enter an Agent ID to continue'
                  : 'Upload audio files to continue'}
              </p>
            )}
          </div>
        )}

        {/* Per-file progress rows */}
        {fileProgress.length > 0 && (
          <div className="space-y-2 pt-2">
            {isLoading && (
              <p className="text-xs text-gray-500 dark:text-gray-400 text-center font-medium">
                Estimated: {formatEstimatedTime(estimatedSeconds)}
              </p>
            )}
            {fileProgress.map((fp, i) => <FileStatusRow key={i} file={fp} />)}
          </div>
        )}

        {submitError && <p className="text-sm text-red-600 dark:text-red-400">{submitError}</p>}

        {/* Results */}
        {result && (
          <div className="space-y-3 pt-2 border-t border-gray-100 dark:border-gray-700 mt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Results</h3>
              <div className="flex gap-3 text-xs">
                <span className="text-green-600 dark:text-green-400 font-medium">✓ {result.succeeded} succeeded</span>
                {result.failed > 0 && <span className="text-red-600 dark:text-red-400 font-medium">✗ {result.failed} failed</span>}
              </div>
            </div>

            <div className="space-y-1.5">
              {fileProgress.map((fp, i) => <FileStatusRow key={i} file={fp} />)}
            </div>

            {result.results.map((item: BatchResultItemType, i: number) => (
              <BatchResultItem key={i} item={item} agentId={submittedAgentId} />
            ))}

            <button
              onClick={() => {
                setFiles([]);
                setResult(null);
                setFileProgress([]);
                setSubmitError(null);
                setAgentId('');
                setSubmittedAgentId('');
                setFileWarnings([]);
                setMaxFilesWarning(false);
              }}
              className="w-full mt-2 border border-brand-blue text-brand-blue dark:text-blue-400 dark:border-blue-500 py-2 px-4 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all text-sm font-medium"
            >
              Start New Batch
            </button>
          </div>
        )}
      </div>
    </div>
  );
}