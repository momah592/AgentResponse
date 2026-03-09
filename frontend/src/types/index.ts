export interface GuardrailResult {
  passed: boolean;
  score: number;
  severity?: string;
  reason: string;
  violation_details?: any;
  offending_lines?: string[];
  pii_found?: string[];        // ← ADD
  missing_elements?: string[]; // ← ADD
  confidence?: number;       // ← ADD
}

export interface EvaluationResponse {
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
}