import type { Meta, StoryObj } from '@storybook/react';
import { RadioGroup, RadioGroupItem } from './radio-group.js';
import { Label } from './label.js';

const meta = {
  title: 'UI/RadioGroup',
  component: RadioGroup,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    disabled: {
      control: 'boolean',
      description: 'Disabled state',
    },
  },
} satisfies Meta<typeof RadioGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default radio group
export const Default: Story = {
  render: () => (
    <RadioGroup defaultValue="option-1">
      <div className="flex items-center space-x-2">
        <RadioGroupItem value="option-1" id="option-1" />
        <Label htmlFor="option-1">Option 1</Label>
      </div>
      <div className="flex items-center space-x-2">
        <RadioGroupItem value="option-2" id="option-2" />
        <Label htmlFor="option-2">Option 2</Label>
      </div>
      <div className="flex items-center space-x-2">
        <RadioGroupItem value="option-3" id="option-3" />
        <Label htmlFor="option-3">Option 3</Label>
      </div>
    </RadioGroup>
  ),
};

// Disabled state
export const Disabled: Story = {
  render: () => (
    <RadioGroup defaultValue="option-1" disabled>
      <div className="flex items-center space-x-2">
        <RadioGroupItem value="option-1" id="disabled-1" />
        <Label htmlFor="disabled-1">Option 1 (disabled)</Label>
      </div>
      <div className="flex items-center space-x-2">
        <RadioGroupItem value="option-2" id="disabled-2" />
        <Label htmlFor="disabled-2">Option 2 (disabled)</Label>
      </div>
    </RadioGroup>
  ),
};

// Clinical use case - Pain level assessment
export const PainLevel: Story = {
  render: () => (
    <div className="w-[500px] space-y-4 p-4 border rounded-md">
      <h3 className="font-semibold text-lg mb-2">Pain Level Assessment</h3>
      <p className="text-sm text-muted-foreground mb-4">
        On a scale of 0-10, how would you rate your pain today?
      </p>
      <RadioGroup defaultValue="moderate">
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="none" id="pain-none" />
          <Label htmlFor="pain-none">0-2: No pain / Minimal</Label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="mild" id="pain-mild" />
          <Label htmlFor="pain-mild">3-4: Mild pain</Label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="moderate" id="pain-moderate" />
          <Label htmlFor="pain-moderate">5-6: Moderate pain</Label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="severe" id="pain-severe" />
          <Label htmlFor="pain-severe">7-8: Severe pain</Label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="extreme" id="pain-extreme" />
          <Label htmlFor="pain-extreme">9-10: Extreme pain</Label>
        </div>
      </RadioGroup>
    </div>
  ),
};

// Clinical use case - Gender selection
export const Demographics: Story = {
  render: () => (
    <div className="w-[500px] space-y-6 p-4 border rounded-md">
      <div>
        <h3 className="font-semibold text-base mb-3">Sex Assigned at Birth</h3>
        <RadioGroup defaultValue="female">
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="male" id="sex-male" />
            <Label htmlFor="sex-male">Male</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="female" id="sex-female" />
            <Label htmlFor="sex-female">Female</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="other" id="sex-other" />
            <Label htmlFor="sex-other">Other</Label>
          </div>
        </RadioGroup>
      </div>

      <div>
        <h3 className="font-semibold text-base mb-3">Preferred Contact Method</h3>
        <RadioGroup defaultValue="email">
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="email" id="contact-email" />
            <Label htmlFor="contact-email">Email</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="phone" id="contact-phone" />
            <Label htmlFor="contact-phone">Phone</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="sms" id="contact-sms" />
            <Label htmlFor="contact-sms">Text Message (SMS)</Label>
          </div>
          <div className="flex items-center space-x-2">
            <RadioGroupItem value="mail" id="contact-mail" />
            <Label htmlFor="contact-mail">Postal Mail</Label>
          </div>
        </RadioGroup>
      </div>
    </div>
  ),
};

// Clinical use case - Treatment frequency
export const TreatmentPlan: Story = {
  render: () => (
    <div className="w-[500px] space-y-4 p-4 border rounded-md">
      <h3 className="font-semibold text-lg mb-2">Physical Therapy Frequency</h3>
      <p className="text-sm text-muted-foreground mb-4">
        Select recommended treatment frequency:
      </p>
      <RadioGroup defaultValue="2x-week">
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="1x-week" id="freq-1x" />
          <Label htmlFor="freq-1x">1x per week (Maintenance)</Label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="2x-week" id="freq-2x" />
          <Label htmlFor="freq-2x">2x per week (Standard)</Label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="3x-week" id="freq-3x" />
          <Label htmlFor="freq-3x">3x per week (Intensive)</Label>
        </div>
        <div className="flex items-center space-x-2">
          <RadioGroupItem value="daily" id="freq-daily" />
          <Label htmlFor="freq-daily">Daily (Acute rehabilitation)</Label>
        </div>
      </RadioGroup>
    </div>
  ),
};
