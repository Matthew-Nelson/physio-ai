'use client';

import React from 'react';

interface UserInvitationStepProps {
  data: any;
  onNext: (data: any) => void;
  onPrevious: () => void;
  isLoading: boolean;
}

export default function UserInvitationStep({
  data,
  onNext,
  onPrevious,
  isLoading
}: UserInvitationStepProps) {
  const handleNext = () => {
    onNext({
      // User invitation data would go here
      invited_users: []
    });
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-sm border p-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">User Invitation</h2>
          <p className="text-gray-600">
            Invite team members to join your organization. You can skip this step and invite users later.
          </p>
        </div>

        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Coming Soon</h3>
          <p className="text-gray-600">
            User invitation functionality will be available in a future update.
          </p>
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
            {isLoading ? 'Saving...' : 'Skip for Now'}
          </button>
        </div>
      </div>
    </div>
  );
}
