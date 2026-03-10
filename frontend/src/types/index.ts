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

export interface GuardrailResult {
  passed: boolean;
  score: number;
  severity?: string;
  reason: string;
  violation_details?: any;
  offending_lines?: string[];
  pii_found?: string[];        // ← ADD
  missing_elements?: string[]; // ← ADD
  model_comparison?: ModelComparison;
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