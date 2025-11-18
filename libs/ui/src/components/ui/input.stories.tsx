import type { Meta, StoryObj } from '@storybook/react';
import { Input } from './input.js';
import { Label } from './label.js';

const meta = {
  title: 'UI/Input',
  component: Input,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    type: {
      control: 'select',
      options: ['text', 'email', 'password', 'number', 'tel', 'url', 'search', 'date'],
      description: 'Input type',
    },
    disabled: {
      control: 'boolean',
      description: 'Disabled state',
    },
    placeholder: {
      control: 'text',
      description: 'Placeholder text',
    },
  },
} satisfies Meta<typeof Input>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default input
export const Default: Story = {
  args: {
    placeholder: 'Enter text...',
  },
};

// Input types
export const Types: Story = {
  render: () => (
    <div className="space-y-4 w-[350px]">
      <div>
        <Label>Text Input</Label>
        <Input type="text" placeholder="Enter text..." />
      </div>
      <div>
        <Label>Email Input</Label>
        <Input type="email" placeholder="Enter email..." />
      </div>
      <div>
        <Label>Password Input</Label>
        <Input type="password" placeholder="Enter password..." />
      </div>
      <div>
        <Label>Number Input</Label>
        <Input type="number" placeholder="Enter number..." />
      </div>
      <div>
        <Label>Date Input</Label>
        <Input type="date" />
      </div>
    </div>
  ),
};

// Disabled state
export const Disabled: Story = {
  args: {
    placeholder: 'Disabled input',
    disabled: true,
  },
};

// With label
export const WithLabel: Story = {
  render: () => (
    <div className="w-[350px] space-y-2">
      <Label htmlFor="email">Email Address</Label>
      <Input id="email" type="email" placeholder="name@example.com" />
    </div>
  ),
};

// Clinical use case - Patient demographics
export const PatientDemographics: Story = {
  render: () => (
    <div className="w-[500px] space-y-4">
      <div className="space-y-2">
        <Label htmlFor="first-name">First Name</Label>
        <Input id="first-name" type="text" placeholder="John" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="last-name">Last Name</Label>
        <Input id="last-name" type="text" placeholder="Doe" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="dob">Date of Birth</Label>
        <Input id="dob" type="date" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="mrn">Medical Record Number</Label>
        <Input id="mrn" type="text" placeholder="MRN-123456" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">Phone Number</Label>
        <Input id="phone" type="tel" placeholder="(555) 123-4567" />
      </div>
    </div>
  ),
};

// File input
export const FileInput: Story = {
  render: () => (
    <div className="w-[350px] space-y-2">
      <Label htmlFor="file">Upload Document</Label>
      <Input id="file" type="file" />
    </div>
  ),
};
