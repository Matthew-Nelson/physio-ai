'use client';

import React, { useState } from 'react';
import { Button, cn } from '@physio-ai/ui';
import { Maximize2, X, Info } from 'lucide-react';

export interface ReferenceImageProps {
  /** Movement ID for selecting the correct image */
  movementId: string;
  /** Movement name for caption */
  movementName: string;
  /** Instructions text */
  instructions: string;
  /** Compact mode for smaller display */
  compact?: boolean;
  /** Optional className */
  className?: string;
}

/**
 * Movement reference images by ID
 *
 * These are simple SVG illustrations showing the movement.
 * In production, replace with professional images/animations.
 */
const REFERENCE_IMAGES: Record<string, React.ReactNode> = {
  'shoulder-flexion': (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      {/* Body */}
      <circle cx="100" cy="50" r="20" fill="#94a3b8" /> {/* Head */}
      <line x1="100" y1="70" x2="100" y2="130" stroke="#64748b" strokeWidth="4" /> {/* Torso */}
      <line x1="100" y1="130" x2="80" y2="180" stroke="#64748b" strokeWidth="3" /> {/* Left leg */}
      <line x1="100" y1="130" x2="120" y2="180" stroke="#64748b" strokeWidth="3" /> {/* Right leg */}
      {/* Start position arm (gray) */}
      <line x1="100" y1="80" x2="60" y2="120" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
      {/* End position arm (green) */}
      <line x1="100" y1="80" x2="100" y2="30" stroke="#22c55e" strokeWidth="4" />
      <circle cx="100" cy="25" r="5" fill="#22c55e" /> {/* Hand */}
      {/* Arrow indicating movement */}
      <path d="M65 100 Q50 60 85 35" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
      <defs>
        <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
          <polygon points="0 0, 10 3.5, 0 7" fill="#3b82f6" />
        </marker>
      </defs>
    </svg>
  ),
  'shoulder-abduction': (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      <circle cx="100" cy="50" r="20" fill="#94a3b8" />
      <line x1="100" y1="70" x2="100" y2="130" stroke="#64748b" strokeWidth="4" />
      <line x1="100" y1="130" x2="80" y2="180" stroke="#64748b" strokeWidth="3" />
      <line x1="100" y1="130" x2="120" y2="180" stroke="#64748b" strokeWidth="3" />
      {/* Start position (gray) */}
      <line x1="100" y1="80" x2="60" y2="110" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
      {/* End position (green) - arm raised to side */}
      <line x1="100" y1="80" x2="40" y2="60" stroke="#22c55e" strokeWidth="4" />
      <circle cx="35" cy="58" r="5" fill="#22c55e" />
      {/* Arrow */}
      <path d="M55 105 Q30 90 38 65" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
    </svg>
  ),
  'shoulder-external-rotation': (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      <circle cx="100" cy="50" r="20" fill="#94a3b8" />
      <line x1="100" y1="70" x2="100" y2="130" stroke="#64748b" strokeWidth="4" />
      {/* Upper arm horizontal */}
      <line x1="100" y1="80" x2="50" y2="80" stroke="#64748b" strokeWidth="4" />
      {/* Forearm start (gray, pointing forward/down) */}
      <line x1="50" y1="80" x2="50" y2="130" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
      {/* Forearm end (green, rotated up) */}
      <line x1="50" y1="80" x2="50" y2="30" stroke="#22c55e" strokeWidth="4" />
      <circle cx="50" cy="25" r="5" fill="#22c55e" />
      {/* Rotation arrow */}
      <path d="M55 120 Q70 80 55 40" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
    </svg>
  ),
  'shoulder-internal-rotation': (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      <circle cx="100" cy="50" r="20" fill="#94a3b8" />
      <line x1="100" y1="70" x2="100" y2="130" stroke="#64748b" strokeWidth="4" />
      <line x1="100" y1="80" x2="50" y2="80" stroke="#64748b" strokeWidth="4" />
      {/* Forearm start (gray, pointing up) */}
      <line x1="50" y1="80" x2="50" y2="30" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
      {/* Forearm end (green, rotated down) */}
      <line x1="50" y1="80" x2="50" y2="130" stroke="#22c55e" strokeWidth="4" />
      <circle cx="50" cy="135" r="5" fill="#22c55e" />
      {/* Rotation arrow */}
      <path d="M55 40 Q70 80 55 120" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
    </svg>
  ),
  'elbow-flexion': (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      <circle cx="100" cy="50" r="20" fill="#94a3b8" />
      <line x1="100" y1="70" x2="100" y2="130" stroke="#64748b" strokeWidth="4" />
      {/* Upper arm */}
      <line x1="100" y1="80" x2="60" y2="100" stroke="#64748b" strokeWidth="4" />
      {/* Forearm start (gray, extended) */}
      <line x1="60" y1="100" x2="20" y2="120" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
      {/* Forearm end (green, flexed) */}
      <line x1="60" y1="100" x2="70" y2="60" stroke="#22c55e" strokeWidth="4" />
      <circle cx="72" cy="55" r="5" fill="#22c55e" />
      {/* Arrow */}
      <path d="M30 115 Q50 90 65 65" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
    </svg>
  ),
  'knee-flexion': (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      {/* Side view of person */}
      <circle cx="100" cy="30" r="15" fill="#94a3b8" /> {/* Head */}
      <line x1="100" y1="45" x2="100" y2="90" stroke="#64748b" strokeWidth="4" /> {/* Torso */}
      {/* Standing leg */}
      <line x1="100" y1="90" x2="100" y2="180" stroke="#64748b" strokeWidth="3" />
      {/* Thigh of moving leg */}
      <line x1="100" y1="90" x2="70" y2="130" stroke="#64748b" strokeWidth="3" />
      {/* Lower leg start (gray, extended) */}
      <line x1="70" y1="130" x2="70" y2="180" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
      {/* Lower leg end (green, flexed) */}
      <line x1="70" y1="130" x2="100" y2="160" stroke="#22c55e" strokeWidth="4" />
      <circle cx="105" cy="165" r="5" fill="#22c55e" />
      {/* Arrow */}
      <path d="M72 170 Q85 155 100 155" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
    </svg>
  ),
  'knee-extension': (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      {/* Seated person */}
      <circle cx="60" cy="50" r="15" fill="#94a3b8" />
      <line x1="60" y1="65" x2="60" y2="100" stroke="#64748b" strokeWidth="4" />
      {/* Seated position - thigh */}
      <line x1="60" y1="100" x2="120" y2="100" stroke="#64748b" strokeWidth="4" />
      {/* Lower leg start (gray, bent) */}
      <line x1="120" y1="100" x2="120" y2="160" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
      {/* Lower leg end (green, extended) */}
      <line x1="120" y1="100" x2="180" y2="100" stroke="#22c55e" strokeWidth="4" />
      <circle cx="185" cy="100" r="5" fill="#22c55e" />
      {/* Chair */}
      <rect x="40" y="105" width="40" height="60" fill="none" stroke="#94a3b8" strokeWidth="2" />
      {/* Arrow */}
      <path d="M125 150 Q150 130 175 105" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
    </svg>
  ),
  'hip-flexion': (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      <circle cx="100" cy="30" r="15" fill="#94a3b8" />
      <line x1="100" y1="45" x2="100" y2="90" stroke="#64748b" strokeWidth="4" />
      {/* Standing leg */}
      <line x1="100" y1="90" x2="100" y2="180" stroke="#64748b" strokeWidth="3" />
      {/* Start position - leg down (gray) */}
      <line x1="100" y1="90" x2="70" y2="180" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
      {/* End position - leg raised (green) */}
      <line x1="100" y1="90" x2="50" y2="100" stroke="#22c55e" strokeWidth="4" />
      <line x1="50" y1="100" x2="30" y2="130" stroke="#22c55e" strokeWidth="3" />
      <circle cx="25" cy="135" r="5" fill="#22c55e" />
      {/* Arrow */}
      <path d="M75 150 Q50 130 35 110" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
    </svg>
  ),
  'hip-abduction': (
    <svg viewBox="0 0 200 200" className="w-full h-full">
      {/* Front view */}
      <circle cx="100" cy="30" r="15" fill="#94a3b8" />
      <line x1="100" y1="45" x2="100" y2="90" stroke="#64748b" strokeWidth="4" />
      {/* Standing leg */}
      <line x1="100" y1="90" x2="120" y2="180" stroke="#64748b" strokeWidth="3" />
      {/* Start position (gray, leg together) */}
      <line x1="100" y1="90" x2="80" y2="180" stroke="#94a3b8" strokeWidth="3" strokeDasharray="4" />
      {/* End position (green, leg out to side) */}
      <line x1="100" y1="90" x2="30" y2="140" stroke="#22c55e" strokeWidth="4" />
      <circle cx="25" cy="145" r="5" fill="#22c55e" />
      {/* Arrow */}
      <path d="M75 160 Q50 150 35 135" fill="none" stroke="#3b82f6" strokeWidth="2" markerEnd="url(#arrowhead)" />
    </svg>
  ),
};

