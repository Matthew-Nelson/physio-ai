/**
 * ReviewScreen Component Tests
 *
 * Tests the ROM assessment review screen.
 * Covers:
 * - Captured measurements display
 * - Inline editing of angles
 * - Clinical interpretation display
 * - Measurement notes section (simplified from SOAP)
 * - Save/Cancel functionality
 */

import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ReviewScreen, CapturedMeasurement } from '../ReviewScreen';

// Mock movement config
jest.mock('../../../lib/rom/movement-config', () => ({
  getMovementConfig: jest.fn((id: string) => ({
    id,
    name: id === 'shoulder-flexion' ? 'Shoulder Flexion' : 'Knee Flexion',
    joint: id.startsWith('shoulder') ? 'Shoulder' : 'Knee',
    clinicalRanges: {
      severe: { min: 0, max: 60 },
      limited: { min: 60, max: 90 },
      functional: { min: 90, max: 120 },
      normal: { min: 120, max: 180 },
    },
  })),
  interpretROM: jest.fn((angle: number) => {
    if (angle >= 120) return 'normal';
    if (angle >= 90) return 'functional';
    if (angle >= 60) return 'limited';
    return 'severe';
  }),
}));

// Mock next/navigation
const mockBack = jest.fn();
const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    back: mockBack,
    push: mockPush,
  }),
}));

