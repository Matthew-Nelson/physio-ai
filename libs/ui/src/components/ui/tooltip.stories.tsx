import type { Meta, StoryObj } from '@storybook/react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from './tooltip.js';
import { Button } from './button.js';
import { Info, HelpCircle, AlertCircle } from 'lucide-react';

const meta = {
  title: 'UI/Tooltip',
  component: Tooltip,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <TooltipProvider>
        <Story />
      </TooltipProvider>
    ),
  ],
} satisfies Meta<typeof Tooltip>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default tooltip
export const Default: Story = {
  render: () => (
    <Tooltip>
      <TooltipTrigger>Hover me</TooltipTrigger>
      <TooltipContent>
        <p>This is a tooltip</p>
      </TooltipContent>
    </Tooltip>
  ),
};

// With button
export const WithButton: Story = {
  render: () => (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline">Hover over me</Button>
      </TooltipTrigger>
      <TooltipContent>
        <p>Tooltip content appears on hover</p>
      </TooltipContent>
    </Tooltip>
  ),
};

// With icon
export const WithIcon: Story = {
  render: () => (
    <div className="flex gap-4">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon">
            <Info className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Information tooltip</p>
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon">
            <HelpCircle className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Help tooltip</p>
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon">
            <AlertCircle className="h-4 w-4" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Alert tooltip</p>
        </TooltipContent>
      </Tooltip>
    </div>
  ),
};

// Different positions
export const Positions: Story = {
  render: () => (
    <div className="flex gap-8 items-center justify-center p-20">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button>Top</Button>
        </TooltipTrigger>
        <TooltipContent side="top">
          <p>Top tooltip</p>
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button>Right</Button>
        </TooltipTrigger>
        <TooltipContent side="right">
          <p>Right tooltip</p>
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button>Bottom</Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          <p>Bottom tooltip</p>
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button>Left</Button>
        </TooltipTrigger>
        <TooltipContent side="left">
          <p>Left tooltip</p>
        </TooltipContent>
      </Tooltip>
    </div>
  ),
};

// Clinical use case - Medical abbreviations
export const MedicalAbbreviations: Story = {
  render: () => (
    <div className="w-[600px] space-y-4 p-4 border rounded-lg">
      <h3 className="font-semibold text-lg mb-4">Clinical Documentation</h3>

      <p className="text-sm">
        Patient presents with{' '}
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="underline decoration-dotted cursor-help">LBP</span>
          </TooltipTrigger>
          <TooltipContent>
            <p>Low Back Pain</p>
          </TooltipContent>
        </Tooltip>
        {' '}radiating to the{' '}
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="underline decoration-dotted cursor-help">R LE</span>
          </TooltipTrigger>
          <TooltipContent>
            <p>Right Lower Extremity</p>
          </TooltipContent>
        </Tooltip>
        . {' '}
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="underline decoration-dotted cursor-help">ROM</span>
          </TooltipTrigger>
          <TooltipContent>
            <p>Range of Motion</p>
          </TooltipContent>
        </Tooltip>
        {' '}is limited to 45° flexion. Prescribed{' '}
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="underline decoration-dotted cursor-help">HEP</span>
          </TooltipTrigger>
          <TooltipContent>
            <p>Home Exercise Program</p>
          </TooltipContent>
        </Tooltip>
        {' '}and scheduled for{' '}
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="underline decoration-dotted cursor-help">PT</span>
          </TooltipTrigger>
          <TooltipContent>
            <p>Physical Therapy</p>
          </TooltipContent>
        </Tooltip>
        {' '}2x/week.
      </p>
    </div>
  ),
};

// Clinical use case - Data field explanations
export const DataFieldExplanations: Story = {
  render: () => (
    <div className="w-[500px] space-y-4 p-4 border rounded-lg">
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">VAS Pain Score</label>
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="h-4 w-4 text-muted-foreground cursor-help" />
            </TooltipTrigger>
            <TooltipContent className="max-w-[300px]">
              <p>Visual Analog Scale: 0 = no pain, 10 = worst pain imaginable</p>
            </TooltipContent>
          </Tooltip>
        </div>
        <div className="text-2xl font-bold">6/10</div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">Lumbar Flexion</label>
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="h-4 w-4 text-muted-foreground cursor-help" />
            </TooltipTrigger>
            <TooltipContent className="max-w-[300px]">
              <p>Normal range: 40-60 degrees. Measured from standing position.</p>
            </TooltipContent>
          </Tooltip>
        </div>
        <div className="text-2xl font-bold">45°</div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">ODI Score</label>
          <Tooltip>
            <TooltipTrigger asChild>
              <Info className="h-4 w-4 text-muted-foreground cursor-help" />
            </TooltipTrigger>
            <TooltipContent className="max-w-[300px]">
              <p>Oswestry Disability Index: 0-20% minimal, 20-40% moderate, 40-60% severe, 60-80% crippled, 80-100% bedbound</p>
            </TooltipContent>
          </Tooltip>
        </div>
        <div className="text-2xl font-bold">32%</div>
      </div>
    </div>
  ),
};

// Clinical use case - Action buttons with tooltips
export const ActionButtons: Story = {
  render: () => (
    <div className="flex gap-2">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
            </svg>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Edit patient record</p>
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Delete patient record</p>
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Download clinical summary</p>
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="icon">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" x2="12" y1="3" y2="15" />
            </svg>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Upload documents</p>
        </TooltipContent>
      </Tooltip>
    </div>
  ),
};
