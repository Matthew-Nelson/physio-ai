import type { Meta, StoryObj } from '@storybook/react';
import { Label } from './label.js';
import { Input } from './input.js';
import { Checkbox } from './checkbox.js';

const meta = {
  title: 'UI/Label',
  component: Label,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Label>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default label
export const Default: Story = {
  args: {
    children: 'Label text',
  },
};

// With input
export const WithInput: Story = {
  render: () => (
    <div className="w-[350px] space-y-2">
      <Label htmlFor="email">Email Address</Label>
      <Input id="email" type="email" placeholder="name@example.com" />
    </div>
  ),
};

// With checkbox
export const WithCheckbox: Story = {
  render: () => (
    <div className="flex items-center space-x-2">
      <Checkbox id="terms" />
      <Label htmlFor="terms">Accept terms and conditions</Label>
    </div>
  ),
};

// Required field indicator
export const RequiredField: Story = {
  render: () => (
    <div className="w-[350px] space-y-2">
      <Label htmlFor="required">
        Required Field <span className="text-destructive">*</span>
      </Label>
      <Input id="required" type="text" placeholder="This field is required" />
    </div>
  ),
};

// Clinical use case - Form labels
export const ClinicalFormLabels: Story = {
  render: () => (
    <div className="w-[500px] space-y-4">
      <div className="space-y-2">
        <Label htmlFor="patient-name">
          Patient Name <span className="text-destructive">*</span>
        </Label>
        <Input id="patient-name" type="text" placeholder="John Doe" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="diagnosis">
          Primary Diagnosis <span className="text-muted-foreground">(ICD-10)</span>
        </Label>
        <Input id="diagnosis" type="text" placeholder="M54.5 - Low back pain" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="treatment-plan">Treatment Plan</Label>
        <Input id="treatment-plan" type="text" placeholder="Physical therapy 2x/week" />
      </div>
      <div className="flex items-center space-x-2">
        <Checkbox id="consent" />
        <Label htmlFor="consent">Patient consent obtained</Label>
      </div>
    </div>
  ),
};
