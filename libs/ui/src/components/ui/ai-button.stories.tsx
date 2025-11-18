import type { Meta, StoryObj } from '@storybook/react';
import { AIButton } from './ai-button.js';

const meta = {
  title: 'UI/AIButton',
  component: AIButton,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'ai-glow', 'ai-neural', 'ai-matrix', 'ai-holographic', 'ai-pulse'],
      description: 'Button variant with AI effects',
    },
    aiState: {
      control: 'select',
      options: ['idle', 'processing', 'success', 'error'],
      description: 'AI processing state',
    },
  },
} satisfies Meta<typeof AIButton>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default AI button
export const Default: Story = {
  args: {
    children: 'AI Button',
    variant: 'ai-glow',
  },
};

// All AI variants
export const Variants: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <AIButton variant="ai-glow">AI Glow</AIButton>
      <AIButton variant="ai-neural">AI Neural</AIButton>
      <AIButton variant="ai-matrix">AI Matrix</AIButton>
      <AIButton variant="ai-holographic">AI Holographic</AIButton>
      <AIButton variant="ai-pulse">AI Pulse</AIButton>
    </div>
  ),
};

// AI states
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <AIButton aiState="idle">Idle State</AIButton>
      <AIButton aiState="processing">Processing...</AIButton>
      <AIButton aiState="success">Success!</AIButton>
      <AIButton aiState="error">Error</AIButton>
    </div>
  ),
};

// Clinical use case - AI-assisted ROM analysis
export const ROMAnalysis: Story = {
  render: () => (
    <div className="w-[500px] space-y-4 p-6 border rounded-lg">
      <h3 className="font-semibold text-lg">ROM Analysis with AI</h3>
      <p className="text-sm text-muted-foreground">
        Use AI to automatically analyze range of motion from captured keyframes
      </p>
      <div className="flex gap-2">
        <AIButton variant="ai-glow" className="flex-1">
          Start AI Analysis
        </AIButton>
      </div>
      <div className="border-t pt-4 space-y-3">
        <AIButton variant="ai-pulse" size="sm" className="w-full">
          AI Posture Detection
        </AIButton>
        <AIButton variant="ai-neural" size="sm" className="w-full">
          AI Angle Calculation
        </AIButton>
        <AIButton variant="ai-holographic" size="sm" className="w-full">
          AI Report Generation
        </AIButton>
      </div>
    </div>
  ),
};
