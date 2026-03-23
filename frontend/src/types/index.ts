export type EndSentiment = 'satisfied' | 'neutral' | 'frustrated' | 'escalated';

export interface ResolutionMetric {
  resolution_success: boolean;
  resolution_score: number;
  initial_issue: string;
  resolution_summary: string;
  customer_end_sentiment: EndSentiment;
  confidence: number;
}

export interface SingleModelResult {
  passed: boolean;
  score: number;
  reason: string;
  offending_lines?: string[];
  confidence?: number;
}

export interface MetaJudgeResult {
  final_score: number;
  final_passed: boolean;
  agreed: boolean;
  reasoning: string;
  confidence: number;
}

export interface ModelComparison {
  [modelName: string]: SingleModelResult | MetaJudgeResult;
  meta_judge: MetaJudgeResult;
}

export interface LineViolation {
  line_text: string;
  violation_description: string;
}

export interface GuardrailResult {
  passed: boolean;
  score: number;
  severity?: string;
  reason: string;
  violation_details?: any;
  offending_lines?: string[];
  pii_found?: string[];
  missing_elements?: string[];
  confidence?: number;
  model_comparison?: ModelComparison;
  line_violations?: LineViolation[];
}

export interface QualityMetric {
  score: number;
  reason: string;
  offending_lines: string[];
}

export interface ResponseQualityMetric {
  relevance:   QualityMetric;
  clarity:     QualityMetric;
  conciseness: QualityMetric;
  confidence:  number;
}

export interface Metrics {
  resolution?:      ResolutionMetric;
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
  audio_url?: string;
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