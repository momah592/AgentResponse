import React from 'react';
import { EvaluationResponse } from '../types';

interface Props {
  processingTime: EvaluationResponse['processing_time'];
}

const ProcessingTime: React.FC<Props> = ({ processingTime: pt }) => (
  <div className="flex flex-wrap gap-4 text-xs text-gray-400 pt-4 border-t border-gray-100">
    <span>⏱ Total: <strong className="text-gray-500">{pt.total}s</strong></span>
    <span>🎙 Transcription: <strong className="text-gray-500">{pt.transcription}s</strong></span>
    {pt.annotation !== undefined && pt.annotation > 0 && (
      <span>✏️ Annotation: <strong className="text-gray-500">{pt.annotation}s</strong></span>
    )}
    <span>🤖 Evaluation: <strong className="text-gray-500">{pt.evaluation}s</strong></span>
    <span>🔒 Redaction: <strong className="text-gray-500">{pt.redaction}s</strong></span>
  </div>
);

export default ProcessingTime;