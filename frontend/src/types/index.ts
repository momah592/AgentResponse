export interface GuardrailResult {
  passed: boolean;
  score: number;
  severity?: string;
  reason: string;
  violation_details?: any;
  offending_lines?: string[];
  pii_found?: string[];
  missing_elements?: string[];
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
  //resolution?:       ResolutionMetric;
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

  suggestions?: Array<{
  guardrail: string;
  issue:     string;
  suggestion: string;
  priority:  'high' | 'medium' | 'low';
}>

  metrics?: Metrics;
}