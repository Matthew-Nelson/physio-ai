/**
 * AngleDisplay Component Tests
 *
 * Tests the real-time angle display component used during ROM capture.
 * Covers:
 * - Angle rendering and formatting
 * - Clinical interpretation color coding
 * - Progress bar calculations
 * - Confidence indicators
 * - Status text states
 */

import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AngleDisplay } from '../AngleDisplay';

// Mock the movement-config module
jest.mock('../../../lib/rom/movement-config', () => ({
  getClinicalInterpretation: jest.fn((angle: number, movementType: string) => {
    // Simplified interpretation logic for testing
    if (angle >= 150) return { category: 'Normal', color: 'green' };
    if (angle >= 120) return { category: 'Functional', color: 'yellow' };
    if (angle >= 90) return { category: 'Limited', color: 'orange' };
    return { category: 'Severe', color: 'red' };
  }),
}));

describe('AngleDisplay', () => {
  const defaultProps = {
    currentAngle: 145,
    targetMin: 120,
    targetMax: 180,
    confidence: 0.85,
    movementType: 'shoulder-flexion' as const,
  };

  describe('Angle Rendering', () => {
    it('should display the current angle with degree symbol', () => {
      render(<AngleDisplay {...defaultProps} />);
      expect(screen.getByText('145°')).toBeInTheDocument();
    });

    it('should display "--°" when angle is null', () => {
      render(<AngleDisplay {...defaultProps} currentAngle={null} />);
      expect(screen.getByText('--°')).toBeInTheDocument();
    });

    it('should round angles to whole numbers', () => {
      render(<AngleDisplay {...defaultProps} currentAngle={145.7} />);
      expect(screen.getByText('146°')).toBeInTheDocument();
    });

    it('should handle zero angle', () => {
      const { container } = render(<AngleDisplay {...defaultProps} currentAngle={0} />);
      // Check the main angle display (large font), not the scale markers
      const mainAngle = container.querySelector('.text-5xl');
      expect(mainAngle).toHaveTextContent('0°');
    });
  });

  describe('Target Range Display', () => {
    it('should display target range', () => {
      render(<AngleDisplay {...defaultProps} />);
      expect(screen.getByText(/Target Range:/)).toBeInTheDocument();
      expect(screen.getByText(/120° - 180°/)).toBeInTheDocument();
    });

    it('should show progress bar labels', () => {
      render(<AngleDisplay {...defaultProps} />);
      expect(screen.getByText('0°')).toBeInTheDocument();
      expect(screen.getByText('120°')).toBeInTheDocument();
      expect(screen.getByText('180°')).toBeInTheDocument();
    });
  });

  describe('Clinical Interpretation', () => {
    it('should show Normal badge for high angles', () => {
      render(<AngleDisplay {...defaultProps} currentAngle={160} />);
      expect(screen.getByText('Normal')).toBeInTheDocument();
    });

    it('should show Functional badge for medium angles', () => {
      render(<AngleDisplay {...defaultProps} currentAngle={130} />);
      expect(screen.getByText('Functional')).toBeInTheDocument();
    });

    it('should show Limited badge for lower angles', () => {
      render(<AngleDisplay {...defaultProps} currentAngle={100} />);
      expect(screen.getByText('Limited')).toBeInTheDocument();
    });

    it('should show Severe badge for very low angles', () => {
      render(<AngleDisplay {...defaultProps} currentAngle={60} />);
      expect(screen.getByText('Severe')).toBeInTheDocument();
    });

    it('should not show interpretation badge when angle is null', () => {
      render(<AngleDisplay {...defaultProps} currentAngle={null} />);
      expect(screen.queryByText('Normal')).not.toBeInTheDocument();
      expect(screen.queryByText('Functional')).not.toBeInTheDocument();
      expect(screen.queryByText('Limited')).not.toBeInTheDocument();
      expect(screen.queryByText('Severe')).not.toBeInTheDocument();
    });
  });

  describe('Status Text', () => {
    it('should show "In Range - Hold Steady" when angle is in target range', () => {
      render(<AngleDisplay {...defaultProps} currentAngle={150} />);
      expect(screen.getByText('In Range - Hold Steady')).toBeInTheDocument();
    });

    it('should show "Below Target" when angle is below target min', () => {
      render(<AngleDisplay {...defaultProps} currentAngle={100} />);
      expect(screen.getByText('Below Target')).toBeInTheDocument();
    });

    it('should show "Above Target" when angle exceeds target max', () => {
      render(<AngleDisplay {...defaultProps} currentAngle={190} />);
      expect(screen.getByText('Above Target')).toBeInTheDocument();
    });

    it('should show "No Detection" when angle is null', () => {
      render(<AngleDisplay {...defaultProps} currentAngle={null} />);
      expect(screen.getByText('No Detection')).toBeInTheDocument();
    });

    it('should show "Low Confidence" when confidence is below threshold', () => {
      render(<AngleDisplay {...defaultProps} confidence={0.3} />);
      expect(screen.getByText('Low Confidence')).toBeInTheDocument();
    });
  });

  describe('Confidence Indicator', () => {
    it('should show "High" confidence level for values >= 0.8', () => {
      render(<AngleDisplay {...defaultProps} confidence={0.9} />);
      expect(screen.getByText(/High/)).toBeInTheDocument();
      expect(screen.getByText(/90%/)).toBeInTheDocument();
    });

    it('should show "Medium" confidence level for values between 0.6 and 0.8', () => {
      render(<AngleDisplay {...defaultProps} confidence={0.7} />);
      expect(screen.getByText(/Medium/)).toBeInTheDocument();
      expect(screen.getByText(/70%/)).toBeInTheDocument();
    });

    it('should show "Low" confidence level for values < 0.6', () => {
      render(<AngleDisplay {...defaultProps} confidence={0.4} />);
      // Use more specific selector to avoid matching "Low Confidence" status text
      expect(screen.getByText(/Low \(40%\)/)).toBeInTheDocument();
    });
  });

  describe('Size Variants', () => {
    it('should render default size', () => {
      const { container } = render(<AngleDisplay {...defaultProps} />);
      expect(container.querySelector('.text-5xl')).toBeInTheDocument();
    });

    it('should render large size when specified', () => {
      const { container } = render(<AngleDisplay {...defaultProps} size="large" />);
      expect(container.querySelector('.text-7xl')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    it('should have proper semantic structure', () => {
      const { container } = render(<AngleDisplay {...defaultProps} />);
      // Check that the main angle is prominently displayed
      const angleDisplay = container.querySelector('.text-5xl');
      expect(angleDisplay).toBeInTheDocument();
    });
  });
});
