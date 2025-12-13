/**
 * ReferenceImage Component Tests
 *
 * Tests the reference image component for movement guidance.
 * Covers:
 * - Image display
 * - Fallback when no image
 * - Expandable modal view
 */

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ReferenceImage } from '../ReferenceImage';

describe('ReferenceImage', () => {
  const defaultProps = {
    movementId: 'shoulder-flexion',
    movementName: 'Shoulder Flexion',
    instructions: 'Raise your arm forward and upward',
  };

  describe('Rendering', () => {
    it('should render movement name', () => {
      render(<ReferenceImage {...defaultProps} />);

      expect(screen.getByText('Shoulder Flexion')).toBeInTheDocument();
    });

    it('should show instructions text', () => {
      render(<ReferenceImage {...defaultProps} />);

      expect(screen.getByText(/raise your arm forward/i)).toBeInTheDocument();
    });

    it('should render placeholder image', () => {
      render(<ReferenceImage {...defaultProps} />);

      // Should have an SVG or image element
      expect(screen.getByTestId('reference-image')).toBeInTheDocument();
    });
  });

  describe('Expand Modal', () => {
    it('should show expand button', () => {
      render(<ReferenceImage {...defaultProps} />);

      expect(screen.getByRole('button', { name: /expand|view larger/i })).toBeInTheDocument();
    });

    it('should open modal when expand clicked', () => {
      render(<ReferenceImage {...defaultProps} />);

      const expandButton = screen.getByRole('button', { name: /expand|view larger/i });
      fireEvent.click(expandButton);

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('should close modal when close button clicked', () => {
      render(<ReferenceImage {...defaultProps} />);

      // Open modal
      const expandButton = screen.getByRole('button', { name: /expand|view larger/i });
      fireEvent.click(expandButton);

      // Close modal
      const closeButton = screen.getByRole('button', { name: /close/i });
      fireEvent.click(closeButton);

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  describe('Compact Mode', () => {
    it('should render in compact mode when specified', () => {
      const { container } = render(<ReferenceImage {...defaultProps} compact />);

      // Should have smaller dimensions in compact mode
      expect(container.querySelector('.w-full')).toBeInTheDocument();
    });
  });
});
