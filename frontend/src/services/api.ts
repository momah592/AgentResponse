import axios from 'axios';
import { EvaluationResponse } from '../types';

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:8000/api/v1',
});

export interface ConversationInput {
  agent_id: string;
  audio_file: File;
}
export interface BatchResultItem {
  filename: string;
  status: 'success' | 'failed';
  error?: string;
  [key: string]: any;
}

export interface BatchEvaluationResponse {
  batch_id: string;
  total: number;
  succeeded: number;
  failed: number;
  results: BatchResultItem[];
}

export const createBatchEvaluation = async (
  agentId: string,
  files: File[],
): Promise<BatchEvaluationResponse> => {
  const formData = new FormData();
  formData.append('agent_id', agentId);
  files.forEach(f => formData.append('audio_files', f));

  const response = await api.post(
    '/calls/batch-upload',
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return response.data;
};

export const createEvaluation = async (
  conversation: ConversationInput,
  jobId: string
): Promise<EvaluationResponse> => {
  try {
    const formData = new FormData();
    formData.append('agent_id', conversation.agent_id);
    formData.append('audio_file', conversation.audio_file);
    formData.append('job_id', jobId);

    const response = await api.post<EvaluationResponse>(
      '/calls/upload',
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
      if (error.response) {
        const errorMessage =
          error.response.data?.detail ||
          error.response.data?.message ||
          `Server error: ${error.response.status}`;
        throw new Error(errorMessage);
      } else if (error.request) {
        throw new Error('No response from server. Please check your connection.');
      }
    }
    throw new Error('An unexpected error occurred');
  }
};
export interface RecentEvaluationItem {
  id: string;
  agent_id: string;
  score: number;
  status: string;
  evaluated_at: string;
}
 
export interface DashboardStats {
  total_evaluations: number;
  average_score: number;
  compliance_rate: number;
  top_agent_id: string | null;
  top_agent_score: number | null;
  recent_evaluations: RecentEvaluationItem[];
}
 
export const getDashboardStats = async (): Promise<DashboardStats> => {
  const { data } = await api.get('/analytics/dashboard');
  return data;
};

export interface TopAgent {
  agent_id: string;
  average_score: number;
  total_evaluations: number;
}

export const getTopAgents = async (): Promise<TopAgent[]> => {
  const { data } = await api.get('/analytics/top-agents');
  return data;
};
 


export interface AgentAnalyticsResponse {
  agent_id: string;
  total_evaluations: number;
  average_score: number;
  compliance_rate: number;
  evaluations: {
    items: { id: string; score: number; status: string; evaluated_at: string }[];
    total: number;
    page: number;
    page_size: number;
  };
}

export const getAgentAnalytics = async (agentId: string): Promise<AgentAnalyticsResponse> => {
  const { data } = await api.get(`/analytics/agent/${agentId}`);
  return data;
};

export interface GuardrailAverageItem {
  guardrail_name: string;
  average_score: number;
}

export interface AgentGuardrailAveragesResponse {
  agent_id: string;
  guardrail_averages: GuardrailAverageItem[];
}

export const getAgentGuardrailAverages = async (agentId: string): Promise<AgentGuardrailAveragesResponse> => {
  const { data } = await api.get(`/analytics/agent/${agentId}/guardrails`);
  return data;
};

export interface GlobalEvaluationItem {
  id: string;
  agent_id: string;
  score: number;
  status: string;
  evaluated_at: string;
}

export interface GlobalEvaluationListResponse {
  items: GlobalEvaluationItem[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export const listEvaluations = async (params: {
  page?: number;
  page_size?: number;
  agent_id?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
}): Promise<GlobalEvaluationListResponse> => {
  const { data } = await api.get('/evaluations/evaluations', { params });
  return data;
};

export default api;