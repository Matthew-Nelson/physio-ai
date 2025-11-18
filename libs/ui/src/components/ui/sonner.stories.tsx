import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { toast } from 'sonner';
import { Button } from './button.js';
import { Toaster } from './sonner.js';

// Wrapper component that includes the Toaster
function SonnerDemo({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Toaster />
      {children}
    </>
  );
}

const meta = {
  title: 'UI/Sonner',
  component: SonnerDemo,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof SonnerDemo>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default toast
export const Default: Story = {
  render: () => {
    return (
      <SonnerDemo>
        <Button onClick={() => toast('Event has been created.')}>Show Toast</Button>
      </SonnerDemo>
    );
  },
};

// Toast types
export const Types: Story = {
  render: () => {
    return (
      <SonnerDemo>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => toast('Event has been created.')}>Default</Button>
          <Button onClick={() => toast.success('Event has been created.')}>Success</Button>
          <Button onClick={() => toast.info('Be at the area 10 minutes before the event time.')}>
            Info
          </Button>
          <Button onClick={() => toast.warning('Event start time cannot be earlier than 8am.')}>
            Warning
          </Button>
          <Button onClick={() => toast.error('Event has not been created.')}>Error</Button>
          <Button onClick={() => toast.loading('Loading...')}>Loading</Button>
        </div>
      </SonnerDemo>
    );
  },
};

// With description
export const WithDescription: Story = {
  render: () => {
    return (
      <SonnerDemo>
        <Button
          onClick={() =>
            toast('Event has been created.', {
              description: 'Monday, January 3rd at 6:00pm',
            })
          }
        >
          Show Toast
        </Button>
      </SonnerDemo>
    );
  },
};

// With action
export const WithAction: Story = {
  render: () => {
    return (
      <SonnerDemo>
        <Button
          onClick={() =>
            toast('Event has been created.', {
              action: {
                label: 'Undo',
                onClick: () => toast('Undo action triggered'),
              },
            })
          }
        >
          Show Toast
        </Button>
      </SonnerDemo>
    );
  },
};

// Promise toast
export const Promise: Story = {
  render: () => {
    const handleClick = () => {
      const promise = () =>
        new Promise((resolve) => setTimeout(() => resolve({ name: 'John' }), 2000));

      toast.promise(promise, {
        loading: 'Loading...',
        success: 'Data loaded successfully',
        error: 'Error loading data',
      });
    };

    return (
      <SonnerDemo>
        <Button onClick={handleClick}>Show Promise Toast</Button>
      </SonnerDemo>
    );
  },
};

// Clinical - Patient saved
export const PatientSaved: Story = {
  render: () => {
    return (
      <SonnerDemo>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Patient Form</h3>
          <p className="text-sm text-muted-foreground">Save patient to see success notification</p>
          <Button
            onClick={() =>
              toast.success('Patient Saved', {
                description: 'John Doe (MRN: 123456) has been successfully saved.',
              })
            }
          >
            Save Patient
          </Button>
        </div>
      </SonnerDemo>
    );
  },
};

// Clinical - Encounter saved with action
export const EncounterSaved: Story = {
  render: () => {
    return (
      <SonnerDemo>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Encounter Documentation</h3>
          <p className="text-sm text-muted-foreground">Document and save encounter</p>
          <Button
            onClick={() =>
              toast.success('Encounter Saved', {
                description: 'Encounter #E-2025-001234 has been documented and saved.',
                action: {
                  label: 'View',
                  onClick: () => toast.info('Opening encounter...'),
                },
              })
            }
          >
            Save Encounter
          </Button>
        </div>
      </SonnerDemo>
    );
  },
};

// Clinical - ROM measurement
export const ROMMeasurement: Story = {
  render: () => {
    return (
      <SonnerDemo>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">ROM Measurement</h3>
          <p className="text-sm text-muted-foreground">Capture shoulder flexion measurement</p>
          <Button
            onClick={() =>
              toast.success('ROM Measurement Captured', {
                description: 'Shoulder flexion: 145° (80% of normal)',
                action: {
                  label: 'Details',
                  onClick: () => toast.info('Opening ROM details...'),
                },
              })
            }
          >
            Capture ROM
          </Button>
        </div>
      </SonnerDemo>
    );
  },
};

