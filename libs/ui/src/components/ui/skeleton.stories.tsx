import type { Meta, StoryObj } from '@storybook/react';
import { Skeleton } from './skeleton.js';

const meta = {
  title: 'UI/Skeleton',
  component: Skeleton,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Skeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default skeleton
export const Default: Story = {
  render: () => <Skeleton className="h-12 w-12" />,
};

// Different shapes
export const Shapes: Story = {
  render: () => (
    <div className="space-y-4">
      <Skeleton className="h-12 w-12 rounded-full" />
      <Skeleton className="h-4 w-[250px]" />
      <Skeleton className="h-4 w-[200px]" />
      <Skeleton className="h-32 w-full" />
    </div>
  ),
};

// Card skeleton
export const CardSkeleton: Story = {
  render: () => (
    <div className="flex items-center space-x-4">
      <Skeleton className="h-12 w-12 rounded-full" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-[250px]" />
        <Skeleton className="h-4 w-[200px]" />
      </div>
    </div>
  ),
};

// Clinical use case - Patient list loading
export const PatientListLoading: Story = {
  render: () => (
    <div className="w-[600px] space-y-4">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center space-x-4 p-4 border rounded">
          <Skeleton className="h-12 w-12 rounded-full" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-[200px]" />
            <Skeleton className="h-4 w-[150px]" />
          </div>
          <Skeleton className="h-8 w-20" />
        </div>
      ))}
    </div>
  ),
};

// Clinical use case - Patient card loading
export const PatientCardLoading: Story = {
  render: () => (
    <div className="w-[500px] border rounded-lg p-6">
      <div className="space-y-4">
        <div className="space-y-2">
          <Skeleton className="h-6 w-[200px]" />
          <Skeleton className="h-4 w-[150px]" />
        </div>

        <Skeleton className="h-px w-full" />

        <div className="space-y-3">
          <div className="flex justify-between">
            <Skeleton className="h-4 w-[120px]" />
            <Skeleton className="h-4 w-[150px]" />
          </div>
          <div className="flex justify-between">
            <Skeleton className="h-4 w-[120px]" />
            <Skeleton className="h-4 w-[100px]" />
          </div>
          <div className="flex justify-between">
            <Skeleton className="h-4 w-[120px]" />
            <Skeleton className="h-4 w-[130px]" />
          </div>
        </div>

        <Skeleton className="h-px w-full" />

        <div className="space-y-2">
          <Skeleton className="h-5 w-[100px]" />
          <Skeleton className="h-4 w-full" />
        </div>
      </div>
    </div>
  ),
};

// Clinical use case - Table loading
export const TableLoading: Story = {
  render: () => (
    <div className="w-[700px] space-y-4">
      <div className="flex items-center gap-4">
        <Skeleton className="h-4 w-[100px]" />
        <Skeleton className="h-4 w-[150px]" />
        <Skeleton className="h-4 w-[120px]" />
        <Skeleton className="h-4 w-[100px]" />
      </div>
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="h-4 w-[100px]" />
          <Skeleton className="h-4 w-[150px]" />
          <Skeleton className="h-4 w-[120px]" />
          <Skeleton className="h-4 w-[100px]" />
        </div>
      ))}
    </div>
  ),
};

// Clinical use case - Dashboard loading
export const DashboardLoading: Story = {
  render: () => (
    <div className="w-[800px] space-y-6">
      <Skeleton className="h-8 w-[250px]" />

      <div className="grid grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="border rounded-lg p-6 space-y-3">
            <Skeleton className="h-5 w-[120px]" />
            <Skeleton className="h-10 w-[80px]" />
            <Skeleton className="h-3 w-full" />
          </div>
        ))}
      </div>

      <div className="border rounded-lg p-6 space-y-4">
        <Skeleton className="h-6 w-[200px]" />
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-[150px]" />
                  <Skeleton className="h-3 w-[100px]" />
                </div>
              </div>
              <Skeleton className="h-8 w-20" />
            </div>
          ))}
        </div>
      </div>
    </div>
  ),
};

// Multiple sizes
export const Sizes: Story = {
  render: () => (
    <div className="space-y-4">
      <Skeleton className="h-3 w-[300px]" />
      <Skeleton className="h-4 w-[300px]" />
      <Skeleton className="h-5 w-[300px]" />
      <Skeleton className="h-6 w-[300px]" />
      <Skeleton className="h-8 w-[300px]" />
      <Skeleton className="h-10 w-[300px]" />
    </div>
  ),
};
