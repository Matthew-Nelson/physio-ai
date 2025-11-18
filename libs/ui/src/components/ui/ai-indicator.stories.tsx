import type { Meta, StoryObj } from '@storybook/react';
import { AIIndicator } from './ai-indicator.js';

const meta = {
  title: 'UI/AIIndicator',
  component: AIIndicator,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    state: {
      control: 'select',
      options: ['idle', 'processing', 'success', 'error'],
      description: 'AI processing state',
    },
    size: {
      control: 'select',
      options: ['sm', 'md', 'lg'],
      description: 'Indicator size',
    },
  },
} satisfies Meta<typeof AIIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default
export const Default: Story = {
  args: {
    state: 'processing',
  },
};

// All states
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <AIIndicator state="idle" />
      <AIIndicator state="processing" />
      <AIIndicator state="success" />
      <AIIndicator state="error" />
    </div>
  ),
};

// All sizes
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <AIIndicator state="processing" size="sm" />
      <AIIndicator state="processing" size="md" />
      <AIIndicator state="processing" size="lg" />
    </div>
  ),
};

// Without text
export const WithoutText: Story = {
  render: () => (
    <div className="flex gap-4">
      <AIIndicator state="idle" showText={false} />
      <AIIndicator state="processing" showText={false} />
      <AIIndicator state="success" showText={false} />
      <AIIndicator state="error" showText={false} />
    </div>
  ),
};

// Clinical use case - ROM analysis status
export const ROMAnalysisStatus: Story = {
  render: () => (
    <div className="w-[500px] p-6 border rounded-lg space-y-4">
      <h3 className="font-semibold text-lg">ROM Analysis Pipeline</h3>
      <div className="space-y-3">
        <div className="flex items-center justify-between p-3 border rounded">
          <span className="text-sm">Pose Detection</span>
          <AIIndicator state="success" size="sm" />
        </div>
        <div className="flex items-center justify-between p-3 border rounded">
          <span className="text-sm">Keyframe Extraction</span>
          <AIIndicator state="success" size="sm" />
        </div>
        <div className="flex items-center justify-between p-3 border rounded">
          <span className="text-sm">Angle Calculation</span>
          <AIIndicator state="processing" size="sm" />
        </div>
        <div className="flex items-center justify-between p-3 border rounded">
          <span className="text-sm">Report Generation</span>
          <AIIndicator state="idle" size="sm" />
        </div>
      </div>
    </div>
  ),
};
