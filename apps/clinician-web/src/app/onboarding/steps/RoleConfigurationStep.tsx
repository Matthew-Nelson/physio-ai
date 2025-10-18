'use client';

import React, { useState } from 'react';

interface RoleConfigurationStepProps {
  data: any;
  onNext: (data: any) => void;
  onPrevious: () => void;
  isLoading: boolean;
}

const DEFAULT_ROLES = [
  {
    name: 'PHYSICAL_THERAPIST',
    label: 'Physical Therapist',
    description: 'Full access to clinical features and patient management'
  },
  {
    name: 'ADMIN',
    label: 'Administrator',
    description: 'Full access to all features and system administration'
  },
  {
    name: 'BILLING_COORDINATOR',
    label: 'Billing Coordinator',
    description: 'Access to billing and insurance features'
  },
  {
    name: 'RECEPTION_STAFF',
    label: 'Reception Staff',
    description: 'Access to scheduling and basic patient information'
  },
  {
    name: 'CLINICAL_DIRECTOR',
    label: 'Clinical Director',
    description: 'Management access to clinical features and reporting'
  }
];

export default function RoleConfigurationStep({
  data,
  onNext,
  onPrevious,
  isLoading
}: RoleConfigurationStepProps) {
  const [roles, setRoles] = useState(data.roles || DEFAULT_ROLES.map(role => ({
    ...role,
    enabled: true
  })));

  const handleRoleToggle = (roleName: string) => {
    setRoles(prev => prev.map(role =>
      role.name === roleName
        ? { ...role, enabled: !role.enabled }
        : role
    ));
  };

  const handleNext = () => {
    onNext({
      roles: roles.filter(role => role.enabled)
    });
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-sm border p-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Role Configuration</h2>
          <p className="text-gray-600">
            Configure which roles will be available in your organization. You can always add more roles later.
          </p>
        </div>

        <div className="space-y-4">
          {roles.map((role) => (
            <div
              key={role.name}
              className={`
                border rounded-lg p-4 transition-all duration-200
                ${role.enabled
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 bg-gray-50'
                }
              `}
            >
              <div className="flex items-start">
                <input
                  type="checkbox"
                  checked={role.enabled}
                  onChange={() => handleRoleToggle(role.name)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded mt-1"
                />
                <div className="ml-3 flex-1">
                  <h3 className="text-sm font-medium text-gray-900">{role.label}</h3>
                  <p className="text-sm text-gray-600 mt-1">{role.description}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Selected roles summary */}
        <div className="mt-8 p-4 bg-gray-50 rounded-lg">
          <h4 className="text-sm font-medium text-gray-900 mb-2">
            Selected Roles ({roles.filter(role => role.enabled).length})
          </h4>
          <div className="flex flex-wrap gap-2">
            {roles.filter(role => role.enabled).map((role) => (
              <span
                key={role.name}
                className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
              >
                {role.label}
              </span>
            ))}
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
