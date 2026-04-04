import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { GlobalHistoryTable } from '../History/GlobalHistoryTable';
import { listEvaluations } from '../../services/api';

jest.mock('../../services/api', () => ({
  listEvaluations: jest.fn(),
}));

const mockListEvaluations = listEvaluations as jest.Mock;

const mockResponse = {
  items: [
    { id: 'eval-1', agent_id: 'A001', score: 8.5, status: 'PASSED', evaluated_at: '2024-01-15T10:30:00Z' },
    { id: 'eval-2', agent_id: 'A002', score: 4.2, status: 'FAILED', evaluated_at: '2024-01-14T09:00:00Z' },
    { id: 'eval-3', agent_id: 'A003', score: 6.8, status: 'WARNING', evaluated_at: '2024-01-13T08:00:00Z' },
  ],
  total: 3,
  page: 1,
  page_size: 20,
  total_pages: 1,
};

describe('GlobalHistoryTable', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockListEvaluations.mockResolvedValue(mockResponse);
  });

  describe('Loading state', () => {
    it('shows loading spinner while fetching', () => {
      mockListEvaluations.mockImplementation(() => new Promise(() => {}));
      render(<GlobalHistoryTable />);
      expect(screen.getByText(/Loading/i)).toBeInTheDocument();
    });
  });

  describe('Error state', () => {
    it('shows error message when API fails', async () => {
      mockListEvaluations.mockRejectedValue(new Error('Network error'));
      render(<GlobalHistoryTable />);
      await waitFor(() => {
        expect(screen.getByText('Failed to load evaluations.')).toBeInTheDocument();
      });
    });
  });

  describe('Success state', () => {
    it('renders table headers', async () => {
      render(<GlobalHistoryTable />);
      await waitFor(() => {
        expect(screen.getAllByText(/Agent/i).length).toBeGreaterThanOrEqual(1);
        expect(screen.getAllByText(/Score/i).length).toBeGreaterThanOrEqual(1);
        expect(screen.getAllByText(/Status/i).length).toBeGreaterThanOrEqual(1);
      });
    });

    it('renders evaluation rows', async () => {
      render(<GlobalHistoryTable />);
      await waitFor(() => {
        expect(screen.getByText('A001')).toBeInTheDocument();
        expect(screen.getByText('A002')).toBeInTheDocument();
        expect(screen.getByText('A003')).toBeInTheDocument();
      });
    });

    it('renders PASSED status', async () => {
      render(<GlobalHistoryTable />);
      await waitFor(() => {
        expect(screen.getByText('PASSED')).toBeInTheDocument();
      });
    });

    it('renders FAILED status', async () => {
      render(<GlobalHistoryTable />);
      await waitFor(() => {
        expect(screen.getByText('FAILED')).toBeInTheDocument();
      });
    });

    it('renders WARNING status', async () => {
      render(<GlobalHistoryTable />);
      await waitFor(() => {
        expect(screen.getByText('WARNING')).toBeInTheDocument();
      });
    });
  });

  describe('Filtering', () => {
    it('renders Agent ID filter input', async () => {
      render(<GlobalHistoryTable />);
      await waitFor(() => {
        expect(screen.getByPlaceholderText('Filter by agent...')).toBeInTheDocument();
      });
    });

    it('calls listEvaluations with agent filter on search', async () => {
      render(<GlobalHistoryTable />);
      await waitFor(() => screen.getByPlaceholderText('Filter by agent...'));
      fireEvent.change(screen.getByPlaceholderText('Filter by agent...'), { target: { value: 'A001' } });
      fireEvent.click(screen.getByRole('button', { name: /search/i }));
      await waitFor(() => {
        expect(mockListEvaluations).toHaveBeenCalledWith(
          expect.objectContaining({ agent_id: 'A001' })
        );
      });
    });

    it('triggers search on Enter key press', async () => {
      render(<GlobalHistoryTable />);
      await waitFor(() => screen.getByPlaceholderText('Filter by agent...'));
      fireEvent.change(screen.getByPlaceholderText('Filter by agent...'), { target: { value: 'A002' } });
      fireEvent.keyDown(screen.getByPlaceholderText('Filter by agent...'), { key: 'Enter' });
      await waitFor(() => {
        expect(mockListEvaluations).toHaveBeenCalledWith(
          expect.objectContaining({ agent_id: 'A002' })
        );
      });
    });
  });

  describe('onSelectEvaluation', () => {
    it('calls onSelectEvaluation when a row is clicked', async () => {
      const mockOnSelect = jest.fn();
      render(<GlobalHistoryTable onSelectEvaluation={mockOnSelect} />);
      await waitFor(() => screen.getByText('A001'));
      fireEvent.click(screen.getByText('A001').closest('tr')!);
      expect(mockOnSelect).toHaveBeenCalledWith('eval-1');
    });
  });
});
