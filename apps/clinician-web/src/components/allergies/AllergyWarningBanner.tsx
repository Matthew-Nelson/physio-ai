"use client";

/**
 * AllergyWarningBanner Component
 *
 * CRITICAL PATIENT SAFETY FEATURE
 *
 * Displays a prominent red warning banner when a patient has high-criticality allergies.
 * This banner is designed to be impossible to miss and helps prevent adverse reactions.
 *
 * Features:
 * - Only displays when high-criticality allergies exist
 * - Prominent red styling (background, border, text)
 * - Warning icon for visual emphasis
 * - Expandable to show full allergy details
 * - Lists allergy substances prominently
 */

import React, { useState } from 'react';
import { useQuery } from '@apollo/client';
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { Alert } from '@physio-ai/ui';
import { GET_HIGH_CRITICALITY_ALLERGIES } from '@/lib/graphql/allergies';

interface AllergyWarningBannerProps {
  patientId: string;
}

interface HighCriticalityAllergy {
  id: string;
  category: string;
  criticality: string;
  textDescription: string;
  reactionManifestation: string[];
  reactionSeverity: string;
  onsetDate?: string;
  clinicalStatus: string;
}

export function AllergyWarningBanner({ patientId }: AllergyWarningBannerProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const { data, loading, error } = useQuery<{
    getHighCriticalityAllergies: HighCriticalityAllergy[];
  }>(GET_HIGH_CRITICALITY_ALLERGIES, {
    variables: { patientId },
    skip: !patientId,
  });

  // Don't render if loading, error, or no high-criticality allergies
  if (loading || error || !data?.getHighCriticalityAllergies?.length) {
    return null;
  }

  const allergies = data.getHighCriticalityAllergies;
  const allergyNames = allergies.map((a) => a.textDescription).join(', ');

  return (
    <Alert
      className="mb-6 border-2 border-red-600 bg-red-100 text-red-900 shadow-lg"
      role="alert"
      aria-live="polite"
    >
      <div className="flex items-start gap-3">
        {/* Warning Icon */}
        <AlertTriangle className="h-6 w-6 text-red-600 flex-shrink-0 mt-0.5" aria-hidden="true" />

        <div className="flex-1">
          {/* Main Alert Message */}
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <p className="font-bold text-lg mb-1">HIGH ALLERGY ALERT</p>
              <p className="font-semibold text-base">
                Patient has high-criticality allergies: <span className="font-bold">{allergyNames}</span>
              </p>
            </div>

            {/* Expand/Collapse Button */}
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="ml-4 flex items-center gap-1 text-red-700 hover:text-red-900 font-medium text-sm transition-colors"
              aria-expanded={isExpanded}
              aria-controls="allergy-details"
            >
              {isExpanded ? (
                <>
                  Hide Details
                  <ChevronUp className="h-4 w-4" />
                </>
              ) : (
                <>
                  Show Details
                  <ChevronDown className="h-4 w-4" />
                </>
              )}
            </button>
          </div>

          {/* Expanded Details */}
          {isExpanded && (
            <div id="allergy-details" className="mt-4 space-y-3">
              {allergies.map((allergy) => (
                <div
                  key={allergy.id}
                  className="border-t border-red-300 pt-3 first:border-t-0 first:pt-0"
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="font-semibold">Substance:</span>{' '}
                      {allergy.textDescription}
                    </div>
                    <div>
                      <span className="font-semibold">Category:</span>{' '}
                      {allergy.category.charAt(0).toUpperCase() + allergy.category.slice(1)}
                    </div>
                    {allergy.reactionManifestation && allergy.reactionManifestation.length > 0 && (
                      <div>
                        <span className="font-semibold">Reactions:</span>{' '}
                        {allergy.reactionManifestation.join(', ')}
                      </div>
                    )}
                    {allergy.reactionSeverity && (
                      <div>
                        <span className="font-semibold">Severity:</span>{' '}
                        {allergy.reactionSeverity.charAt(0).toUpperCase() +
                          allergy.reactionSeverity.slice(1)}
                      </div>
                    )}
                    {allergy.onsetDate && (
                      <div>
                        <span className="font-semibold">Onset:</span>{' '}
                        {new Date(allergy.onsetDate).toLocaleDateString()}
                      </div>
                    )}
                    <div>
                      <span className="font-semibold">Status:</span>{' '}
                      {allergy.clinicalStatus.charAt(0).toUpperCase() +
                        allergy.clinicalStatus.slice(1)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Alert>
  );
}
