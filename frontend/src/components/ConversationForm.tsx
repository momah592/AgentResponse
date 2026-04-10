import React, { useState, DragEvent } from 'react';

interface ConversationFormProps {
  onSubmit: (data: ConversationData) => void;
  uploadError?: string | null;
}

export interface ConversationData {
  agent_id: string;
  audio_file: File;
}

const VALID_TYPES = ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/x-m4a', 'audio/webm'];
const MAX_SIZE_MB = 200;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

const BASE_SECONDS = 10;
const SECONDS_PER_MB = 3;

const validateFile = (file: File): string | null => {
  if (!VALID_TYPES.includes(file.type)) {
    return 'Please upload an audio file (MP3, WAV, or M4A).';
  }
  if (file.size > MAX_SIZE_BYTES) {
    return `File exceeds ${MAX_SIZE_MB}MB limit.`;
  }
  return null;
};

function estimateProcessingTime(file: File): number {
  const sizeMB = file.size / (1024 * 1024);
  return Math.ceil(BASE_SECONDS + sizeMB * SECONDS_PER_MB);
}

function formatEstimatedTime(seconds: number): string {
  if (seconds < 60) return `~${seconds}s`;
  const minutes = Math.ceil(seconds / 60);
  return `~${minutes} minute${minutes > 1 ? 's' : ''}`;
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

const ConversationForm: React.FC<ConversationFormProps> = ({ onSubmit, uploadError }) => {
  const [agentId, setAgentId] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFileChange = (file: File | null) => {
    if (file) {
      const err = validateFile(file);
      if (err) {
        setFileError(err);
        setAudioFile(null);
      } else {
        setFileError(null);
        setAudioFile(file);
      }
    } else {
      setFileError(null);
      setAudioFile(null);
    }
  };

  const onDragOver = (e: DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const onDragLeave = () => setIsDragging(false);
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileChange(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (agentId.trim() && audioFile) {
      onSubmit({ agent_id: agentId.trim(), audio_file: audioFile });
      setAgentId('');
      setAudioFile(null);
      setFileError(null);
    }
  };

  const estimatedSeconds = audioFile ? estimateProcessingTime(audioFile) : 0;
  const isFormValid = agentId.trim() !== '' && audioFile !== null && fileError === null;

  return (
    <div className="w-full bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
      <div className="px-6 py-5 border-b border-gray-100 dark:border-gray-700">
        <h2 className="text-lg font-semibold text-brand-blue dark:text-blue-400">Submit Conversation for Evaluation</h2>
      </div>
      <div className="p-6 space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Upload rejection banner */}
          {uploadError && (
            <div className="flex items-start gap-3 bg-red-50 dark:bg-red-900/30 border border-red-300 dark:border-red-800 text-red-800 dark:text-red-300 px-4 py-3 rounded-lg">
              <svg className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500 dark:text-red-400" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <div>
                <p className="font-semibold text-sm">File rejected</p>
                <p className="text-sm mt-0.5">{uploadError}</p>
                <p className="text-xs text-red-600 dark:text-red-400 mt-1">Please upload a valid call centre recording and try again.</p>
              </div>
            </div>
          )}

          {/* Agent ID */}
          <div>
            <label htmlFor="agent_id" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Agent ID *
            </label>
            <input
              type="text"
              id="agent_id"
              value={agentId}
              onChange={e => setAgentId(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent transition-all bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              placeholder="e.g. A001"
            />
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Enter the ID of the agent being evaluated. This is used to track performance over time.
            </p>
          </div>

          {/* Audio File Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Audio File *</label>

            {!audioFile ? (
              <label
                htmlFor="audio_file"
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                className={`flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-xl cursor-pointer transition-all duration-200 ${
                  isDragging
                    ? 'border-brand-blue bg-blue-50 dark:bg-blue-900/20 scale-[1.01]'
                    : 'border-blue-200 dark:border-blue-800 bg-gray-50 dark:bg-gray-700 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:border-brand-blue'
                } ${fileError ? 'border-red-400 dark:border-red-600' : ''}`}
              >
                <div className="flex flex-col items-center justify-center gap-3 pointer-events-none">
                  <CloudUploadIcon />
                  <p className="text-sm text-gray-700 dark:text-gray-300 font-medium">
                    {isDragging ? 'Drop to upload' : 'Drag your audio file here or click to browse'}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Supported formats: MP3, WAV, M4A. Max 200MB per file.</p>
                </div>
                <input
                  type="file"
                  id="audio_file"
                  className="hidden"
                  accept=".mp3,.wav,.m4a,.webm"
                  onChange={e => handleFileChange(e.target.files?.[0] || null)}
                />
              </label>
            ) : (
              <div className="relative w-full p-6 bg-slate-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl shadow-sm">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate pr-4">{audioFile.name}</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {(audioFile.size / (1024 * 1024)).toFixed(2)} MB · Ready for evaluation
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAudioFile(null)}
                    className="text-sm font-semibold text-brand-blue dark:text-blue-400 hover:opacity-70 transition-opacity"
                  >
                    Remove
                  </button>
                </div>

                <div className="flex items-end justify-between h-12 w-full px-2 opacity-60 pointer-events-none">
                  {[...Array(40)].map((_, i) => {
                    const heights = [20, 50, 80, 40, 60, 30, 90, 50, 70, 40];
                    return (
                      <div
                        key={i}
                        className="w-1 bg-blue-500 dark:bg-blue-400 rounded-full"
                        style={{ height: `${heights[i % 10]}%` }}
                      />
                    );
                  })}
                </div>

                <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-600 flex items-center justify-between">
                  <span className="text-xs text-gray-500 dark:text-gray-400">Estimated processing time</span>
                  <span className="text-xs font-medium text-gray-700 dark:text-gray-300">{formatEstimatedTime(estimatedSeconds)}</span>
                </div>
              </div>
            )}

            {/* File validation error */}
            {fileError && (
              <div className="mt-2 flex items-start gap-2 text-sm text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30 p-2.5 rounded-lg border border-amber-100 dark:border-amber-800">
                <span className="font-bold">⚠</span>
                <span>{fileError}</span>
              </div>
            )}

            <div className="mt-3">
              <div className="flex items-start space-x-2 text-[11px] leading-relaxed text-gray-500 dark:text-gray-400 bg-blue-50 dark:bg-blue-900/30 p-2.5 rounded-lg border border-blue-100 dark:border-blue-800">
                <span className="text-blue-500 dark:text-blue-400 font-bold">ℹ</span>
                <span>
                  This system evaluates call centre agent interactions. Upload a recording of an agent speaking with a customer.
                </span>
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={!isFormValid}
              className="w-full bg-brand-blue text-white py-3 px-4 rounded-lg hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 dark:focus:ring-offset-gray-800 transition-all font-semibold shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Submit for Evaluation
            </button>
            {!isFormValid && (
              <p className="mt-2 text-xs text-gray-400 dark:text-gray-500 text-center">
                {!agentId.trim() && !audioFile
                  ? 'Enter an Agent ID and upload an audio file to continue'
                  : !agentId.trim()
                  ? 'Enter an Agent ID to continue'
                  : 'Upload an audio file to continue'}
              </p>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};

export default ConversationForm;