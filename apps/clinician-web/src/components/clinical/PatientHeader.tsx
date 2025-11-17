"use client";

/**
 * PatientHeader Component
 *
 * Displays patient demographic information in a consistent, scannable format.
 * Used in encounter sidebar, patient detail pages, and modals.
 *
 * Features:
 * - Avatar with initials fallback
 * - Patient name (full or compact display)
 * - Medical Record Number (MRN) - monospace font
 * - Date of Birth + calculated age
 * - Optional sex/gender display
 * - Compact mode for space-constrained contexts
 *
 * Design tokens:
 * - Uses clinical typography scale (clinical-sm, clinical-base)
 * - Professional spacing (clinical-md, clinical-lg)
 * - Subtle borders and backgrounds
 */

import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@physio-ai/ui';
import { Calendar, FileText } from 'lucide-react';

interface PatientHeaderProps {
  patient: {
    id?: string;
    firstName: string;
    lastName: string;
    dateOfBirth: string;
    medicalRecordNumber?: string;
    sex?: 'male' | 'female' | 'other' | 'unknown';
    preferredName?: string;
  };
  /**
   * Compact mode - reduces spacing, hides optional fields
   * Use in: modals, dropdowns, patient switcher
   */
  compact?: boolean;
  /**
   * Show avatar - default true
   */
  showAvatar?: boolean;
  /**
   * Custom avatar URL
   */
  avatarUrl?: string;
  /**
   * Additional className for container
   */
  className?: string;
}

/**
 * Calculate age from date of birth
 */
function calculateAge(dateOfBirth: string): number {
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }

  return age;
}

/**
 * Format date for display
 */
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

/**
 * Get initials from name
 */
function getInitials(firstName: string, lastName: string): string {
  return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
}

export function PatientHeader({
  patient,
  compact = false,
  showAvatar = true,
  avatarUrl,
  className = '',
}: PatientHeaderProps) {
  const age = calculateAge(patient.dateOfBirth);
  const displayName = patient.preferredName
    ? `${patient.preferredName} (${patient.firstName}) ${patient.lastName}`
    : `${patient.firstName} ${patient.lastName}`;

  const initials = getInitials(patient.firstName, patient.lastName);

  if (compact) {
    return (
      <div className={`flex items-center gap-clinical-sm ${className}`}>
        {showAvatar && (
          <Avatar className="h-8 w-8 flex-shrink-0">
            <AvatarImage src={avatarUrl || `/avatars/${patient.id}.jpg`} alt={displayName} />
            <AvatarFallback className="text-clinical-xs font-medium">
              {initials}
            </AvatarFallback>
          </Avatar>
        )}
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-clinical-base truncate">
            {displayName}
          </div>
          <div className="text-clinical-xs text-muted-foreground flex items-center gap-2">
            {patient.medicalRecordNumber && (
              <span className="font-mono">{patient.medicalRecordNumber}</span>
            )}
            <span>•</span>
            <span>{age}y</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-clinical-md ${className}`}>
      {/* Avatar + Name */}
      <div className="flex items-center gap-clinical-md">
        {showAvatar && (
          <Avatar className="h-12 w-12 flex-shrink-0">
            <AvatarImage src={avatarUrl || `/avatars/${patient.id}.jpg`} alt={displayName} />
            <AvatarFallback className="text-base font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
        )}
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-clinical-lg truncate">
            {displayName}
          </h3>
          {patient.preferredName && (
            <p className="text-clinical-xs text-muted-foreground">
              Legal name: {patient.firstName} {patient.lastName}
            </p>
          )}
        </div>
      </div>

      {/* Patient Details Grid */}
      <div className="grid grid-cols-1 gap-clinical-xs text-clinical-sm">
        {/* Medical Record Number */}
        {patient.medicalRecordNumber && (
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
            <span className="text-muted-foreground">MRN:</span>
            <span className="font-mono font-medium">{patient.medicalRecordNumber}</span>
          </div>
        )}

        {/* Date of Birth + Age */}
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
          <span className="text-muted-foreground">DOB:</span>
          <span className="font-medium">{formatDate(patient.dateOfBirth)}</span>
          <span className="text-muted-foreground">({age} years old)</span>
        </div>

        {/* Sex (optional) */}
        {patient.sex && patient.sex !== 'unknown' && (
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground">Sex:</span>
            <span className="font-medium capitalize">{patient.sex}</span>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Usage Examples:
 *
 * // Full display (encounter sidebar, patient detail page)
 * <PatientHeader patient={patient} />
 *
 * // Compact display (patient switcher dropdown, modal header)
 * <PatientHeader patient={patient} compact />
 *
 * // Without avatar (space-constrained list view)
 * <PatientHeader patient={patient} compact showAvatar={false} />
 */
