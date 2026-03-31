import React, { useState } from 'react';

interface ConversationFormProps {
  onSubmit: (data: ConversationData) => void;
}

export interface ConversationData {
  agent_id: string;
  audio_file: File;
}

const VALID_TYPES = ['audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/x-m4a', 'audio/webm'];
const MAX_SIZE_MB = 25;
const MAX_SIZE_BYTES = MAX_SIZE_MB * 1024 * 1024;

const validateFile = (file: File): string | null => {
  if (!VALID_TYPES.includes(file.type)) {
    return 'Please upload an audio file (MP3, WAV, M4A, or WebM).';
  }
  if (file.size > MAX_SIZE_BYTES) {
    return `File exceeds ${MAX_SIZE_MB}MB. Please trim the recording or use a compressed format.`;
  }
  return null;
};

const ConversationForm: React.FC<ConversationFormProps> = ({ onSubmit }) => {
  const [agentId, setAgentId] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<{ agent_id?: string; audio_file?: string }>({});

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

  const handleFileChange = (file: File | null) => {
    setAudioFile(file);
    if (file) {
      const err = validateFile(file);
      setErrors(prev => ({ ...prev, audio_file: err ?? undefined }));
    } else {
      setErrors(prev => ({ ...prev, audio_file: 'Audio file is required' }));
    }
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
        <form onSubmit={handleSubmit} className="space-y-4">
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
              className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent ${
                errors.agent_id ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Enter agent ID"
            />
            {errors.agent_id && <p className="mt-1 text-sm text-red-600">{errors.agent_id}</p>}
          </div>

          {/* Audio File Upload */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Audio File *
            </label>
            
            <label
              htmlFor="audio_file"
              className={`flex flex-col items-center justify-center w-full h-48 border-2 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition-colors ${
                errors.audio_file ? 'border-red-400' : 'border-blue-300'
              }`}
            >
              <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center px-4">
                <div className="p-3 mb-3 bg-blue-100 rounded-full">
                  <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                </div>
                <p className="text-sm text-gray-700 font-medium">
                  {audioFile ? `Selected: ${audioFile.name}` : 'Drag your MP3 here or click to browse'}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Supports MP3, WAV, M4A (max {MAX_SIZE_MB}MB)
                </p>
              </div>
              <input
                type="file"
                id="audio_file"
                className="hidden"
                accept=".mp3,.wav,.m4a,.webm"
                onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
              />
            </label>
            {errors.audio_file && <p className="mt-2 text-sm text-red-600">{errors.audio_file}</p>}
          </div>

          {/* Submit */}
          <div className="pt-4">
            <button
              type="submit"
              className="w-full bg-brand-blue text-white py-2 px-4 rounded-md hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-brand-blue focus:ring-offset-2 transition-opacity font-medium"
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