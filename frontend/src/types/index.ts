export interface GuardrailResult{
name: string;
passed: boolean;
score?: number;
details?: string;

}

export interface EvaluationResponse{
id: string;
overall_score: number;
compliance_status: 'PASSED' | 'FAILED';
guardrails: GuardrailResult[];
  metrics: {
    effectiveness: Record<string, number>;
    efficiency: Record<string, number>;
  };

}