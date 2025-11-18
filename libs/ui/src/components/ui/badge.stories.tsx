import type { Meta, StoryObj } from '@storybook/react';
import { Badge } from './badge.js';

const meta = {
  title: 'UI/Badge',
  component: Badge,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'secondary', 'destructive', 'outline'],
      description: 'Badge variant',
    },
  },
} satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default badge
export const Default: Story = {
  args: {
    children: 'Badge',
  },
};

// All variants
export const Variants: Story = {
  render: () => (
    <div className="flex gap-2">
      <Badge variant="default">Default</Badge>
      <Badge variant="secondary">Secondary</Badge>
      <Badge variant="destructive">Destructive</Badge>
      <Badge variant="outline">Outline</Badge>
    </div>
  ),
};

// Clinical use case - Status badges
export const StatusBadges: Story = {
  render: () => (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="text-sm w-32">Active Case:</span>
        <Badge variant="default" className="bg-green-600">Active</Badge>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm w-32">Pending:</span>
        <Badge variant="secondary" className="bg-yellow-600">Pending</Badge>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm w-32">Completed:</span>
        <Badge variant="outline" className="border-green-600 text-green-600">Completed</Badge>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm w-32">Cancelled:</span>
        <Badge variant="destructive">Cancelled</Badge>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm w-32">On Hold:</span>
        <Badge variant="secondary">On Hold</Badge>
      </div>
    </div>
  ),
};

// Clinical use case - Severity badges
export const SeverityBadges: Story = {
  render: () => (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <span className="text-sm w-32">Critical:</span>
        <Badge variant="destructive">Critical</Badge>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm w-32">High:</span>
        <Badge className="bg-orange-600">High</Badge>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm w-32">Medium:</span>
        <Badge className="bg-yellow-600">Medium</Badge>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm w-32">Low:</span>
        <Badge className="bg-blue-600">Low</Badge>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm w-32">Normal:</span>
        <Badge variant="secondary">Normal</Badge>
      </div>
    </div>
  ),
};

// Clinical use case - Patient list with badges
export const PatientList: Story = {
  render: () => (
    <div className="w-[600px] border rounded-lg">
      <div className="p-4 border-b flex justify-between items-center">
        <div>
          <div className="font-semibold">John Doe</div>
          <div className="text-sm text-muted-foreground">MRN: 12345</div>
        </div>
        <div className="flex gap-2">
          <Badge variant="default" className="bg-green-600">Active</Badge>
          <Badge variant="destructive">Allergy Alert</Badge>
        </div>
      </div>

      <div className="p-4 border-b flex justify-between items-center">
        <div>
          <div className="font-semibold">Jane Smith</div>
          <div className="text-sm text-muted-foreground">MRN: 67890</div>
        </div>
        <div className="flex gap-2">
          <Badge variant="secondary" className="bg-yellow-600">Pending Authorization</Badge>
        </div>
      </div>

      <div className="p-4 border-b flex justify-between items-center">
        <div>
          <div className="font-semibold">Robert Johnson</div>
          <div className="text-sm text-muted-foreground">MRN: 11223</div>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline" className="border-green-600 text-green-600">
            Discharged
          </Badge>
        </div>
      </div>
    </div>
  ),
};

// Clinical use case - Appointment types
export const AppointmentTypes: Story = {
  render: () => (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Badge className="bg-blue-600">Initial Evaluation</Badge>
        <span className="text-sm">Nov 24, 2025 • 2:00 PM</span>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="default">Follow-up</Badge>
        <span className="text-sm">Nov 27, 2025 • 10:00 AM</span>
      </div>
      <div className="flex items-center gap-2">
        <Badge variant="secondary">Re-evaluation</Badge>
        <span className="text-sm">Dec 1, 2025 • 3:30 PM</span>
      </div>
      <div className="flex items-center gap-2">
        <Badge className="bg-purple-600">Discharge</Badge>
        <span className="text-sm">Dec 8, 2025 • 1:00 PM</span>
      </div>
    </div>
  ),
};

// Clinical use case - Medication urgency
export const MedicationBadges: Story = {
  render: () => (
    <div className="w-[500px] space-y-3">
      <div className="flex justify-between items-center p-3 border rounded">
        <div>
          <div className="font-medium">Ibuprofen 400mg</div>
          <div className="text-sm text-muted-foreground">PRN - As needed</div>
        </div>
        <Badge variant="secondary">PRN</Badge>
      </div>

      <div className="flex justify-between items-center p-3 border rounded">
        <div>
          <div className="font-medium">Lisinopril 10mg</div>
          <div className="text-sm text-muted-foreground">Daily - Morning</div>
        </div>
        <Badge className="bg-green-600">Active</Badge>
      </div>

      <div className="flex justify-between items-center p-3 border rounded">
        <div>
          <div className="font-medium">Amoxicillin 500mg</div>
          <div className="text-sm text-muted-foreground">Course completed</div>
        </div>
        <Badge variant="outline">Discontinued</Badge>
      </div>
    </div>
  ),
};
