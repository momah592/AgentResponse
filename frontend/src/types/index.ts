export interface SingleModelResult {
  passed: boolean;
  score: number;
  reason: string;
}
export interface MetaJudgeResult {
  agreed: boolean;
  final_passed: boolean;
  final_score: number;
  confidence: number;
  reasoning: string;
}
export interface ModelComparison {
  model_a: SingleModelResult;
  model_b: SingleModelResult;
  agreement: boolean;
  meta_judge: MetaJudgeResult;
  [key: string]: SingleModelResult | MetaJudgeResult | boolean;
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
export type EndSentiment = 'satisfied' | 'neutral' | 'frustrated' | 'escalated';
export interface ResolutionMetric {
  resolution_success: boolean;
  resolution_score: number;
  initial_issue: string;
  resolution_summary: string;
  customer_end_sentiment: EndSentiment;
  confidence: number;
}
export interface Metrics {
  resolution?:       ResolutionMetric;
  response_quality?: ResponseQualityMetric;
}

// Added for [Backend] Customer Input Context Guardrail
// Surfaces context about the customer's behaviour — informational only, not an agent score.
export interface CustomerContext {
  customer_sentiment: 'cooperative' | 'neutral' | 'hostile';
  problem_clarity: 'clear' | 'vague' | 'incoherent';
  context_summary: string;
  informational: true;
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
  warning?: string;
  processing_time: {
    transcription: number;
    annotation?: number;
    evaluation: number;
    redaction: number;
    total: number;
  };
  suggestions?: Array<{
    guardrail: string;
    issue: string;
    suggestion: string;
    priority: 'high' | 'medium' | 'low';
  }>;
  metrics?: Metrics;
  customer_context?: CustomerContext;
}
