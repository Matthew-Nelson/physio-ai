import type { Meta, StoryObj } from '@storybook/react';
import { Switch } from './switch.js';
import { Label } from './label.js';

const meta = {
  title: 'UI/Switch',
  component: Switch,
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
} satisfies Meta<typeof Switch>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default switch
export const Default: Story = {
  args: {},
};

// With label
export const WithLabel: Story = {
  render: () => (
    <div className="flex items-center space-x-2">
      <Switch id="airplane-mode" />
      <Label htmlFor="airplane-mode">Airplane Mode</Label>
    </div>
  ),
};

// States
export const States: Story = {
  render: () => (
    <div className="space-y-4">
      <div className="flex items-center space-x-2">
        <Switch id="off" />
        <Label htmlFor="off">Off</Label>
      </div>
      <div className="flex items-center space-x-2">
        <Switch id="on" checked />
        <Label htmlFor="on">On</Label>
      </div>
      <div className="flex items-center space-x-2">
        <Switch id="disabled-off" disabled />
        <Label htmlFor="disabled-off">Disabled (off)</Label>
      </div>
      <div className="flex items-center space-x-2">
        <Switch id="disabled-on" checked disabled />
        <Label htmlFor="disabled-on">Disabled (on)</Label>
      </div>
    </div>
  ),
};

// Clinical use case - Feature toggles
export const ClinicalFeatures: Story = {
  render: () => (
    <div className="w-[500px] space-y-4 p-4 border rounded-md">
      <h3 className="font-semibold text-lg mb-4">Patient Portal Settings</h3>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="appointment-reminders">Appointment Reminders</Label>
            <p className="text-sm text-muted-foreground">
              Receive email and SMS reminders for upcoming appointments
            </p>
          </div>
          <Switch id="appointment-reminders" checked />
        </div>
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="test-results">Test Results Notifications</Label>
            <p className="text-sm text-muted-foreground">
              Get notified when new test results are available
            </p>
          </div>
          <Switch id="test-results" checked />
        </div>
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="marketing">Marketing Communications</Label>
            <p className="text-sm text-muted-foreground">
              Receive updates about new services and health tips
            </p>
          </div>
          <Switch id="marketing" />
        </div>
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="research">Clinical Research</Label>
            <p className="text-sm text-muted-foreground">
              Allow anonymized data for medical research
            </p>
          </div>
          <Switch id="research" />
        </div>
      </div>
    </div>
  ),
};

// Clinical use case - ROM capture settings
export const ROMSettings: Story = {
  render: () => (
    <div className="w-[500px] space-y-4 p-4 border rounded-md">
      <h3 className="font-semibold text-lg mb-4">ROM Capture Settings</h3>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="auto-save">Auto-save Keyframes</Label>
            <p className="text-sm text-muted-foreground">
              Automatically save keyframes during ROM capture
            </p>
          </div>
          <Switch id="auto-save" checked />
        </div>
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="confidence-filter">Low Confidence Filter</Label>
            <p className="text-sm text-muted-foreground">
              Filter out keyframes with low detection confidence
            </p>
          </div>
          <Switch id="confidence-filter" checked />
        </div>
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="audio-feedback">Audio Feedback</Label>
            <p className="text-sm text-muted-foreground">
              Play sounds during ROM capture
            </p>
          </div>
          <Switch id="audio-feedback" />
        </div>
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="encryption">Client-side Encryption</Label>
            <p className="text-sm text-muted-foreground">
              Encrypt keyframes before transmission (HIPAA required)
            </p>
          </div>
          <Switch id="encryption" checked disabled />
        </div>
      </div>
    </div>
  ),
};
