export interface GuardrailResult {
  passed: boolean;
  score: number;
  severity?: string;
  reason: string;
  violation_details?: any;
  offending_lines?: string[];  // ← NEW: specific lines that caused the violation
}

export interface EvaluationResponse {
  id: string;
  conversation_id: string;
  transcript: string;
  overall_score: number;
  compliance_status: string;
  
  guardrails: {
    pii_detection: GuardrailResult;
    tone_analysis: GuardrailResult;
    completeness: GuardrailResult;
    accuracy: GuardrailResult;
    profanity_check: GuardrailResult;
  };
  
  evaluated_at: string;
  
  processing_time: {
    transcription: number;
    evaluation: number;
    redaction: number;
    total: number;
  };
}