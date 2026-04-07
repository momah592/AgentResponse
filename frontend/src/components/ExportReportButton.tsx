import api from '../services/api';

interface Props {
  evaluationId?: string;
  agentId?: string;
  fullWidth?: boolean;
  evaluationDate?: string;
}

export default function ExportReportButton({ evaluationId, agentId, fullWidth = false, evaluationDate }: Props) {

  const formatDate = (dateString?: string) => {
    const date = dateString ? new Date(dateString) : new Date();
    const day = String(date.getDate()).padStart(2, '0');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = months[date.getMonth()];
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
  };

  const handleExport = async () => {
    try {
      let url: string;
      let filename: string;
      
      // Use evaluation date if provided, otherwise fall back to current date
      const timestamp = evaluationDate ? formatDate(evaluationDate) : formatDate();

      if (evaluationId) {
        url = `/reports/evaluation/${evaluationId}`;
        filename = `Agent_${agentId || 'Unknown'}_Evaluation_${timestamp}.docx`;
      } else if (agentId) {
        url = `/reports/agent/${agentId}`;
        filename = `Agent_${agentId}_Summary_${formatDate()}.docx`;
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
      className={`inline-flex items-center justify-center gap-2 bg-brand-blue text-white rounded-lg text-sm font-medium hover:opacity-90 transition-opacity ${
        fullWidth ? 'w-full px-4 py-3' : 'px-4 py-2'
      }`}
    >
      <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
      </svg>
      <span>Export Report</span>
    </button>
  );
}