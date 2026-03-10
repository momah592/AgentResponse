export interface GuardrailResult {
  passed: boolean;
  score: number;
  severity?: string;
  reason: string;
  violation_details?: any;
  offending_lines?: string[];
  pii_found?: string[];        // ← ADD
  missing_elements?: string[]; // ← ADD
}

export interface QualityMetric {
  score: number;
  reason: string;
}

export interface ResponseQualityMetric {
  relevance: QualityMetric;
  clarity: QualityMetric;
  conciseness: QualityMetric;
  confidence: number;
}

export interface Metrics {
  response_quality?: ResponseQualityMetric;
}

export interface EvaluationResponse {
  job_id: string;
  id: string;
  conversation_id: string;
  transcript: string;
  overall_score: number;
  compliance_status: 'PASSED' | 'FAILED' | 'WARNING';
  guardrails: Record<string, GuardrailResult>;
  evaluated_at: string;
  processing_time: {
    transcription: number;
    evaluation: number;
    redaction: number;
    total: number;
  };
  metrics?: Metrics;
}



export interface ConversationInput {
  audio_file: File;
  agent_id?: string;
  notes?: string;
}