import React, { useState, useRef } from 'react';

interface ConversationFormProps {
  onSubmit: (data: ConversationData) => void;
}

export interface ConversationData {
  agent_id: string;
  audio_file: File;
}

const ConversationForm: React.FC<ConversationFormProps> = ({ onSubmit }) => {
  const [formData, setFormData] = useState<{
    agent_id: string;
    audio_file: File | null;
  }>({
    agent_id: '',
    audio_file: null
  });
  const [errors, setErrors] = useState<Partial<Record<keyof ConversationData | 'audio_file', string>>>({});
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name as keyof ConversationData]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateAudioFile = (file: File): string | null => {
    const validTypes = ['audio/mpeg', 'audio/mp3'];
    const maxSize = 50 * 1024 * 1024; // 50MB

    if (!validTypes.includes(file.type) && !file.name.match(/\.mp3$/i)) {
      return 'Please upload a valid MP3 file';
    }

    if (file.size > maxSize) {
      return 'File size must be less than 50MB';
    }

    return null;
  };

  const handleFileSelect = (file: File) => {
    const error = validateAudioFile(file);
    
    if (error) {
      setErrors(prev => ({ ...prev, audio_file: error }));
      return;
    }

    setFormData(prev => ({ ...prev, audio_file: file }));
    setErrors(prev => ({ ...prev, audio_file: '' }));
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleRemoveFile = () => {
    setFormData(prev => ({ ...prev, audio_file: null }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof ConversationData | 'audio_file', string>> = {};
    
    if (!formData.agent_id.trim()) {
      newErrors.agent_id = 'Agent ID is required';
    }
    if (!formData.audio_file) {
      newErrors.audio_file = 'Audio file is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (validate() && formData.audio_file) {
      onSubmit({
        agent_id: formData.agent_id,
        audio_file: formData.audio_file
      });
      // Clear form after submission
      setFormData({ agent_id: '', audio_file: null });
      setErrors({});
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  return (
<div className="max-w-2xl mx-auto px-4">
  <div className="bg-white rounded-lg shadow-md p-8">
    {/*Header */}
    <div className="mb-8 pb-6 border-b border-gray-200">
      <div className="flex items-center gap-2">
        <div className="bg-primary text-white px-3 py-1 rounded font-bold text-xl">
          Agent Response
        </div>
      </div>
    </div>

      {/* Form Content */}
        <h2 className="text-2xl font-bold mb-6 text-gray-800">Submit Conversation for Evaluation</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Agent ID Field */}
          <div>
            <label htmlFor="agent_id" className="block text-sm font-medium text-gray-700 mb-1">
              Agent ID *
            </label>
            <input
              type="text"
              id="agent_id"
              name="agent_id"
              value={formData.agent_id}
              onChange={handleChange}
              className={`w-full px-4 py-2 border rounded-md focus:ring-2 focus:ring-primary focus:border-transparent ${
                errors.agent_id ? 'border-red-500' : 'border-gray-300'
              }`}
              placeholder="Enter agent ID"
            />
            {errors.agent_id && (
              <p className="mt-1 text-sm text-red-600">{errors.agent_id}</p>
            )}
          </div>

          {/* Audio File Upload Field */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Conversation Audio File *
            </label>
            
            {!formData.audio_file ? (
              <div
                onDragEnter={handleDragEnter}
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
                  isDragging 
                    ? 'border-primary bg-blue-50' 
                    : errors.audio_file 
                    ? 'border-red-500 bg-red-50' 
                    : 'border-gray-300 hover:border-primary hover:bg-gray-50'
                }`}
              >
                <div className="flex flex-col items-center">
                  <svg 
                    className={`w-12 h-12 mb-3 ${isDragging ? 'text-primary' : 'text-gray-400'}`} 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path 
                      strokeLinecap="round" 
                      strokeLinejoin="round" 
                      strokeWidth={2} 
                      d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" 
                    />
                  </svg>
                  <p className="text-sm text-gray-600 mb-1">
                    <span className="font-semibold text-primary">Click to upload</span> or drag and drop
                  </p>
                  <p className="text-xs text-gray-500">
                    MP3 (max 50MB)
                  </p>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".mp3,audio/mpeg"
                  onChange={handleFileInputChange}
                  className="hidden"
                />
              </div>
            ) : (
              <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <svg 
                      className="w-10 h-10 text-primary flex-shrink-0" 
                      fill="none" 
                      stroke="currentColor" 
                      viewBox="0 0 24 24"
                    >
                      <path 
                        strokeLinecap="round" 
                        strokeLinejoin="round" 
                        strokeWidth={2} 
                        d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" 
                      />
                    </svg>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {formData.audio_file.name}
                      </p>
                      <p className="text-xs text-gray-500">
                        {formatFileSize(formData.audio_file.size)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    className="ml-4 text-red-600 hover:text-red-800 flex-shrink-0"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
            )}
            
            {errors.audio_file && (
              <p className="mt-1 text-sm text-red-600">{errors.audio_file}</p>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-4">
            <button
              type="submit"
              className="w-full bg-primary text-white py-2 px-4 rounded-md hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 transition-colors font-medium"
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