"use client";

/**
 * Allergies Demo Page
 *
 * Demonstration page showcasing allergy UI components with full functionality.
 *
 * Features:
 * - ClinicalAlertBanner (patient safety alert for high-criticality allergies)
 * - AllergyList (filterable, sortable table)
 * - AddAllergyModal (form with Zod validation)
 *
 * This page serves as both a demo and integration test for the allergy components.
 */

import React, { useState } from 'react';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { MainLayout } from '@/components/layout/MainLayout';
import { ClinicalAlertBanner } from '@/components/clinical';
import { AllergyList } from '@/components/allergies/AllergyList';
import { AddAllergyModal } from '@/components/allergies/AddAllergyModal';
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle } from '@physio-ai/ui';
import { Plus, AlertTriangle } from 'lucide-react';
import { useQuery } from '@apollo/client';
import { gql } from '@apollo/client';

// Demo patient ID - in real app this would come from route params or patient selection
const DEMO_PATIENT_ID = 'be24d0a3-6084-4740-9f1d-98c71ae1d002';
// const DEMO_PATIENT_ID = '00000000-0000-0000-0000-000000000001';

const GET_HIGH_CRITICALITY_ALLERGIES = gql`
  query GetHighCriticalityAllergies($patientId: ID!) {
    allergies(patientId: $patientId, criticality: HIGH) {
      id
      substance
      criticality
      reactions
    }
  }
`;

export default function AllergiesDemoPage() {
  const [addModalOpen, setAddModalOpen] = useState(false);

  // Fetch high-criticality allergies for warning banner
  const { data: allergyData } = useQuery(GET_HIGH_CRITICALITY_ALLERGIES, {
    variables: { patientId: DEMO_PATIENT_ID },
  });

  const highCriticalityAllergies = allergyData?.allergies || [];

  return (
    <ProtectedRoute>
      <MainLayout currentPath="/allergies-demo">
        <div className="container mx-auto px-4 py-8 max-w-7xl">
          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">Allergies & Intolerances</h1>
            <p className="text-muted-foreground">
              Manage patient allergies and intolerances with comprehensive safety features
            </p>
          </div>

          {/* Demo Notice */}
          <Card className="mb-6 border-blue-500 bg-blue-50">
            <CardHeader>
              <CardTitle className="text-blue-900">Demo Page</CardTitle>
              <CardDescription className="text-blue-700">
                This is a demonstration of the allergy UI components. In a production environment,
                this would be integrated into the patient detail page at /patients/[id].
              </CardDescription>
            </CardHeader>
            <CardContent className="text-sm text-blue-900">
              <p className="font-medium mb-2">Features demonstrated:</p>
              <ul className="list-disc list-inside space-y-1">
                <li>ClinicalAlertBanner - Prominent patient safety alert for high-criticality allergies</li>
                <li>AllergyList - Filterable, sortable table with visual emphasis on high-risk allergies</li>
                <li>AddAllergyModal - Comprehensive form with Zod validation and GraphQL integration</li>
              </ul>
              <p className="mt-3 text-xs">
                <strong>Demo Patient ID:</strong> {DEMO_PATIENT_ID}
              </p>
            </CardContent>
          </Card>

          {/* Patient Safety Warning Banner */}
          {highCriticalityAllergies.length > 0 && (
            <ClinicalAlertBanner
              severity="critical"
              message={`Patient has ${highCriticalityAllergies.length} high-criticality ${highCriticalityAllergies.length === 1 ? 'allergy' : 'allergies'}: ${highCriticalityAllergies.map((a: any) => a.substance).join(', ')}`}
              detail={highCriticalityAllergies.map((allergy: any) =>
                `${allergy.substance}: ${allergy.reactions?.join(', ') || 'No reactions specified'}`
              ).join(' • ')}
              className="mb-6"
            />
          )}

          {/* Allergies Section */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                    Allergy & Intolerance Records
                  </CardTitle>
                  <CardDescription>
                    Complete allergy history with filtering, sorting, and safety warnings
                  </CardDescription>
                </div>
                <Button onClick={() => setAddModalOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Allergy
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <AllergyList
                patientId={DEMO_PATIENT_ID}
                onAllergyClick={(allergyId) => {
                  console.log('Allergy clicked:', allergyId);
                  // In production, this would open an edit modal or detail view
                }}
              />
            </CardContent>
          </Card>

          {/* Implementation Notes */}
          <Card className="mt-6 border-gray-300 bg-gray-50">
            <CardHeader>
              <CardTitle className="text-gray-900">Implementation Notes</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-gray-700 space-y-3">
              <div>
                <p className="font-semibold">Patient Safety Features:</p>
                <ul className="list-disc list-inside ml-2 mt-1">
                  <li>High-criticality allergies trigger prominent red warning banner</li>
                  <li>Warning banner is collapsible but always visible when allergies exist</li>
                  <li>High-criticality rows in table have red background and warning icons</li>
                  <li>Criticality selection in form shows visual indicator for "high" option</li>
                </ul>
              </div>

              <div>
                <p className="font-semibold">Validation:</p>
                <ul className="list-disc list-inside ml-2 mt-1">
                  <li>All forms use Zod schemas from @physio-ai/utils</li>
                  <li>React Hook Form integration with zodResolver</li>
                  <li>Conditional validation (severity required if reactions specified)</li>
                  <li>Field-level error messages with accessibility attributes</li>
                </ul>
              </div>

              <div>
                <p className="font-semibold">Filtering & Sorting:</p>
                <ul className="list-disc list-inside ml-2 mt-1">
                  <li>Filter by criticality: all/high/low/unable-to-assess</li>
                  <li>Filter by category: all/food/medication/environment/biologic</li>
                  <li>Filter by status: all/active/inactive/resolved</li>
                  <li>Sort by onset date, criticality, or substance name</li>
                </ul>
              </div>

              <div>
                <p className="font-semibold">GraphQL Integration:</p>
                <ul className="list-disc list-inside ml-2 mt-1">
                  <li>GET_ALLERGIES - Fetch all allergies for patient</li>
                  <li>GET_HIGH_CRITICALITY_ALLERGIES - Fetch only high-risk allergies for banner</li>
                  <li>CREATE_ALLERGY - Add new allergy with automatic refetch</li>
                  <li>Proper loading and error state handling</li>
                </ul>
              </div>

              <div>
                <p className="font-semibold">Accessibility:</p>
                <ul className="list-disc list-inside ml-2 mt-1">
                  <li>ARIA attributes for form validation (aria-invalid)</li>
                  <li>Alert banner with role="alert" and aria-live="polite"</li>
                  <li>Keyboard-navigable table rows</li>
                  <li>Screen-reader-friendly labels and descriptions</li>
                </ul>
              </div>

              <div className="pt-3 border-t border-gray-300">
                <p className="font-semibold">Integration Path:</p>
                <p className="mt-1">
                  To integrate into patient detail page:
                </p>
                <ol className="list-decimal list-inside ml-2 mt-1 space-y-1">
                  <li>Import components into /patients/[id]/page.tsx</li>
                  <li>Pass patientId from route params</li>
                  <li>Query high-criticality allergies and display ClinicalAlertBanner if any exist</li>
                  <li>Add AllergyList in a dedicated "Allergies" tab or section</li>
                  <li>Wire up onAllergyClick to open edit modal (to be created)</li>
                </ol>
              </div>
            </CardContent>
          </Card>

          {/* Add Allergy Modal */}
          <AddAllergyModal
            open={addModalOpen}
            onOpenChange={setAddModalOpen}
            patientId={DEMO_PATIENT_ID}
          />
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}
