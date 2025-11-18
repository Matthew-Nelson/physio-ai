import type { Meta, StoryObj } from '@storybook/react';
import { Textarea } from './textarea.js';
import { Label } from './label.js';

const meta = {
  title: 'UI/Textarea',
  component: Textarea,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    disabled: {
      control: 'boolean',
      description: 'Disabled state',
    },
    placeholder: {
      control: 'text',
      description: 'Placeholder text',
    },
  },
} satisfies Meta<typeof Textarea>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default textarea
export const Default: Story = {
  args: {
    placeholder: 'Enter text...',
  },
};

// With label
export const WithLabel: Story = {
  render: () => (
    <div className="w-[500px] space-y-2">
      <Label htmlFor="notes">Clinical Notes</Label>
      <Textarea id="notes" placeholder="Enter notes..." />
    </div>
  ),
};

// Disabled state
export const Disabled: Story = {
  args: {
    placeholder: 'Disabled textarea',
    disabled: true,
  },
};

// Different sizes
export const Sizes: Story = {
  render: () => (
    <div className="w-[500px] space-y-4">
      <div className="space-y-2">
        <Label>Small (default min-height)</Label>
        <Textarea placeholder="Minimum height..." />
      </div>
      <div className="space-y-2">
        <Label>Medium</Label>
        <Textarea placeholder="Medium height..." className="min-h-[150px]" />
      </div>
      <div className="space-y-2">
        <Label>Large</Label>
        <Textarea placeholder="Large height..." className="min-h-[250px]" />
      </div>
    </div>
  ),
};

// Clinical use case - SOAP notes
export const SOAPNotes: Story = {
  render: () => (
    <div className="w-[600px] space-y-4">
      <div className="space-y-2">
        <Label htmlFor="subjective" className="text-base font-semibold">
          Subjective
        </Label>
        <Textarea
          id="subjective"
          placeholder="Patient reports lower back pain that started 3 days ago..."
          className="min-h-[100px]"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="objective" className="text-base font-semibold">
          Objective
        </Label>
        <Textarea
          id="objective"
          placeholder="ROM: Flexion 45° (limited), Extension 20°..."
          className="min-h-[100px]"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="assessment" className="text-base font-semibold">
          Assessment
        </Label>
        <Textarea
          id="assessment"
          placeholder="Acute lumbar strain with muscle spasm..."
          className="min-h-[100px]"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="plan" className="text-base font-semibold">
          Plan
        </Label>
        <Textarea
          id="plan"
          placeholder="Continue PT 2x/week, prescribed exercises..."
          className="min-h-[100px]"
        />
      </div>
    </div>
  ),
};

// With character count
export const WithCharacterCount: Story = {
  render: () => {
    const [value, setValue] = React.useState('');
    const maxLength = 500;

    return (
      <div className="w-[500px] space-y-2">
        <Label htmlFor="notes">Session Notes</Label>
        <Textarea
          id="notes"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Enter session notes..."
          maxLength={maxLength}
        />
        <p className="text-sm text-muted-foreground text-right">
          {value.length} / {maxLength}
        </p>
      </div>
    );
  },
};
