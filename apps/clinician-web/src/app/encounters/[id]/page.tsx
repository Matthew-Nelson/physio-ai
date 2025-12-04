"use client";

/**
 * Encounter Page
 *
 * Main clinical documentation interface using the new clinical design system.
 *
 * Layout:
 * - Left Sidebar (300px): Patient context + clinical data
 * - Main Area: SOAP note with vertical tabs
 * - Auto-save indicator: Bottom-right of main area
 *
 * Features:
 * - All new clinical components demonstrated
 * - Professional color scheme
 * - Responsive (collapses sidebar on mobile)
 * - Auto-save simulation
 */

import React, { useState, useEffect } from 'react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { MainLayout } from '@/components/layout/MainLayout';
import { Textarea } from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import { Card } from '@physio-ai/ui';
import {
  PatientHeader,
  ClinicalAlertBanner,
  GoalProgressCard,
  SOAPTabGroup,
  AutoSaveIndicator,
  ClinicalDataRow,
  ClinicalDataList,
} from '@/components/clinical';
import { Stethoscope, Pill, Activity, Calendar, Target } from 'lucide-react';

type SOAPSection = 'subjective' | 'objective' | 'assessment' | 'plan';
type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';

export default function EncounterPage() {
  const [activeSection, setActiveSection] = useState<SOAPSection>('subjective');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [lastSaved, setLastSaved] = useState<Date>(new Date());

  // SOAP note data
  const [soapData, setSoapData] = useState({
    subjective: '',
    objective: '',
    assessment: '',
    plan: '',
  });

  // Mock patient data
  const mockPatient = {
    id: '1',
    firstName: 'John',
    lastName: 'Smith',
    preferredName: '',
    dateOfBirth: '1975-03-15',
    medicalRecordNumber: 'MRN-123456',
    sex: 'male' as const,
  };

  // Mock goals
  const mockGoals = [
    {
      id: '1',
      goal: 'Improve right knee ROM to 130°',
      baseline: 95,
      current: 120,
      target: 130,
      unit: '°',
      lastMeasuredDate: '2025-11-10',
      targetDate: '2025-12-15',
    },
    {
      id: '2',
      goal: 'Pain reduction to 2/10 with stairs',
      baseline: 7,
      current: 4,
      target: 2,
      unit: '/10',
      lastMeasuredDate: '2025-11-09',
    },
  ];

  // Auto-save simulation
  useEffect(() => {
    setSaveStatus('unsaved');

    const timer = setTimeout(() => {
      setSaveStatus('saving');

      // Simulate save delay
      setTimeout(() => {
        setSaveStatus('saved');
        setLastSaved(new Date());
      }, 1000);
    }, 2000); // 2-second debounce

    return () => clearTimeout(timer);
  }, [soapData]);

  const handleSoapChange = (section: SOAPSection, value: string) => {
    setSoapData((prev) => ({ ...prev, [section]: value }));
  };

  const sectionStates = {
    subjective: {
      complete: soapData.subjective.length > 50,
      saveStatus: activeSection === 'subjective' ? saveStatus : undefined,
      lastSaved: activeSection === 'subjective' ? lastSaved : undefined,
    },
    objective: {
      complete: soapData.objective.length > 50,
      saveStatus: activeSection === 'objective' ? saveStatus : undefined,
      lastSaved: activeSection === 'objective' ? lastSaved : undefined,
    },
    assessment: {
      complete: soapData.assessment.length > 50,
      saveStatus: activeSection === 'assessment' ? saveStatus : undefined,
      lastSaved: activeSection === 'assessment' ? lastSaved : undefined,
    },
    plan: {
      complete: soapData.plan.length > 50,
      saveStatus: activeSection === 'plan' ? saveStatus : undefined,
      lastSaved: activeSection === 'plan' ? lastSaved : undefined,
    },
  };

  return (
    <ProtectedRoute>
      <MainLayout currentPath="/encounters">
        <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] lg:grid-cols-[320px_1fr] gap-6 h-[calc(100vh-8rem)]">
          {/* LEFT SIDEBAR - Patient Context */}
          <aside className="border-r bg-card rounded-clinical-lg p-clinical-md space-y-clinical-lg overflow-y-auto">
            {/* Patient Header */}
            <PatientHeader patient={mockPatient} />

            {/* Clinical Alerts */}
            <ClinicalAlertBanner
              severity="critical"
              message="HIGH CRITICALITY: Penicillin"
              detail="Anaphylaxis reaction - 2023-05-10"
              onClick={() => alert('Opening allergy details...')}
            />

            <ClinicalAlertBanner
              severity="caution"
              message="Insurance authorization expires in 2 visits"
              compact
              onClick={() => alert('Opening coverage details...')}
            />

            {/* Active Conditions */}
            <ClinicalDataList title="Active Conditions">
              <ClinicalDataRow
                label="Primary"
                value="M25.561 - Right knee pain"
                icon={Stethoscope}
                onClick={() => alert('Opening condition details...')}
              />
              <ClinicalDataRow
                label="Secondary"
                value="M79.3 - Muscle spasm"
                icon={Stethoscope}
                onClick={() => alert('Opening condition details...')}
              />
            </ClinicalDataList>

            {/* Goal Progress */}
            <div className="space-y-clinical-sm">
              <h4 className="text-clinical-sm font-bold text-foreground uppercase tracking-wide">
                Goal Progress
              </h4>
              {mockGoals.map((goal) => (
                <GoalProgressCard
                  key={goal.id}
                  goal={goal.goal}
                  baseline={goal.baseline}
                  current={goal.current}
                  target={goal.target}
                  unit={goal.unit}
                  lastMeasuredDate={goal.lastMeasuredDate}
                  targetDate={goal.targetDate}
                  compact
                  onClick={() => alert(`Opening goal details for: ${goal.goal}`)}
                />
              ))}
            </div>

            {/* Current Medications */}
            <ClinicalDataList title="Current Medications" compact>
              <ClinicalDataRow
                label="Ibuprofen"
                value="400mg TID"
                icon={Pill}
                compact
                onClick={() => alert('Opening medication details...')}
              />
              <ClinicalDataRow
                label="Cyclobenzaprine"
                value="10mg QHS"
                icon={Pill}
                compact
                onClick={() => alert('Opening medication details...')}
              />
            </ClinicalDataList>

            {/* Visit Info */}
            <ClinicalDataList title="Visit Information" compact>
              <ClinicalDataRow label="Visits Used" value="5/12" icon={Activity} compact />
              <ClinicalDataRow label="Authorization Expires" value="Dec 31, 2025" icon={Calendar} compact />
            </ClinicalDataList>
          </aside>

          {/* MAIN AREA - SOAP Note */}
          <main className="relative bg-card rounded-clinical-lg p-clinical-md overflow-hidden flex">
            {/* SOAP Tabs - Vertical Left */}
            <div className="w-full sm:w-48 flex-shrink-0 pr-clinical-md border-r">
              <SOAPTabGroup
                activeSection={activeSection}
                onSectionChange={setActiveSection}
                sectionStates={sectionStates}
              />
            </div>

            {/* SOAP Content Area */}
            <div className="flex-1 pl-clinical-lg overflow-y-auto">
              {activeSection === 'subjective' && (
                <div className="space-y-clinical-md">
                  <div>
                    <h2 className="text-2xl font-bold mb-2">Subjective</h2>
                    <p className="text-clinical-sm text-muted-foreground">
                      Patient-reported symptoms, functional status, and history
                    </p>
                  </div>
                  <Textarea
                    value={soapData.subjective}
                    onChange={(e) => handleSoapChange('subjective', e.target.value)}
                    placeholder="Patient reports..."
                    className="min-h-[300px] text-clinical-base"
                  />
                </div>
              )}

              {activeSection === 'objective' && (
                <div className="space-y-clinical-md">
                  <div>
                    <h2 className="text-2xl font-bold mb-2">Objective</h2>
                    <p className="text-clinical-sm text-muted-foreground">
                      Clinical measurements, ROM, palpation, strength tests
                    </p>
                  </div>
                  <Button onClick={() => alert('Opening ROM capture modal...')}>
                    <Target className="mr-2 h-4 w-4" />
                    Capture ROM
                  </Button>
                  <Textarea
                    value={soapData.objective}
                    onChange={(e) => handleSoapChange('objective', e.target.value)}
                    placeholder="Objective findings..."
                    className="min-h-[300px] text-clinical-base"
                  />
                </div>
              )}

              {activeSection === 'assessment' && (
                <div className="space-y-clinical-md">
                  <div>
                    <h2 className="text-2xl font-bold mb-2">Assessment</h2>
                    <p className="text-clinical-sm text-muted-foreground">
                      Clinical interpretation, progress, prognosis
                    </p>
                  </div>
                  <Textarea
                    value={soapData.assessment}
                    onChange={(e) => handleSoapChange('assessment', e.target.value)}
                    placeholder="Clinical assessment..."
                    className="min-h-[300px] text-clinical-base"
                  />
                </div>
              )}

              {activeSection === 'plan' && (
                <div className="space-y-clinical-md">
                  <div>
                    <h2 className="text-2xl font-bold mb-2">Plan</h2>
                    <p className="text-clinical-sm text-muted-foreground">
                      Treatment for today, home exercise program, next steps
                    </p>
                  </div>
                  <Card className="p-clinical-md bg-soap-plan-light border-soap-plan-border">
                    <p className="text-clinical-sm font-semibold text-soap-plan-text">
                      8 visits remaining (expires Dec 31, 2025)
                    </p>
                  </Card>
                  <Textarea
                    value={soapData.plan}
                    onChange={(e) => handleSoapChange('plan', e.target.value)}
                    placeholder="Treatment plan..."
                    className="min-h-[300px] text-clinical-base"
                  />
                </div>
              )}
            </div>

            {/* Auto-save Indicator - Bottom Right */}
            <AutoSaveIndicator status={saveStatus} lastSaved={lastSaved} position="absolute" />
          </main>
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}

/**
 * DESIGN SYSTEM SHOWCASE
 *
 * This page demonstrates all 8 clinical components:
 * 1. ✅ PatientHeader - Top of sidebar
 * 2. ✅ ClinicalAlertBanner - Allergy warnings
 * 3. ✅ GoalProgressCard - Goal tracking
 * 4. ✅ SOAPTabGroup - Vertical SOAP tabs
 * 5. ✅ AutoSaveIndicator - Bottom-right save status
 * 6. ✅ ClinicalDataRow - Conditions, medications, visits
 * 7. ✅ ClinicalDataList - List wrapper
 * 8. (NoDataEmptyState available but not shown - use when lists are empty)
 *
 * Color System:
 * - Clinical severity: normal (green), caution (amber), warning (red), critical (deep red)
 * - SOAP colors: subjective (blue), objective (violet), assessment (cyan), plan (emerald)
 * - Status colors: active, pending, completed, cancelled, in_progress, draft
 *
 * Typography:
 * - clinical-2xs, clinical-xs, clinical-sm, clinical-base, clinical-lg
 * - Optimized for data-dense displays
 *
 * Spacing:
 * - clinical-xs, clinical-sm, clinical-md, clinical-lg, clinical-xl
 * - Consistent rhythm throughout
 */
