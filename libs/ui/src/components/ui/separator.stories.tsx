import type { Meta, StoryObj } from '@storybook/react';
import { Separator } from './separator.js';

const meta = {
  title: 'UI/Separator',
  component: Separator,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    orientation: {
      control: 'select',
      options: ['horizontal', 'vertical'],
      description: 'Separator orientation',
    },
  },
} satisfies Meta<typeof Separator>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default (horizontal)
export const Default: Story = {
  render: () => (
    <div className="w-[400px]">
      <div className="space-y-1">
        <h4 className="text-sm font-medium leading-none">Radix Primitives</h4>
        <p className="text-sm text-muted-foreground">
          An open-source UI component library.
        </p>
      </div>
      <Separator className="my-4" />
      <div className="flex h-5 items-center space-x-4 text-sm">
        <div>Blog</div>
        <Separator orientation="vertical" />
        <div>Docs</div>
        <Separator orientation="vertical" />
        <div>Source</div>
      </div>
    </div>
  ),
};

// Horizontal separator
export const Horizontal: Story = {
  render: () => (
    <div className="w-[400px] space-y-4">
      <div>Section 1</div>
      <Separator />
      <div>Section 2</div>
      <Separator />
      <div>Section 3</div>
    </div>
  ),
};

// Vertical separator
export const Vertical: Story = {
  render: () => (
    <div className="flex h-[100px] items-center space-x-4">
      <div>Item 1</div>
      <Separator orientation="vertical" />
      <div>Item 2</div>
      <Separator orientation="vertical" />
      <div>Item 3</div>
    </div>
  ),
};

// Clinical use case - Patient card sections
export const PatientCardSections: Story = {
  render: () => (
    <div className="w-[500px] border rounded-lg p-6">
      <div>
        <h3 className="font-semibold text-lg">John Doe</h3>
        <p className="text-sm text-muted-foreground">MRN: 12345 • DOB: 01/15/1980</p>
      </div>

      <Separator className="my-4" />

      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Primary Diagnosis:</span>
          <span>M54.5 - Low back pain</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Treatment Frequency:</span>
          <span>2x per week</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Next Appointment:</span>
          <span>Nov 24, 2025</span>
        </div>
      </div>

      <Separator className="my-4" />

      <div className="space-y-2">
        <h4 className="font-medium">Active Cases</h4>
        <div className="text-sm text-muted-foreground">
          Lower Back Rehabilitation (Week 3 of 8)
        </div>
      </div>
    </div>
  ),
};

// Clinical use case - SOAP note sections
export const SOAPNoteSections: Story = {
  render: () => (
    <div className="w-[600px] border rounded-lg p-6">
      <div>
        <h4 className="font-semibold mb-2">Subjective</h4>
        <p className="text-sm">
          Patient reports lower back pain that started 3 days ago after lifting heavy objects.
          Pain is 6/10, worse with bending forward.
        </p>
      </div>

      <Separator className="my-4" />

      <div>
        <h4 className="font-semibold mb-2">Objective</h4>
        <p className="text-sm">
          ROM: Flexion 45° (limited), Extension 20°. Positive straight leg raise test on right.
          Muscle spasm palpable in lumbar paraspinals.
        </p>
      </div>

      <Separator className="my-4" />

      <div>
        <h4 className="font-semibold mb-2">Assessment</h4>
        <p className="text-sm">
          Acute lumbar strain with muscle spasm. Patient showing improvement from previous visit.
        </p>
      </div>

      <Separator className="my-4" />

      <div>
        <h4 className="font-semibold mb-2">Plan</h4>
        <p className="text-sm">
          Continue PT 2x/week. Prescribed exercises: pelvic tilts, bridges. Return in 1 week.
        </p>
      </div>
    </div>
  ),
};

// Inline separators (breadcrumb-style)
export const InlineSeparators: Story = {
  render: () => (
    <div className="flex items-center space-x-2 text-sm">
      <span>Patients</span>
      <Separator orientation="vertical" className="h-4" />
      <span>John Doe</span>
      <Separator orientation="vertical" className="h-4" />
      <span className="text-muted-foreground">Encounter #123</span>
    </div>
  ),
};
