import React, { useState } from 'react';

interface ConversationFormProps {
  onSubmit: (data: ConversationData) => void;
}

export interface ConversationData {
  agent_id: string;
  audio_file: File;
}

const ConversationForm: React.FC<ConversationFormProps> = ({ onSubmit }) => {
  const [agentId, setAgentId] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<{ agent_id?: string; audio_file?: string }>({});

  const validate = (): boolean => {
    const newErrors: { agent_id?: string; audio_file?: string } = {};
    if (!agentId.trim()) newErrors.agent_id = 'Agent ID is required';
    if (!audioFile) newErrors.audio_file = 'Audio file is required';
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
      {/* Citi Brand Header */}
      <div className="bg-[#003A70] px-6 py-5">
        <div className="flex items-center justify-between">
          <div className="flex flex-col">
            <span className="text-white font-bold text-3xl tracking-tighter leading-none">citi</span>
            <div className="h-1 w-11 bg-[#ED1C24] mt-1"></div>
          </div>
          <span className="text-blue-100 text-xs font-medium uppercase tracking-wider">Internal Use Only</span>
        </div>
      </div>

      {/* Form Content */}
      <div className="p-6">
        <h2 className="text-2xl font-bold mb-6 text-gray-800">Submit Conversation for Evaluation</h2>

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
              className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-[#003A70] focus:border-transparent ${
                errors.agent_id ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Enter agent ID"
            />
            {errors.agent_id && <p className="mt-1 text-sm text-red-600">{errors.agent_id}</p>}
          </div>

          {/* Audio File Upload */}
          <div>
            <label htmlFor="audio_file" className="block text-sm font-medium text-gray-700 mb-1">
              Audio File *
            </label>
            <input
              type="file"
              id="audio_file"
              accept="audio/*"
              onChange={e => setAudioFile(e.target.files?.[0] || null)}
              className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-[#003A70] focus:border-transparent ${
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
              className="w-full bg-[#003A70] text-white py-2 px-4 rounded-md hover:bg-[#002850] focus:outline-none focus:ring-2 focus:ring-[#003A70] focus:ring-offset-2 transition-colors font-medium"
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