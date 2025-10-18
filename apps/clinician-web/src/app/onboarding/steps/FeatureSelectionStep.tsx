'use client';

import React, { useState } from 'react';

interface PlatformFeatures {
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
}

interface FeatureInfo {
  name: string;
  description: string;
  category: string;
}

interface FeatureSelectionStepProps {
  data: any;
  availableFeatures: FeatureInfo[];
  onNext: (data: any) => void;
  onPrevious: () => void;
  isLoading: boolean;
}

const FEATURE_CATEGORIES = {
  core: { name: 'Core Features', color: 'bg-blue-100 text-blue-800' },
  clinical: { name: 'Clinical Tools', color: 'bg-green-100 text-green-800' },
  business: { name: 'Business Management', color: 'bg-purple-100 text-purple-800' },
  ai: { name: 'AI-Enhanced Features', color: 'bg-orange-100 text-orange-800' },
  patient: { name: 'Patient Features', color: 'bg-pink-100 text-pink-800' }
};

export default function FeatureSelectionStep({
  data,
  availableFeatures,
  onNext,
  onPrevious,
  isLoading
}: FeatureSelectionStepProps) {
  const [selectedFeatures, setSelectedFeatures] = useState<PlatformFeatures>({
    patient_records_emr: data.selected_features?.patient_records_emr || false,
    exercise_prescription: data.selected_features?.exercise_prescription || false,
    clinician_dashboard: data.selected_features?.clinician_dashboard || true, // Always enabled
    scheduling: data.selected_features?.scheduling || false,
    patient_calendar_dashboard: data.selected_features?.patient_calendar_dashboard || false,
    billing: data.selected_features?.billing || false,
    insurance_interfacing: data.selected_features?.insurance_interfacing || false,
    rom_analysis: data.selected_features?.rom_analysis || false,
    soap_notes: data.selected_features?.soap_notes || false,
    session_summaries: data.selected_features?.session_summaries || false
  });

  const handleFeatureToggle = (feature: keyof PlatformFeatures) => {
    setSelectedFeatures(prev => ({
      ...prev,
      [feature]: !prev[feature]
    }));
  };

  const handleNext = () => {
    onNext({
      selected_features: selectedFeatures
    });
  };

  const groupedFeatures = availableFeatures.reduce((acc, feature) => {
    const category = feature.category as keyof typeof FEATURE_CATEGORIES;
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(feature);
    return acc;
  }, {} as Record<string, FeatureInfo[]>);

  const getFeatureKey = (featureName: string): keyof PlatformFeatures => {
    return featureName.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z_]/g, '') as keyof PlatformFeatures;
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-sm border p-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Choose Your Features</h2>
          <p className="text-gray-600">
            Select the features that best fit your practice needs. You can always add more features later.
          </p>
        </div>

        <div className="space-y-8">
          {Object.entries(groupedFeatures).map(([category, features]) => (
            <div key={category}>
              <div className="flex items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  {FEATURE_CATEGORIES[category as keyof typeof FEATURE_CATEGORIES]?.name || category}
                </h3>
                <span className={`ml-3 px-2 py-1 rounded-full text-xs font-medium ${
                  FEATURE_CATEGORIES[category as keyof typeof FEATURE_CATEGORIES]?.color || 'bg-gray-100 text-gray-800'
                }`}>
                  {features.length} feature{features.length !== 1 ? 's' : ''}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {features.map((feature) => {
                  const featureKey = getFeatureKey(feature.name);
                  const isSelected = selectedFeatures[featureKey];
                  const isDisabled = featureKey === 'clinician_dashboard'; // Always enabled

                  return (
                    <div
                      key={feature.name}
                      className={`
                        border rounded-lg p-4 cursor-pointer transition-all duration-200
                        ${isSelected
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-200 hover:border-gray-300'
                        }
                        ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}
                      `}
                      onClick={() => !isDisabled && handleFeatureToggle(featureKey)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => !isDisabled && handleFeatureToggle(featureKey)}
                              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                              disabled={isDisabled}
                            />
                            <h4 className="ml-3 text-sm font-medium text-gray-900">
                              {feature.name}
                              {isDisabled && <span className="ml-2 text-xs text-gray-500">(Always included)</span>}
                            </h4>
                          </div>
                          <p className="mt-2 text-sm text-gray-600">
                            {feature.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Selected features summary */}
        <div className="mt-8 p-4 bg-gray-50 rounded-lg">
          <h4 className="text-sm font-medium text-gray-900 mb-2">Selected Features ({Object.values(selectedFeatures).filter(Boolean).length})</h4>
          <div className="flex flex-wrap gap-2">
            {Object.entries(selectedFeatures).map(([key, enabled]) => {
              if (!enabled) return null;
              const feature = availableFeatures.find(f => getFeatureKey(f.name) === key);
              return (
                <span
                  key={key}
                  className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                >
                  {feature?.name || key}
                </span>
              );
            })}
          </div>
        </div>

        {/* Navigation buttons */}
        <div className="flex justify-between mt-8">
          <button
            onClick={onPrevious}
            disabled={isLoading}
            className="px-6 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Previous
          </button>
          <button
            onClick={handleNext}
            disabled={isLoading}
            className="px-6 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
          >
            {isLoading ? 'Saving...' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  );
}