// Clinical - Error handling
export const ErrorSaving: Story = {
  render: () => {
    return (
      <SonnerDemo>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Patient Form</h3>
          <p className="text-sm text-muted-foreground">Simulate a save error</p>
          <Button
            variant="destructive"
            onClick={() =>
              toast.error('Error Saving Patient', {
                description: 'Failed to save patient record. Please try again.',
                action: {
                  label: 'Retry',
                  onClick: () => toast.info('Retrying...'),
                },
              })
            }
          >
            Trigger Error
          </Button>
        </div>
      </SonnerDemo>
    );
  },
};

// Clinical - Appointment scheduled
export const AppointmentScheduled: Story = {
  render: () => {
    return (
      <SonnerDemo>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Schedule Appointment</h3>
          <p className="text-sm text-muted-foreground">Schedule appointment for patient</p>
          <Button
            onClick={() =>
              toast.success('Appointment Scheduled', {
                description: 'John Doe - Follow-up visit on Dec 15, 2025 at 10:00 AM',
                action: {
                  label: 'Calendar',
                  onClick: () => toast.info('Opening calendar...'),
                },
              })
            }
          >
            Schedule Appointment
          </Button>
        </div>
      </SonnerDemo>
    );
  },
};

// Clinical - Medication added
export const MedicationAdded: Story = {
  render: () => {
    return (
      <SonnerDemo>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Add Medication</h3>
          <p className="text-sm text-muted-foreground">Add medication to patient record</p>
          <Button
            onClick={() =>
              toast.success('Medication Added', {
                description: 'Ibuprofen 400mg added to patient medication list.',
              })
            }
          >
            Add Medication
          </Button>
        </div>
      </SonnerDemo>
    );
  },
};

// Clinical - Goal achieved
export const GoalAchieved: Story = {
  render: () => {
    return (
      <SonnerDemo>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Treatment Goals</h3>
          <p className="text-sm text-muted-foreground">Mark goal as achieved</p>
          <Button
            onClick={() =>
              toast.success('Goal Achieved! 🎉', {
                description: 'Patient achieved 150° shoulder flexion ROM (target: 150°)',
                action: {
                  label: 'Progress',
                  onClick: () => toast.info('Opening progress chart...'),
                },
              })
            }
          >
            Mark Goal Achieved
          </Button>
        </div>
      </SonnerDemo>
    );
  },
};

// Clinical - Promise example (saving patient)
export const SavingPatientAsync: Story = {
  render: () => {
    const handleSave = () => {
      const savePatient = () =>
        new Promise((resolve, reject) => {
          setTimeout(() => {
            // Simulate success 80% of the time
            if (Math.random() > 0.2) {
              resolve({ id: '123456', name: 'John Doe' });
            } else {
              reject(new Error('Network error'));
            }
          }, 2000);
        });

      toast.promise(savePatient, {
        loading: 'Saving patient...',
        success: (data: any) => `Patient ${data.name} saved successfully!`,
        error: 'Failed to save patient. Please try again.',
      });
    };

    return (
      <SonnerDemo>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Async Patient Save</h3>
          <p className="text-sm text-muted-foreground">
            Demonstrates loading, success, and error states
          </p>
          <Button onClick={handleSave}>Save Patient (Async)</Button>
        </div>
      </SonnerDemo>
    );
  },
};

// Clinical - Multiple notifications
export const MultipleToasts: Story = {
  render: () => {
    return (
      <SonnerDemo>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Multiple Notifications</h3>
          <p className="text-sm text-muted-foreground">Trigger multiple toasts</p>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() =>
                toast.success('Patient Saved', {
                  description: 'John Doe has been saved.',
                })
              }
            >
              Save Patient
            </Button>
            <Button
              onClick={() =>
                toast.success('Encounter Created', {
                  description: 'New encounter has been created.',
                })
              }
            >
              Create Encounter
            </Button>
            <Button
              onClick={() =>
                toast.info('Appointment Reminder', {
                  description: 'Patient has appointment tomorrow at 10:00 AM',
                })
              }
            >
              Show Reminder
            </Button>
            <Button
              variant="destructive"
              onClick={() =>
                toast.error('Error', {
                  description: 'Something went wrong.',
                })
              }
            >
              Trigger Error
            </Button>
          </div>
        </div>
      </SonnerDemo>
    );
  },
};

// Clinical - Warning example
export const ValidationWarning: Story = {
  render: () => {
    return (
      <SonnerDemo>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Form Validation</h3>
          <p className="text-sm text-muted-foreground">Validation warning example</p>
          <Button
            onClick={() =>
              toast.warning('Missing Required Fields', {
                description: 'Please fill in Date of Birth and Primary Diagnosis.',
              })
            }
          >
            Submit Form (Missing Fields)
          </Button>
        </div>
      </SonnerDemo>
    );
  },
};
