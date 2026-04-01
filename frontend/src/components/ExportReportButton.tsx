import { useState } from 'react';
import api from '../services/api';

interface Props {
  evaluationId?: string;
  agentId?: string;
}

export default function ExportReportButton({ evaluationId, agentId }: Props) {
  const [loading, setLoading] = useState(false);

  const handleExport = async () => {
    setLoading(true);
    try {
      // Build URL based on which prop is provided
      let url: string;
      let filename: string;

      if (evaluationId) {
        url = `/reports/evaluation/${evaluationId}`;
        filename = `evaluation-${evaluationId}.docx`;
      } else if (agentId) {
        url = `/reports/agent/${agentId}`;
        filename = `agent-report-${agentId}.docx`;
      } else {
        throw new Error('No evaluationId or agentId provided');
      }

      // Fetch the blob
      const { data: blob } = await api.get(url, {
        responseType: 'blob',
      });

      // Create object URL and trigger download
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objectUrl);
    } catch {
      alert('Export failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleExport}
      disabled={loading}
      className="bg-blue-900 text-white px-4 py-2 rounded font-medium hover:bg-blue-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {loading ? 'Exporting...' : 'Export Report'}
    </button>
  );
}