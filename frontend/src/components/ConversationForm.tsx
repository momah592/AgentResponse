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

const validateFile = (file: File): string | null => {
  if (!VALID_TYPES.includes(file.type)) {
    return 'Please upload an audio file (MP3, WAV, or M4A).';
  }
  if (file.size > MAX_SIZE_BYTES) {
    return `File exceeds ${MAX_SIZE_MB}MB limit.`;
  }
  return null;
};

const WaveformBars: React.FC<{ animated: boolean }> = ({ animated }) => (
  <>
    <style>{`
      @keyframes cg-wave {
        0%, 100% { transform: scaleY(0.3); }
        50% { transform: scaleY(1); }
      }
    `}</style>
    <div className="flex items-end justify-center gap-0.5 h-10 w-32">
      {[...Array(18)].map((_, i) => (
        <div
          key={i}
          className="w-1 rounded-full bg-blue-500"
          style={{
            height: '100%',
            transformOrigin: 'bottom',
            transform: animated ? undefined : `scaleY(${0.2 + Math.abs(Math.sin(i * 0.8)) * 0.8})`,
            animation: animated
              ? `cg-wave ${0.6 + (i % 4) * 0.15}s ease-in-out ${i * 0.04}s infinite`
              : 'none',
            opacity: animated ? 1 : 0.5,
          }}
        />
      ))}
    </div>
  </>
);

const ConversationForm: React.FC<ConversationFormProps> = ({ onSubmit, uploadError }) => {
  const [agentId, setAgentId] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState<{ agent_id?: string; audio_file?: string }>({});

  const handleFileChange = (file: File | null) => {
    setAudioFile(file);
    if (file) {
      const err = validateFile(file);
      setErrors(prev => ({ ...prev, audio_file: err ?? undefined }));
    } else {
      setErrors(prev => ({ ...prev, audio_file: 'Audio file is required' }));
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

  const validate = (): boolean => {
    const newErrors: { agent_id?: string; audio_file?: string } = {};
    if (!agentId.trim()) newErrors.agent_id = 'Agent ID is required';
    if (!audioFile) {
      newErrors.audio_file = 'Audio file is required';
    } else {
      const fileError = validateFile(audioFile);
      if (fileError) newErrors.audio_file = fileError;
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onSubmit({ agent_id: agentId, audio_file: audioFile! });
      setAgentId('');
      setAudioFile(null);
      setErrors({});
    }
  };

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
      <div className="px-6 py-5 border-b border-gray-100">
        <h2 className="text-lg font-semibold text-brand-blue">Submit Conversation for Evaluation</h2>
      </div>
      <div className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Upload rejection banner — shown when backend rejects the file */}
          {uploadError && (
            <div className="flex items-start gap-3 bg-red-50 border border-red-300 text-red-800 px-4 py-3 rounded-lg">
              <svg className="w-5 h-5 flex-shrink-0 mt-0.5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <div>
                <p className="font-semibold text-sm">File rejected</p>
                <p className="text-sm mt-0.5">{uploadError}</p>
                <p className="text-xs text-red-600 mt-1">Please upload a valid call centre recording and try again.</p>
              </div>
            </div>
          )}

          {/* Agent ID */}
          <div>
            <label htmlFor="agent_id" className="block text-sm font-medium text-gray-700 mb-1">
              Agent ID *
            </label>
            <input
              type="text"
              id="agent_id"
              value={agentId}
              onChange={e => setAgentId(e.target.value)}
              className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent transition-all ${
                errors.agent_id ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="e.g. A001"
            />
            {errors.agent_id && <p className="mt-1 text-sm text-red-600">{errors.agent_id}</p>}
            <p className="mt-1 text-xs text-gray-500">
              Enter the ID of the agent being evaluated. This is used to track performance over time.
            </p>
          </div>

          {/* Audio File Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Audio File *</label>

            {!audioFile ? (
              <label
                htmlFor="audio_file"
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                className={`flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer transition-all duration-200 ${
                  isDragging
                    ? 'border-brand-blue bg-blue-50 scale-[1.01]'
                    : 'border-blue-200 bg-gray-50 hover:bg-blue-50 hover:border-brand-blue'
                } ${errors.audio_file ? 'border-red-400' : ''}`}
              >
                <div className="flex flex-col items-center justify-center gap-3 pointer-events-none">
                  <WaveformBars animated={isDragging} />
                  <p className="text-sm text-gray-700 font-medium">
                    {isDragging ? 'Drop to upload' : 'Drag your audio file here or click to browse'}
                  </p>
                  <p className="text-xs text-gray-500">Supported formats: MP3, WAV, M4A. Max 200MB per file.</p>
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
              <div className="relative w-full p-6 bg-slate-50 border border-gray-200 rounded-xl shadow-sm">
                <div className="flex justify-between items-start mb-6">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-gray-900 truncate pr-4">{audioFile.name}</h3>
                    <p className="text-xs text-gray-500 mt-1">
                      {(audioFile.size / (1024 * 1024)).toFixed(2)} MB · Ready for evaluation
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAudioFile(null)}
                    className="text-sm font-semibold text-brand-blue hover:opacity-70 transition-opacity"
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
                        className="w-1 bg-blue-500 rounded-full"
                        style={{ height: `${heights[i % 10]}%` }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-3">
              <div className="flex items-start space-x-2 text-[11px] leading-relaxed text-gray-500 bg-blue-50/50 p-2.5 rounded-md border border-blue-100/50">
                <span className="text-blue-500 font-bold">ℹ</span>
                <span>
                  This system evaluates call centre agent interactions. Upload a recording of an agent speaking with a customer.
                </span>
              </div>
              {errors.audio_file && (
                <p className="mt-2 text-sm text-red-600 font-medium">{errors.audio_file}</p>
              )}
            </div>
          </div>

          {/* Submit */}
          <div className="pt-2">
            <button
              type="submit"
              className="w-full bg-brand-blue text-white py-3 px-4 rounded-md hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 transition-all font-semibold shadow-sm"
            >
              Submit for Evaluation
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ConversationForm;