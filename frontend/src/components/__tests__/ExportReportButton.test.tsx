import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ExportReportButton from '../ExportReportButton';

// Mock the api module
jest.mock('../../services/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
  },
}));

import api from '../../services/api';

const mockApiGet = (api as any).get as jest.Mock;

describe('ExportReportButton', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Mock browser APIs needed for file download
    Object.defineProperty(global, 'URL', {
      writable: true,
      value: {
        createObjectURL: jest.fn().mockReturnValue('blob:http://localhost/fake-blob'),
        revokeObjectURL: jest.fn(),
      },
    });
  });

  it('renders "Export Report" button', () => {
    render(<ExportReportButton evaluationId="eval-123" />);
    expect(screen.getByText('Export Report')).toBeInTheDocument();
  });

  it('shows "Exporting..." while loading', async () => {
    mockApiGet.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ data: new Blob() }), 100))
    );
    render(<ExportReportButton evaluationId="eval-123" />);
    fireEvent.click(screen.getByText('Export Report'));
    expect(screen.getByText('Exporting...')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Export Report')).toBeInTheDocument());
  });

  it('is disabled while exporting', async () => {
    mockApiGet.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ data: new Blob() }), 100))
    );
    render(<ExportReportButton evaluationId="eval-123" />);
    fireEvent.click(screen.getByText('Export Report'));
    expect(screen.getByRole('button')).toBeDisabled();
    await waitFor(() => expect(screen.getByRole('button')).not.toBeDisabled());
  });

  it('calls api.get with evaluation endpoint when evaluationId is provided', async () => {
    mockApiGet.mockResolvedValue({ data: new Blob() });
    render(<ExportReportButton evaluationId="eval-123" />);
    fireEvent.click(screen.getByText('Export Report'));
    await waitFor(() => {
      expect(mockApiGet).toHaveBeenCalledWith(
        '/reports/evaluation/eval-123',
        expect.objectContaining({ responseType: 'blob' })
      );
    });
  });

  it('calls api.get with agent endpoint when agentId is provided', async () => {
    mockApiGet.mockResolvedValue({ data: new Blob() });
    render(<ExportReportButton agentId="agent-456" />);
    fireEvent.click(screen.getByText('Export Report'));
    await waitFor(() => {
      expect(mockApiGet).toHaveBeenCalledWith(
        '/reports/agent/agent-456',
        expect.objectContaining({ responseType: 'blob' })
      );
    });
  });

  it('shows alert when export fails', async () => {
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
    mockApiGet.mockRejectedValue(new Error('Network error'));
    render(<ExportReportButton evaluationId="eval-123" />);
    fireEvent.click(screen.getByText('Export Report'));
    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith('Export failed. Please try again.');
    });
    alertSpy.mockRestore();
  });

  it('re-enables button after failed export', async () => {
    const alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {});
    mockApiGet.mockRejectedValue(new Error('Network error'));
    render(<ExportReportButton evaluationId="eval-123" />);
    fireEvent.click(screen.getByText('Export Report'));
    await waitFor(() => expect(screen.getByRole('button')).not.toBeDisabled());
    alertSpy.mockRestore();
  });
});
