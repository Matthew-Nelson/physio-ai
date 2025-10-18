'use client';

import React, { useState } from 'react';
import OrganizationSetupStep from './steps/OrganizationSetupStep';
import FeatureSelectionStep from './steps/FeatureSelectionStep';
import RoleConfigurationStep from './steps/RoleConfigurationStep';
import UserInvitationStep from './steps/UserInvitationStep';
import CompleteSetupStep from './steps/CompleteSetupStep';

export type OnboardingData = {
  organization?: {
    name: string;
    type: string;
    address?: string;
    phone?: string;
    subdomain?: string;
  };
  features?: {
    patient_records_emr: boolean;
    exercise_prescription: boolean;
    clinician_dashboard: boolean;
    scheduling: boolean;
    patient_calendar_dashboard: boolean;
    billing: boolean;
    insurance_interfacing: boolean;
    rom_analysis: boolean;
    soap_notes: boolean;
    session_summaries: boolean;
  };
  roles?: Array<{
    name: string;
    description: string;
    permissions: string;
  }>;
  users?: Array<{
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  }>;
  adminUser?: {
    email: string;
    firstName: string;
    lastName: string;
    password: string;
  };
};

const AVAILABLE_FEATURES = [
  {
    key: 'patient_records_emr',
    name: 'Patient Records EMR',
    description: 'Comprehensive electronic medical records system',
    category: 'Core'
  },
  {
    key: 'exercise_prescription',
    name: 'Exercise Prescription',
    description: 'Create and assign exercise programs',
    category: 'Core'
  },
  {
    key: 'clinician_dashboard',
    name: 'Clinician Dashboard',
    description: 'Comprehensive dashboard for clinicians',
    category: 'Core'
  },
  {
    key: 'scheduling',
    name: 'Scheduling',
    description: 'Appointment scheduling and management',
    category: 'Core'
  },
  {
    key: 'patient_calendar_dashboard',
    name: 'Patient Calendar & Dashboard',
    description: 'Patient-facing calendar and dashboard',
    category: 'Core'
  },
  {
    key: 'billing',
    name: 'Billing',
    description: 'Billing and payment management',
    category: 'Core'
  },
  {
    key: 'insurance_interfacing',
    name: 'Insurance Interfacing',
    description: 'Insurance claims and verification',
    category: 'Core'
  },
  {
    key: 'rom_analysis',
    name: 'ROM Analysis',
    description: 'AI-powered range of motion analysis',
    category: 'AI-Enhanced'
  },
  {
    key: 'soap_notes',
    name: 'SOAP Notes',
    description: 'AI-generated SOAP notes',
    category: 'AI-Enhanced'
  },
  {
    key: 'session_summaries',
    name: 'Session Summaries',
    description: 'Automated session summaries',
    category: 'AI-Enhanced'
  }
];

export default function OnboardingPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [onboardingData, setOnboardingData] = useState<any>({});
  const [isLoading, setIsLoading] = useState(false);

  const totalSteps = 5;

  const handleNext = (stepData: any) => {
    setOnboardingData((prev: any) => ({ ...prev, ...stepData }));
    setCurrentStep(prev => Math.min(prev + 1, totalSteps));
  };

  const handleBack = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const handleComplete = async (finalData: any) => {
    setIsLoading(true);
    const completeData = { ...onboardingData, ...finalData };
    console.log('🎉 Onboarding complete!', completeData);
    // TODO: Send to backend via GraphQL mutation
    // For now, just redirect to dashboard
    setTimeout(() => {
      window.location.href = '/dashboard';
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-4xl mx-auto py-12 px-4">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <h1 className="text-2xl font-bold text-gray-900">Platform Setup</h1>
            <span className="text-sm text-gray-600">
              Step {currentStep} of {totalSteps}
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(currentStep / totalSteps) * 100}%` }}
            />
          </div>
        </div>

        {/* Step Content */}
        <div className="bg-white rounded-lg shadow-lg p-8">
          {currentStep === 1 && (
            <OrganizationSetupStep
              data={onboardingData}
              onNext={handleNext}
              onPrevious={handleBack}
              isLoading={isLoading}
            />
          )}
          {currentStep === 2 && (
            <FeatureSelectionStep
              data={onboardingData}
              availableFeatures={AVAILABLE_FEATURES}
              onNext={handleNext}
              onPrevious={handleBack}
              isLoading={isLoading}
            />
          )}
          {currentStep === 3 && (
            <RoleConfigurationStep
              data={onboardingData}
              onNext={handleNext}
              onPrevious={handleBack}
              isLoading={isLoading}
            />
          )}
          {currentStep === 4 && (
            <UserInvitationStep
              data={onboardingData}
              onNext={handleNext}
              onPrevious={handleBack}
              isLoading={isLoading}
            />
          )}
          {currentStep === 5 && (
            <CompleteSetupStep
              data={onboardingData}
              onComplete={handleComplete}
              onPrevious={handleBack}
              isLoading={isLoading}
            />
          )}
        </div>

        {/* Step Indicators */}
        <div className="mt-8 flex justify-center space-x-2">
          {[1, 2, 3, 4, 5].map(step => (
            <div
              key={step}
              className={`w-3 h-3 rounded-full transition-all ${
                step === currentStep
                  ? 'bg-blue-600 scale-125'
                  : step < currentStep
                  ? 'bg-blue-400'
                  : 'bg-gray-300'
              }`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
