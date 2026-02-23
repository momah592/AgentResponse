import axios from 'axios';
import { EvaluationResponse } from '../types';

// Create axios instance with base URL
const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8000/api/v1',  // ← CHANGED: Added /api/v1
});

// Input interface for creating evaluations
export interface ConversationInput {
  agent_id: string;
  audio_file: File;
}

// API Functions
export const createEvaluation = async (
  conversation: ConversationInput
): Promise<EvaluationResponse> => {
  try {
    // Create FormData for file upload
    const formData = new FormData();
    formData.append('agent_id', conversation.agent_id);
    formData.append('audio_file', conversation.audio_file);

    const response = await api.post<EvaluationResponse>(
      '/calls/upload',  // ← CHANGED: Removed /api/v1
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      // Handle different error types
      if (error.response) {
        // Server responded with error status (4xx, 5xx)
        const errorMessage = error.response.data?.detail || 
                            error.response.data?.message ||
                            `Server error: ${error.response.status}`;
        throw new Error(errorMessage);
      } else if (error.request) {
        // Request made but no response received
        throw new Error('No response from server. Please check your connection.');
      }
    }
    // Something else happened
    throw new Error('An unexpected error occurred');
  }
};

export default api;