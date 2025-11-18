import type { Meta, StoryObj } from '@storybook/react';
import { AIActionButton } from './ai-action-button.js';

const meta = {
  title: 'UI/AIActionButton',
  component: AIActionButton,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    effect: {
      control: 'select',
      options: ['glow', 'neural', 'matrix', 'holographic', 'pulse'],
      description: 'AI visual effect',
    },
    aiState: {
      control: 'select',
      options: ['idle', 'processing', 'success', 'error'],
      description: 'AI processing state',
    },
  },
} satisfies Meta<typeof AIActionButton>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default
export const Default: Story = {
  args: {
    children: 'AI Action',
    effect: 'glow',
  },
};

// All effects
export const Effects: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <AIActionButton effect="glow">Glow Effect</AIActionButton>
      <AIActionButton effect="neural">Neural Effect</AIActionButton>
      <AIActionButton effect="matrix">Matrix Effect</AIActionButton>
      <AIActionButton effect="holographic">Holographic Effect</AIActionButton>
      <AIActionButton effect="pulse">Pulse Effect</AIActionButton>
    </div>
  ),
};

// States
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <AIActionButton aiState="idle" effect="glow">Idle</AIActionButton>
      <AIActionButton aiState="processing" effect="pulse">Processing...</AIActionButton>
      <AIActionButton aiState="success" effect="glow">Success!</AIActionButton>
      <AIActionButton aiState="error" effect="glow">Error</AIActionButton>
    </div>
  ),
};

// Icon positions
export const IconPositions: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <AIActionButton iconPosition="left">Icon Left</AIActionButton>
      <AIActionButton iconPosition="right">Icon Right</AIActionButton>
      <AIActionButton showIcon={false}>No Icon</AIActionButton>
    </div>
  ),
};
