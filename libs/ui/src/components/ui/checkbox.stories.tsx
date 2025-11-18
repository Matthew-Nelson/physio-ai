import type { Meta, StoryObj } from '@storybook/react';
import { Checkbox } from './checkbox.js';
import { Label } from './label.js';

const meta = {
  title: 'UI/Checkbox',
  component: Checkbox,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    disabled: {
      control: 'boolean',
      description: 'Disabled state',
    },
    checked: {
      control: 'boolean',
      description: 'Checked state',
    },
  },
} satisfies Meta<typeof Checkbox>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default checkbox
export const Default: Story = {
  args: {},
};

// With label
export const WithLabel: Story = {
  render: () => (
    <div className="flex items-center space-x-2">
      <Checkbox id="terms" />
      <Label htmlFor="terms">Accept terms and conditions</Label>
    </div>
  ),
};

// States
export const States: Story = {
  render: () => (
    <div className="space-y-4">
      <div className="flex items-center space-x-2">
        <Checkbox id="unchecked" />
        <Label htmlFor="unchecked">Unchecked</Label>
      </div>
      <div className="flex items-center space-x-2">
        <Checkbox id="checked" checked />
        <Label htmlFor="checked">Checked</Label>
      </div>
      <div className="flex items-center space-x-2">
        <Checkbox id="disabled" disabled />
        <Label htmlFor="disabled">Disabled (unchecked)</Label>
      </div>
      <div className="flex items-center space-x-2">
        <Checkbox id="disabled-checked" checked disabled />
        <Label htmlFor="disabled-checked">Disabled (checked)</Label>
      </div>
    </div>
  ),
};

// Clinical use case - Consent forms
export const ConsentForm: Story = {
  render: () => (
    <div className="w-[500px] space-y-4 p-4 border rounded-md">
      <h3 className="font-semibold text-lg mb-4">Patient Consent Form</h3>
      <div className="flex items-start space-x-2">
        <Checkbox id="consent-treatment" />
        <Label htmlFor="consent-treatment" className="font-normal leading-relaxed">
          I consent to the proposed treatment plan and understand the associated risks and benefits.
        </Label>
      </div>
      <div className="flex items-start space-x-2">
        <Checkbox id="consent-hipaa" />
        <Label htmlFor="consent-hipaa" className="font-normal leading-relaxed">
          I acknowledge receipt of the Notice of Privacy Practices (HIPAA).
        </Label>
      </div>
      <div className="flex items-start space-x-2">
        <Checkbox id="consent-billing" />
        <Label htmlFor="consent-billing" className="font-normal leading-relaxed">
          I authorize release of information for billing and insurance purposes.
        </Label>
      </div>
      <div className="flex items-start space-x-2">
        <Checkbox id="consent-communication" />
        <Label htmlFor="consent-communication" className="font-normal leading-relaxed">
          I consent to receive appointment reminders via email and SMS.
        </Label>
      </div>
    </div>
  ),
};

// Clinical use case - Medical history checklist
export const MedicalHistory: Story = {
  render: () => (
    <div className="w-[500px] space-y-4 p-4 border rounded-md">
      <h3 className="font-semibold text-lg mb-4">Medical History</h3>
      <p className="text-sm text-muted-foreground mb-4">
        Please check all conditions that apply:
      </p>
      <div className="space-y-3">
        <div className="flex items-center space-x-2">
          <Checkbox id="diabetes" />
          <Label htmlFor="diabetes">Diabetes</Label>
        </div>
        <div className="flex items-center space-x-2">
          <Checkbox id="hypertension" />
          <Label htmlFor="hypertension">Hypertension</Label>
        </div>
        <div className="flex items-center space-x-2">
          <Checkbox id="heart-disease" />
          <Label htmlFor="heart-disease">Heart Disease</Label>
        </div>
        <div className="flex items-center space-x-2">
          <Checkbox id="asthma" />
          <Label htmlFor="asthma">Asthma</Label>
        </div>
        <div className="flex items-center space-x-2">
          <Checkbox id="arthritis" />
          <Label htmlFor="arthritis">Arthritis</Label>
        </div>
        <div className="flex items-center space-x-2">
          <Checkbox id="none" />
          <Label htmlFor="none" className="font-semibold">
            None of the above
          </Label>
        </div>
      </div>
    </div>
  ),
};
