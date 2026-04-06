import api from '../services/api';

interface Props {
  evaluationId?: string;
  agentId?: string;
}

export default function ExportReportButton({ evaluationId, agentId }: Props) {

  const formatDate = () => {
    const date = new Date();
    const day = String(date.getDate()).padStart(2, '0');
    const month = date.toLocaleString('en-US', { month: 'short' });
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const handleExport = async () => {
    try {
      let url: string;
      let filename: string;
      const timestamp = formatDate();

      if (evaluationId) {
        url = `/reports/evaluation/${evaluationId}`;
        filename = `Agent_${agentId || 'Unknown'}_Evaluation_${timestamp}.docx`;
      } else if (agentId) {
        url = `/reports/agent/${agentId}`;
        filename = `Agent_${agentId}_Summary_${timestamp}.docx`;
      } else {
        throw new Error('No evaluationId or agentId provided');
      }

      const { data: blob } = await api.get(url, {
        responseType: 'blob',
      });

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
    }
  };

  return (
    <button
      onClick={handleExport}
      className="inline-flex items-center gap-2 px-4 py-2 bg-brand-blue text-white rounded-md text-sm font-medium hover:opacity-90 transition-opacity"
    >
      <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
      </svg>
      <span>Export</span>
    </button>
  );
}