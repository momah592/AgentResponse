export interface GuardrailResult {
  passed: boolean;
  score: number;
  severity?: string;
  reason: string;
  violation_details?: any;
}

export interface EvaluationResponse {
  id: string;
  conversation_id: string;
  transcript: string;  // ← ADDED: Backend returns this
  overall_score: number;
  compliance_status: string;  // ← CHANGED: Not limited to 'PASSED' | 'FAILED'
  
  // ← CHANGED: Object, not array
  guardrails: {
    pii_detection: GuardrailResult;
    tone_analysis: GuardrailResult;
    completeness: GuardrailResult;
    accuracy: GuardrailResult;
    profanity_check: GuardrailResult;
  };
  
  evaluated_at: string;  // ← ADDED
  
  // ← ADDED: Processing time info
  processing_time: {
    transcription: number;
    evaluation: number;
    redaction: number;
    total: number;
  };
}