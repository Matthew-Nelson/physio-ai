'use client';

import React from 'react';

interface CompleteSetupStepProps {
  data: any;
  onComplete: (data: any) => void;
  onPrevious: () => void;
  isLoading: boolean;
}

export default function CompleteSetupStep({
  data,
  onComplete,
  onPrevious,
  isLoading
}: CompleteSetupStepProps) {
  const handleComplete = () => {
    onComplete({
      // Final completion data
      completed_at: new Date().toISOString()
    });
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-sm border p-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Complete Setup</h2>
          <p className="text-gray-600">
            Review your configuration and complete the setup process.
          </p>
        </div>

        {/* Configuration Summary */}
        <div className="space-y-6">
          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Organization Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <span className="text-sm font-medium text-gray-600">Name:</span>
                <p className="text-sm text-gray-900">{data.organization_name}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-600">Type:</span>
                <p className="text-sm text-gray-900">{data.organization_type}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-600">Address:</span>
                <p className="text-sm text-gray-900">{data.address}, {data.city}, {data.state} {data.zip_code}</p>
              </div>
              <div>
                <span className="text-sm font-medium text-gray-600">Phone:</span>
                <p className="text-sm text-gray-900">{data.phone}</p>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Selected Features</h3>
            <div className="flex flex-wrap gap-2">
              {data.selected_features && Object.entries(data.selected_features).map(([key, enabled]) => {
                if (!enabled) return null;
                return (
                  <span
                    key={key}
                    className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                  >
                    {key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                );
              })}
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Configured Roles</h3>
            <div className="flex flex-wrap gap-2">
              {data.roles && data.roles.map((role: any) => (
                <span
                  key={role.name}
                  className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800"
                >
                  {role.label}
                </span>
              ))}
            </div>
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
            onClick={handleComplete}
            disabled={isLoading}
            className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
          >
            {isLoading ? 'Completing Setup...' : 'Complete Setup'}
          </button>
        </div>
      </div>
    </div>
  );
}
