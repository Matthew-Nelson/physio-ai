import type { Meta, StoryObj } from '@storybook/react';
import { Alert, AlertDescription, AlertTitle } from './alert.js';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';

const meta = {
  title: 'UI/Alert',
  component: Alert,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'destructive', 'success', 'warning', 'info'],
      description: 'Alert variant',
    },
  },
} satisfies Meta<typeof Alert>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default alert
export const Default: Story = {
  render: () => (
    <Alert className="w-[500px]">
      <Info className="h-4 w-4" />
      <AlertTitle>Heads up!</AlertTitle>
      <AlertDescription>
        You can add components to your app using the cli.
      </AlertDescription>
    </Alert>
  ),
};

// All variants
export const Variants: Story = {
  render: () => (
    <div className="w-[500px] space-y-4">
      <Alert variant="default">
        <Info className="h-4 w-4" />
        <AlertTitle>Default</AlertTitle>
        <AlertDescription>This is a default alert message.</AlertDescription>
      </Alert>

      <Alert variant="info">
        <Info className="h-4 w-4" />
        <AlertTitle>Info</AlertTitle>
        <AlertDescription>This is an informational message.</AlertDescription>
      </Alert>

      <Alert variant="success">
        <CheckCircle2 className="h-4 w-4" />
        <AlertTitle>Success</AlertTitle>
        <AlertDescription>Your changes have been saved successfully.</AlertDescription>
      </Alert>

      <Alert variant="warning">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Warning</AlertTitle>
        <AlertDescription>
          Please review the information before proceeding.
        </AlertDescription>
      </Alert>

      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Error</AlertTitle>
        <AlertDescription>
          There was an error processing your request.
        </AlertDescription>
      </Alert>
    </div>
  ),
};

// Without icon
export const WithoutIcon: Story = {
  render: () => (
    <Alert className="w-[500px]">
      <AlertTitle>Notice</AlertTitle>
      <AlertDescription>This alert doesn't have an icon.</AlertDescription>
    </Alert>
  ),
};

// Description only
export const DescriptionOnly: Story = {
  render: () => (
    <Alert className="w-[500px]">
      <AlertDescription>
        This is a simple alert with only a description.
      </AlertDescription>
    </Alert>
  ),
};

// Clinical use case - Patient safety alerts
export const PatientSafetyAlerts: Story = {
  render: () => (
    <div className="w-[600px] space-y-4">
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Critical Allergy Alert</AlertTitle>
        <AlertDescription>
          Patient has severe penicillin allergy (documented 2023-05-12). Do not prescribe
          penicillin-based antibiotics. Alternative: Cephalosporins or Macrolides.
        </AlertDescription>
      </Alert>

      <Alert variant="warning">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Fall Risk</AlertTitle>
        <AlertDescription>
          Patient is at high risk for falls. Use gait belt during ambulation and ensure
          clear pathways.
        </AlertDescription>
      </Alert>

      <Alert variant="info">
        <Info className="h-4 w-4" />
        <AlertTitle>Insurance Pre-Authorization Required</AlertTitle>
        <AlertDescription>
          Certain procedures require pre-authorization from patient's insurance provider.
          Please verify before scheduling.
        </AlertDescription>
      </Alert>
    </div>
  ),
};

// Clinical use case - Appointment notifications
export const AppointmentNotifications: Story = {
  render: () => (
    <div className="w-[600px] space-y-4">
      <Alert variant="success">
        <CheckCircle2 className="h-4 w-4" />
        <AlertTitle>Appointment Confirmed</AlertTitle>
        <AlertDescription>
          Appointment with John Doe on November 24, 2025 at 2:00 PM has been confirmed.
          Reminder sent via SMS and email.
        </AlertDescription>
      </Alert>

      <Alert variant="warning">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Upcoming Appointment Conflict</AlertTitle>
        <AlertDescription>
          The requested time slot overlaps with an existing appointment. Please select
          a different time or reschedule the conflicting appointment.
        </AlertDescription>
      </Alert>

      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertTitle>Appointment Cancellation</AlertTitle>
        <AlertDescription>
          Patient cancelled appointment less than 24 hours in advance. Late cancellation
          fee may apply per clinic policy.
        </AlertDescription>
      </Alert>
    </div>
  ),
};

// Clinical use case - System status
export const SystemStatus: Story = {
  render: () => (
    <div className="w-[600px] space-y-4">
      <Alert variant="info">
        <Info className="h-4 w-4" />
        <AlertTitle>Scheduled Maintenance</AlertTitle>
        <AlertDescription>
          The system will be undergoing scheduled maintenance on Saturday, November 25
          from 2:00 AM to 6:00 AM EST. EMR will be unavailable during this time.
        </AlertDescription>
      </Alert>

      <Alert variant="success">
        <CheckCircle2 className="h-4 w-4" />
        <AlertTitle>HIPAA Audit Log Updated</AlertTitle>
        <AlertDescription>
          All patient data access has been logged successfully. Audit reports are
          available in the compliance dashboard.
        </AlertDescription>
      </Alert>
    </div>
  ),
};
