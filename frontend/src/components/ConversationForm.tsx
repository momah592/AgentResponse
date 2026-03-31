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
            <p className="mt-1 text-xs text-gray-500">
              Enter the ID of the agent being evaluated. This is used to track performance over time.
            </p>
          </div>

          {/* Audio File Upload */}
          <div>
            <label htmlFor="audio_file" className="block text-sm font-medium text-gray-700 mb-1">
              Audio File *
            </label>

            <div className="mb-2 p-3 bg-blue-50 border border-blue-200 rounded-md text-sm text-blue-800">
              <span className="font-medium">ℹ</span>{' '}
              This system evaluates call centre agent interactions. Upload a recording of an agent speaking with a customer.
              <br />
              <span className="text-xs">
                Supported formats: MP3, WAV, M4A, WebM. Max size: 25MB.
              </span>
            </div>

            <input
              type="file"
              id="audio_file"
              accept=".mp3,.wav,.m4a,.webm"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                setAudioFile(file);

                if (file) {
                  const err = validateFile(file);
                  setErrors(prev => ({
                    ...prev,
                    audio_file: err ?? undefined
                  }));
                } else {
                  setErrors(prev => ({
                    ...prev,
                    audio_file: 'Audio file is required'
                  }));
                }
              }}
              className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-brand-blue focus:border-transparent ${
                errors.audio_file ? 'border-red-500' : 'border-gray-300'
              }`}
            />
            {audioFile && <p className="mt-1 text-sm text-green-600">Selected: {audioFile.name}</p>}
            {errors.audio_file && <p className="mt-1 text-sm text-red-600">{errors.audio_file}</p>}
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