/**
 * ReferenceImage Component
 *
 * Displays a reference image/diagram for the movement with:
 * - Visual illustration of the movement
 * - Caption with movement name
 * - Expandable modal for larger view
 */
export function ReferenceImage({
  movementId,
  movementName,
  instructions,
  compact = false,
  className,
}: ReferenceImageProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const image = REFERENCE_IMAGES[movementId];

  return (
    <>
      <div
        className={cn(
          'bg-gray-50 rounded-lg border overflow-hidden w-full',
          compact ? 'p-2' : 'p-4',
          className
        )}
      >
        {/* Image container */}
        <div
          data-testid="reference-image"
          className={cn(
            'relative bg-white rounded border flex items-center justify-center',
            compact ? 'h-32' : 'h-48'
          )}
        >
          {image || (
            <div className="text-center text-muted-foreground">
              <Info className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <span className="text-sm">Reference image not available</span>
            </div>
          )}
        </div>

        {/* Caption and expand button */}
        <div className="mt-2 flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <h4 className="font-medium text-sm truncate">{movementName}</h4>
            {!compact && (
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                {instructions}
              </p>
            )}
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setIsExpanded(true)}
            aria-label="View larger"
            className="flex-shrink-0"
          >
            <Maximize2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Expanded Modal */}
      {isExpanded && (
        <div
          role="dialog"
          aria-label="Reference image expanded"
          className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-8"
          onClick={() => setIsExpanded(false)}
        >
          <div
            className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="text-lg font-semibold">{movementName}</h3>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setIsExpanded(false)}
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            {/* Image */}
            <div className="p-6">
              <div className="bg-gray-50 rounded-lg p-4 h-80 flex items-center justify-center">
                {image || (
                  <div className="text-center text-muted-foreground">
                    <Info className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <span>Reference image not available</span>
                  </div>
                )}
              </div>
            </div>

            {/* Instructions */}
            <div className="px-6 pb-6">
              <h4 className="font-medium mb-2">Instructions</h4>
              <p className="text-muted-foreground">{instructions}</p>
            </div>

            {/* Legend */}
            <div className="px-6 pb-6">
              <h4 className="font-medium mb-2">Legend</h4>
              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-1 bg-gray-400" style={{ borderStyle: 'dashed' }} />
                  <span className="text-muted-foreground">Starting position</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-1 bg-green-500" />
                  <span className="text-muted-foreground">End position</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-1 bg-blue-500" />
                  <span className="text-muted-foreground">Movement direction</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default ReferenceImage;
