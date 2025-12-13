/**
 * CaptureControls Component Tests
 *
 * Tests the manual capture controls used during ROM assessment.
 * Covers:
 * - Button states (enabled/disabled)
 * - Capture button logic (confidence, stability)
 * - Keyboard shortcuts
 * - Callback invocations
 * - Visual feedback states
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { CaptureControls } from '../CaptureControls';

describe('CaptureControls', () => {
  const mockOnCapture = jest.fn();
  const mockOnRedo = jest.fn();
  const mockOnSkip = jest.fn();

  const defaultProps = {
    currentAngle: 145,
    confidence: 0.85,
    isStable: true,
    isCapturing: false,
    captureSuccess: false,
    onCapture: mockOnCapture,
    onRedo: mockOnRedo,
    onSkip: mockOnSkip,
    capturedFrames: [],
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Capture Button', () => {
    it('should render Capture button', () => {
      render(<CaptureControls {...defaultProps} />);
      expect(screen.getByRole('button', { name: /capture/i })).toBeInTheDocument();
    });

    it('should enable Capture button when conditions are met', () => {
      render(<CaptureControls {...defaultProps} />);
      const captureBtn = screen.getByRole('button', { name: /capture/i });
      expect(captureBtn).not.toBeDisabled();
    });

    it('should disable Capture button when angle is null', () => {
      render(<CaptureControls {...defaultProps} currentAngle={null} />);
      const captureBtn = screen.getByRole('button', { name: /no detection/i });
      expect(captureBtn).toBeDisabled();
    });

    it('should disable Capture button when confidence is low', () => {
      render(<CaptureControls {...defaultProps} confidence={0.5} />);
      const captureBtn = screen.getByRole('button', { name: /low confidence/i });
      expect(captureBtn).toBeDisabled();
    });

    it('should disable Capture button when not stable', () => {
      render(<CaptureControls {...defaultProps} isStable={false} />);
      const captureBtn = screen.getByRole('button', { name: /hold steady/i });
      expect(captureBtn).toBeDisabled();
    });

    it('should disable Capture button when capturing', () => {
      render(<CaptureControls {...defaultProps} isCapturing={true} />);
      const captureBtn = screen.getByRole('button', { name: /capturing/i });
      expect(captureBtn).toBeDisabled();
    });

    it('should show "Captured!" when capture succeeds', () => {
      render(<CaptureControls {...defaultProps} captureSuccess={true} />);
      expect(screen.getByRole('button', { name: /captured/i })).toBeInTheDocument();
    });

    it('should call onCapture with angle and frames when clicked', async () => {
      const user = userEvent.setup();
      const mockFrames = [{ t: 1000, landmarks: [], angles: {}, quality: {} }];
      render(<CaptureControls {...defaultProps} capturedFrames={mockFrames as any} />);

      const captureBtn = screen.getByRole('button', { name: /capture/i });
      await user.click(captureBtn);

      expect(mockOnCapture).toHaveBeenCalledWith(145, mockFrames);
    });

    it('should not call onCapture when button is disabled', async () => {
      const user = userEvent.setup();
      render(<CaptureControls {...defaultProps} currentAngle={null} />);

      const captureBtn = screen.getByRole('button', { name: /no detection/i });
      await user.click(captureBtn);

      expect(mockOnCapture).not.toHaveBeenCalled();
    });
  });

  describe('Redo Button', () => {
    it('should render Redo button', () => {
      render(<CaptureControls {...defaultProps} />);
      expect(screen.getByRole('button', { name: /redo/i })).toBeInTheDocument();
    });

    it('should call onRedo when clicked', async () => {
      const user = userEvent.setup();
      render(<CaptureControls {...defaultProps} />);

      const redoBtn = screen.getByRole('button', { name: /redo/i });
      await user.click(redoBtn);

      expect(mockOnRedo).toHaveBeenCalledTimes(1);
    });

    it('should disable Redo button when capturing', () => {
      render(<CaptureControls {...defaultProps} isCapturing={true} />);
      const redoBtn = screen.getByRole('button', { name: /redo/i });
      expect(redoBtn).toBeDisabled();
    });
  });

  describe('Skip Button', () => {
    it('should render Skip button', () => {
      render(<CaptureControls {...defaultProps} />);
      expect(screen.getByRole('button', { name: /skip/i })).toBeInTheDocument();
    });

    it('should call onSkip when clicked', async () => {
      const user = userEvent.setup();
      render(<CaptureControls {...defaultProps} />);

      const skipBtn = screen.getByRole('button', { name: /skip/i });
      await user.click(skipBtn);

      expect(mockOnSkip).toHaveBeenCalledTimes(1);
    });

    it('should show "Finish" when isLastMovement is true', () => {
      render(<CaptureControls {...defaultProps} isLastMovement={true} />);
      expect(screen.getByRole('button', { name: /finish/i })).toBeInTheDocument();
    });

    it('should disable Skip button when capturing', () => {
      render(<CaptureControls {...defaultProps} isCapturing={true} />);
      const skipBtn = screen.getByRole('button', { name: /skip/i });
      expect(skipBtn).toBeDisabled();
    });
  });

  describe('Keyboard Shortcuts', () => {
    it('should trigger capture on Space key', () => {
      render(<CaptureControls {...defaultProps} />);

      fireEvent.keyDown(window, { code: 'Space' });

      expect(mockOnCapture).toHaveBeenCalledTimes(1);
    });

    it('should not trigger capture on Space when button is disabled', () => {
      render(<CaptureControls {...defaultProps} currentAngle={null} />);

      fireEvent.keyDown(window, { code: 'Space' });

      expect(mockOnCapture).not.toHaveBeenCalled();
    });

    it('should trigger redo on R key', () => {
      render(<CaptureControls {...defaultProps} />);

      fireEvent.keyDown(window, { code: 'KeyR' });

      expect(mockOnRedo).toHaveBeenCalledTimes(1);
    });

    it('should trigger skip on S key', () => {
      render(<CaptureControls {...defaultProps} />);

      fireEvent.keyDown(window, { code: 'KeyS' });

      expect(mockOnSkip).toHaveBeenCalledTimes(1);
    });

    it('should not trigger shortcuts when typing in an input', () => {
      render(
        <div>
          <CaptureControls {...defaultProps} />
          <input data-testid="test-input" />
        </div>
      );

      const input = screen.getByTestId('test-input');
      fireEvent.keyDown(input, { code: 'Space', target: input });

      // Should not trigger because target is an input
      expect(mockOnCapture).not.toHaveBeenCalled();
    });
  });

  describe('Keyboard Shortcut Help Text', () => {
    it('should display keyboard shortcut help', () => {
      render(<CaptureControls {...defaultProps} />);

      expect(screen.getByText(/keyboard shortcuts/i)).toBeInTheDocument();
      expect(screen.getByText('Space')).toBeInTheDocument();
      expect(screen.getByText('R')).toBeInTheDocument();
      expect(screen.getByText('S')).toBeInTheDocument();
    });
  });

  describe('Status Indicators', () => {
    it('should show stability warning when not stable', () => {
      render(<CaptureControls {...defaultProps} isStable={false} />);
      expect(screen.getByText(/hold position to capture/i)).toBeInTheDocument();
    });

    it('should show ready indicator when capture is possible', () => {
      render(<CaptureControls {...defaultProps} />);
      expect(screen.getByText(/ready to capture/i)).toBeInTheDocument();
    });

    it('should not show stability warning when stable', () => {
      render(<CaptureControls {...defaultProps} isStable={true} />);
      expect(screen.queryByText(/hold position to capture/i)).not.toBeInTheDocument();
    });

    it('should not show ready indicator after capture success', () => {
      render(<CaptureControls {...defaultProps} captureSuccess={true} />);
      expect(screen.queryByText(/ready to capture/i)).not.toBeInTheDocument();
    });
  });
});
