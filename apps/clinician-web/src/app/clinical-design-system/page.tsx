"use client";

/**
 * Clinical Design System Showcase
 *
 * Visual documentation and testing page for all clinical components.
 * Access at: /clinical-design-system
 */

import React, { useState } from 'react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@physio-ai/ui';
import {
  PatientHeader,
  ClinicalAlertBanner,
  GoalProgressCard,
  SOAPTabGroup,
  AutoSaveIndicator,
  ClinicalDataRow,
  ClinicalDataList,
  ClinicalEmptyState,
  NoDataEmptyState,
  FilteredEmptyState,
  ErrorEmptyState,
} from '@/components/clinical';
import { Stethoscope, Activity, Target, Heart } from 'lucide-react';

type SOAPSection = 'subjective' | 'objective' | 'assessment' | 'plan';

export default function ClinicalDesignSystemPage() {
  const [activeSection, setActiveSection] = useState<SOAPSection>('subjective');

  const mockPatient = {
    id: '1',
    firstName: 'Jane',
    lastName: 'Doe',
    dateOfBirth: '1985-06-20',
    medicalRecordNumber: 'MRN-789012',
    sex: 'female' as const,
  };

  return (
    <ProtectedRoute>
      <MainLayout currentPath="/clinical-design-system">
        <div className="space-y-8 max-w-7xl mx-auto">
          {/* Header */}
          <div>
            <h1 className="text-4xl font-bold mb-2">Clinical Design System</h1>
            <p className="text-lg text-muted-foreground">
              Professional component library for EMR workflows - WCAG AAA compliant
            </p>
          </div>

          {/* Color Palette */}
          <Card>
            <CardHeader>
              <CardTitle>Color System</CardTitle>
              <CardDescription>Clinical severity + SOAP context colors</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Clinical Severity */}
              <div>
                <h3 className="font-semibold mb-3">Clinical Severity Scale</h3>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <div className="h-20 bg-clinical-normal rounded-clinical-lg mb-2" />
                    <p className="text-sm font-medium">Normal</p>
                    <p className="text-xs text-muted-foreground">#16a34a</p>
                  </div>
                  <div>
                    <div className="h-20 bg-clinical-caution rounded-clinical-lg mb-2" />
                    <p className="text-sm font-medium">Caution</p>
                    <p className="text-xs text-muted-foreground">#d97706</p>
                  </div>
                  <div>
                    <div className="h-20 bg-clinical-warning rounded-clinical-lg mb-2" />
                    <p className="text-sm font-medium">Warning</p>
                    <p className="text-xs text-muted-foreground">#dc2626</p>
                  </div>
                  <div>
                    <div className="h-20 bg-clinical-critical rounded-clinical-lg mb-2" />
                    <p className="text-sm font-medium">Critical</p>
                    <p className="text-xs text-muted-foreground">#991b1b</p>
                  </div>
                </div>
              </div>

              {/* SOAP Colors */}
              <div>
                <h3 className="font-semibold mb-3">SOAP Context Colors</h3>
                <div className="grid grid-cols-4 gap-4">
                  <div>
                    <div className="h-20 bg-soap-subjective rounded-clinical-lg mb-2" />
                    <p className="text-sm font-medium">Subjective</p>
                    <p className="text-xs text-muted-foreground">#2563eb</p>
                  </div>
                  <div>
                    <div className="h-20 bg-soap-objective rounded-clinical-lg mb-2" />
                    <p className="text-sm font-medium">Objective</p>
                    <p className="text-xs text-muted-foreground">#7c3aed</p>
                  </div>
                  <div>
                    <div className="h-20 bg-soap-assessment rounded-clinical-lg mb-2" />
                    <p className="text-sm font-medium">Assessment</p>
                    <p className="text-xs text-muted-foreground">#0891b2</p>
                  </div>
                  <div>
                    <div className="h-20 bg-soap-plan rounded-clinical-lg mb-2" />
                    <p className="text-sm font-medium">Plan</p>
                    <p className="text-xs text-muted-foreground">#059669</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Component: PatientHeader */}
          <Card>
            <CardHeader>
              <CardTitle>1. PatientHeader</CardTitle>
              <CardDescription>Patient demographic display</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium mb-2">Full Display:</p>
                <PatientHeader patient={mockPatient} />
              </div>
              <div>
                <p className="text-sm font-medium mb-2">Compact Display:</p>
                <PatientHeader patient={mockPatient} compact />
              </div>
            </CardContent>
          </Card>

          {/* Component: ClinicalAlertBanner */}
          <Card>
            <CardHeader>
              <CardTitle>2. ClinicalAlertBanner</CardTitle>
              <CardDescription>Safety alerts and warnings</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ClinicalAlertBanner
                severity="critical"
                message="HIGH CRITICALITY: Penicillin"
                detail="Anaphylaxis reaction documented 2023-05-10"
                onClick={() => alert('Clicked!')}
              />
              <ClinicalAlertBanner
                severity="warning"
                message="Potential Drug Interaction"
                detail="Warfarin + Aspirin: Increased bleeding risk"
              />
              <ClinicalAlertBanner
                severity="caution"
                message="Patient has reported sensitivity to NSAIDs"
                compact
              />
              <ClinicalAlertBanner
                severity="info"
                message="Insurance authorization expires in 2 visits"
                compact
              />
            </CardContent>
          </Card>

          {/* Component: GoalProgressCard */}
          <Card>
            <CardHeader>
              <CardTitle>3. GoalProgressCard</CardTitle>
              <CardDescription>Treatment goal tracking</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <GoalProgressCard
                  goal="Improve right knee ROM to 130°"
                  baseline={95}
                  current={120}
                  target={130}
                  unit="°"
                  lastMeasuredDate="2025-11-10"
                  targetDate="2025-12-15"
                />
                <GoalProgressCard
                  goal="Pain reduction to 2/10 with stairs"
                  baseline={7}
                  current={4}
                  target={2}
                  unit="/10"
                  lastMeasuredDate="2025-11-09"
                />
              </div>
              <div>
                <p className="text-sm font-medium mb-2">Compact Display:</p>
                <GoalProgressCard
                  goal="Return to full squat depth"
                  baseline={45}
                  current={80}
                  target={90}
                  unit="°"
                  compact
                />
              </div>
            </CardContent>
          </Card>

          {/* Component: SOAPTabGroup */}
          <Card>
            <CardHeader>
              <CardTitle>4. SOAPTabGroup</CardTitle>
              <CardDescription>Vertical SOAP note tabs with save status</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-8">
                <div>
                  <p className="text-sm font-medium mb-4">Active with save status:</p>
                  <SOAPTabGroup
                    activeSection={activeSection}
                    onSectionChange={setActiveSection}
                    sectionStates={{
                      subjective: { complete: true, saveStatus: 'saved', lastSaved: new Date() },
                      objective: { complete: false, saveStatus: 'saving' },
                      assessment: { complete: false, saveStatus: 'unsaved' },
                      plan: { complete: false },
                    }}
                  />
                </div>
                <div>
                  <p className="text-sm font-medium mb-4">All sections complete:</p>
                  <SOAPTabGroup
                    activeSection="plan"
                    onSectionChange={() => {}}
                    sectionStates={{
                      subjective: { complete: true },
                      objective: { complete: true },
                      assessment: { complete: true },
                      plan: { complete: true },
                    }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Component: AutoSaveIndicator */}
          <Card>
            <CardHeader>
              <CardTitle>5. AutoSaveIndicator</CardTitle>
              <CardDescription>Save status indicator</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-4">
                  <AutoSaveIndicator status="saving" position="static" />
                  <AutoSaveIndicator status="saved" lastSaved={new Date()} position="static" />
                  <AutoSaveIndicator status="unsaved" position="static" />
                  <AutoSaveIndicator status="error" errorMessage="Connection lost" position="static" />
                </div>
                <div className="space-y-4">
                  <p className="text-sm font-medium">Compact:</p>
                  <AutoSaveIndicator status="saving" position="static" compact />
                  <AutoSaveIndicator status="saved" lastSaved={new Date()} position="static" compact />
                  <AutoSaveIndicator status="unsaved" position="static" compact />
                  <AutoSaveIndicator status="error" position="static" compact />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Component: ClinicalDataRow */}
          <Card>
            <CardHeader>
              <CardTitle>6. ClinicalDataRow & ClinicalDataList</CardTitle>
              <CardDescription>Sidebar data display</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-8">
                <ClinicalDataList title="Active Conditions">
                  <ClinicalDataRow
                    label="Primary"
                    value="M25.561 - Right knee pain"
                    icon={Stethoscope}
                    onClick={() => alert('Clicked!')}
                  />
                  <ClinicalDataRow label="Secondary" value="M79.3 - Muscle spasm" icon={Stethoscope} />
                  <ClinicalDataRow
                    label="Comorbidity"
                    value="E11.9 - Type 2 diabetes"
                    icon={Stethoscope}
                    severity="caution"
                  />
                </ClinicalDataList>

                <ClinicalDataList title="Vital Signs" compact>
                  <ClinicalDataRow label="Heart Rate" value="72 bpm" severity="normal" icon={Heart} compact />
                  <ClinicalDataRow label="Blood Pressure" value="145/90" severity="caution" icon={Activity} compact />
                  <ClinicalDataRow label="Temp" value="98.6°F" severity="normal" compact />
                </ClinicalDataList>
              </div>
            </CardContent>
          </Card>

          {/* Component: ClinicalEmptyState */}
          <Card>
            <CardHeader>
              <CardTitle>7. ClinicalEmptyState</CardTitle>
              <CardDescription>Empty state display</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <p className="text-sm font-medium mb-2">NoDataEmptyState:</p>
                <NoDataEmptyState entityType="allergies" onAdd={() => alert('Add allergy!')} />
              </div>
              <div>
                <p className="text-sm font-medium mb-2">FilteredEmptyState:</p>
                <FilteredEmptyState onClearFilters={() => alert('Clear filters!')} />
              </div>
              <div>
                <p className="text-sm font-medium mb-2">ErrorEmptyState:</p>
                <ErrorEmptyState
                  errorMessage="Failed to connect to server"
                  onRetry={() => alert('Retry!')}
                />
              </div>
              <div>
                <p className="text-sm font-medium mb-2">Compact:</p>
                <ClinicalEmptyState
                  icon={Target}
                  message="No active goals"
                  description="Add goals to track patient progress."
                  compact
                />
              </div>
            </CardContent>
          </Card>

          {/* Typography Scale */}
          <Card>
            <CardHeader>
              <CardTitle>Typography Scale</CardTitle>
              <CardDescription>Clinical typography optimized for data density</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="text-clinical-2xs">clinical-2xs (10px) - Micro labels, timestamps</div>
              <div className="text-clinical-xs">clinical-xs (11px) - Metadata, secondary info</div>
              <div className="text-clinical-sm">clinical-sm (13px) - Secondary data, labels</div>
              <div className="text-clinical-base">clinical-base (15px) - Primary data, body text</div>
              <div className="text-clinical-lg">clinical-lg (17px) - Section headings</div>
            </CardContent>
          </Card>

          {/* Spacing Scale */}
          <Card>
            <CardHeader>
              <CardTitle>Spacing Scale</CardTitle>
              <CardDescription>Consistent spacing for comfortable data density</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-clinical-xs h-8 bg-primary rounded" />
                <span className="text-sm">clinical-xs (6px)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-clinical-sm h-8 bg-primary rounded" />
                <span className="text-sm">clinical-sm (10px)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-clinical-md h-8 bg-primary rounded" />
                <span className="text-sm">clinical-md (14px)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-clinical-lg h-8 bg-primary rounded" />
                <span className="text-sm">clinical-lg (18px)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-clinical-xl h-8 bg-primary rounded" />
                <span className="text-sm">clinical-xl (24px)</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}