describe('ReviewScreen', () => {
  const mockMeasurements: CapturedMeasurement[] = [
    {
      movementType: 'shoulder-flexion',
      angle: 145,
      timestamp: Date.now(),
    },
    {
      movementType: 'knee-flexion',
      angle: 85,
      timestamp: Date.now(),
    },
  ];

  const defaultProps = {
    patientId: 'patient-123',
    measurements: mockMeasurements,
    onSave: jest.fn(),
    onCancel: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Rendering', () => {
    it('should display all captured measurements', () => {
      render(<ReviewScreen {...defaultProps} />);

      expect(screen.getByText('Shoulder Flexion')).toBeInTheDocument();
      expect(screen.getByText('Knee Flexion')).toBeInTheDocument();
    });

    it('should display angles with degree symbol', () => {
      render(<ReviewScreen {...defaultProps} />);

      expect(screen.getByText('145°')).toBeInTheDocument();
      expect(screen.getByText('85°')).toBeInTheDocument();
    });

    it('should display clinical interpretation badges', () => {
      render(<ReviewScreen {...defaultProps} />);

      expect(screen.getByText('Normal')).toBeInTheDocument();
      expect(screen.getByText('Limited')).toBeInTheDocument();
    });

    it('should show measurement count in header', () => {
      render(<ReviewScreen {...defaultProps} />);

      expect(screen.getByText(/2 measurements/i)).toBeInTheDocument();
    });
  });

  describe('Inline Editing', () => {
    it('should show edit button for each measurement', () => {
      render(<ReviewScreen {...defaultProps} />);

      const editButtons = screen.getAllByRole('button', { name: /edit/i });
      expect(editButtons).toHaveLength(2);
    });

    it('should enter edit mode when edit button clicked', () => {
      render(<ReviewScreen {...defaultProps} />);

      const editButtons = screen.getAllByRole('button', { name: /edit/i });
      fireEvent.click(editButtons[0]);

      expect(screen.getByRole('spinbutton')).toBeInTheDocument();
    });

    it('should update angle value when edited', async () => {
      render(<ReviewScreen {...defaultProps} />);

      const editButtons = screen.getAllByRole('button', { name: /edit/i });
      fireEvent.click(editButtons[0]);

      const input = screen.getByRole('spinbutton');
      fireEvent.change(input, { target: { value: '150' } });

      const saveButton = screen.getByRole('button', { name: /save edit/i });
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(screen.getByText('150°')).toBeInTheDocument();
      });
    });

    it('should cancel edit when cancel button clicked', () => {
      render(<ReviewScreen {...defaultProps} />);

      const editButtons = screen.getAllByRole('button', { name: /edit/i });
      fireEvent.click(editButtons[0]);

      const cancelButton = screen.getByRole('button', { name: /cancel edit/i });
      fireEvent.click(cancelButton);

      expect(screen.queryByRole('spinbutton')).not.toBeInTheDocument();
      expect(screen.getByText('145°')).toBeInTheDocument();
    });
  });

  describe('Measurement Notes', () => {
    it('should display measurement notes section', () => {
      render(<ReviewScreen {...defaultProps} />);

      expect(screen.getByText('Measurement Notes')).toBeInTheDocument();
      expect(screen.getByLabelText(/notes/i)).toBeInTheDocument();
    });

    it('should display info message about encounter documentation', () => {
      render(<ReviewScreen {...defaultProps} />);

      expect(screen.getByText(/full clinical documentation.*encounter level/i)).toBeInTheDocument();
    });

    it('should display measurement summary', () => {
      render(<ReviewScreen {...defaultProps} />);

      // Summary should show measurements
      expect(screen.getByText(/measurement summary/i)).toBeInTheDocument();
      expect(screen.getByText(/shoulder flexion.*145/i)).toBeInTheDocument();
    });

    it('should allow editing notes', () => {
      render(<ReviewScreen {...defaultProps} />);

      const notesInput = screen.getByLabelText(/notes/i);
      fireEvent.change(notesInput, { target: { value: 'Patient reported mild discomfort' } });

      expect(notesInput).toHaveValue('Patient reported mild discomfort');
    });
  });

  describe('Save Functionality', () => {
    it('should show save button', () => {
      render(<ReviewScreen {...defaultProps} />);

      expect(screen.getByRole('button', { name: /save measurements/i })).toBeInTheDocument();
    });

    it('should call onSave with measurements and notes', async () => {
      const onSave = jest.fn();
      render(<ReviewScreen {...defaultProps} onSave={onSave} />);

      const saveButton = screen.getByRole('button', { name: /save measurements/i });
      fireEvent.click(saveButton);

      await waitFor(() => {
        expect(onSave).toHaveBeenCalledWith(
          expect.objectContaining({
            measurements: expect.any(Array),
            notes: expect.objectContaining({ notes: expect.any(String) }),
          })
        );
      });
    });

    it('should disable save button when saving', async () => {
      const onSave = jest.fn((): Promise<void> => new Promise(resolve => setTimeout(resolve, 100)));
      render(<ReviewScreen {...defaultProps} onSave={onSave} />);

      const saveButton = screen.getByRole('button', { name: /save measurements/i });
      fireEvent.click(saveButton);

      expect(saveButton).toBeDisabled();
    });
  });

  describe('Cancel Functionality', () => {
    it('should show cancel button', () => {
      render(<ReviewScreen {...defaultProps} />);

      expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    });

    it('should show confirmation dialog when cancel clicked with changes', () => {
      render(<ReviewScreen {...defaultProps} />);

      // Make a change
      const notesInput = screen.getByLabelText(/notes/i);
      fireEvent.change(notesInput, { target: { value: 'Some notes' } });

      const cancelButton = screen.getByRole('button', { name: /^cancel$/i });
      fireEvent.click(cancelButton);

      // Look for the dialog heading specifically
      expect(screen.getByRole('heading', { name: /discard changes/i })).toBeInTheDocument();
    });

    it('should call onCancel when confirmed', async () => {
      const onCancel = jest.fn();
      render(<ReviewScreen {...defaultProps} onCancel={onCancel} />);

      const cancelButton = screen.getByRole('button', { name: /cancel/i });
      fireEvent.click(cancelButton);

      // If no changes made, should cancel directly or show dialog
      // Based on implementation, adjust this test
      await waitFor(() => {
        expect(onCancel).toHaveBeenCalled();
      });
    });
  });

  describe('Empty State', () => {
    it('should show empty state when no measurements', () => {
      render(<ReviewScreen {...defaultProps} measurements={[]} />);

      // Check for the heading specifically
      expect(screen.getByRole('heading', { name: /no measurements/i })).toBeInTheDocument();
    });
  });

  describe('Validation', () => {
    it('should validate angle range (0-180)', () => {
      render(<ReviewScreen {...defaultProps} />);

      const editButtons = screen.getAllByRole('button', { name: /edit/i });
      fireEvent.click(editButtons[0]);

      const input = screen.getByRole('spinbutton');
      fireEvent.change(input, { target: { value: '200' } });

      // Should show validation error or clamp value
      expect(input).toHaveAttribute('max', '180');
    });
  });
});
