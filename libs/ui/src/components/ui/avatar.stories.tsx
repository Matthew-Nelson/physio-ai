import type { Meta, StoryObj } from '@storybook/react';
import { Avatar, AvatarFallback, AvatarImage } from './avatar.js';

const meta = {
  title: 'UI/Avatar',
  component: Avatar,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default avatar with fallback
export const Default: Story = {
  render: () => (
    <Avatar>
      <AvatarFallback>JD</AvatarFallback>
    </Avatar>
  ),
};

// With image
export const WithImage: Story = {
  render: () => (
    <Avatar>
      <AvatarImage src="https://github.com/shadcn.png" alt="User avatar" />
      <AvatarFallback>CN</AvatarFallback>
    </Avatar>
  ),
};

// Different sizes
export const Sizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Avatar className="h-8 w-8">
        <AvatarFallback className="text-xs">SM</AvatarFallback>
      </Avatar>
      <Avatar className="h-10 w-10">
        <AvatarFallback>MD</AvatarFallback>
      </Avatar>
      <Avatar className="h-16 w-16">
        <AvatarFallback className="text-lg">LG</AvatarFallback>
      </Avatar>
      <Avatar className="h-24 w-24">
        <AvatarFallback className="text-2xl">XL</AvatarFallback>
      </Avatar>
    </div>
  ),
};

// Clinical use case - Patient avatars
export const PatientAvatars: Story = {
  render: () => (
    <div className="space-y-4 w-[400px]">
      <div className="flex items-center gap-3 p-3 border rounded">
        <Avatar>
          <AvatarFallback>JD</AvatarFallback>
        </Avatar>
        <div>
          <div className="font-semibold">John Doe</div>
          <div className="text-sm text-muted-foreground">MRN: 12345</div>
        </div>
      </div>

      <div className="flex items-center gap-3 p-3 border rounded">
        <Avatar>
          <AvatarFallback>JS</AvatarFallback>
        </Avatar>
        <div>
          <div className="font-semibold">Jane Smith</div>
          <div className="text-sm text-muted-foreground">MRN: 67890</div>
        </div>
      </div>

      <div className="flex items-center gap-3 p-3 border rounded">
        <Avatar>
          <AvatarFallback>RJ</AvatarFallback>
        </Avatar>
        <div>
          <div className="font-semibold">Robert Johnson</div>
          <div className="text-sm text-muted-foreground">MRN: 11223</div>
        </div>
      </div>
    </div>
  ),
};

// Clinical use case - Clinician list
export const ClinicianList: Story = {
  render: () => (
    <div className="space-y-4 w-[400px]">
      <div className="flex items-center gap-3 p-3 border rounded">
        <Avatar className="bg-blue-100">
          <AvatarFallback className="bg-blue-600 text-white">DS</AvatarFallback>
        </Avatar>
        <div>
          <div className="font-semibold">Dr. Sarah Smith, PT, DPT</div>
          <div className="text-sm text-muted-foreground">Physical Therapist</div>
        </div>
      </div>

      <div className="flex items-center gap-3 p-3 border rounded">
        <Avatar className="bg-green-100">
          <AvatarFallback className="bg-green-600 text-white">MJ</AvatarFallback>
        </Avatar>
        <div>
          <div className="font-semibold">Dr. Michael Johnson, PT, OCS</div>
          <div className="text-sm text-muted-foreground">Orthopedic Specialist</div>
        </div>
      </div>

      <div className="flex items-center gap-3 p-3 border rounded">
        <Avatar className="bg-purple-100">
          <AvatarFallback className="bg-purple-600 text-white">EW</AvatarFallback>
        </Avatar>
        <div>
          <div className="font-semibold">Emily Williams, PTA</div>
          <div className="text-sm text-muted-foreground">Physical Therapist Assistant</div>
        </div>
      </div>
    </div>
  ),
};

// Clinical use case - Care team
export const CareTeam: Story = {
  render: () => (
    <div className="w-[500px] border rounded-lg p-6">
      <h3 className="font-semibold text-lg mb-4">Care Team for John Doe</h3>
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12 bg-blue-100">
              <AvatarFallback className="bg-blue-600 text-white">DS</AvatarFallback>
            </Avatar>
            <div>
              <div className="font-medium">Dr. Sarah Smith, PT, DPT</div>
              <div className="text-sm text-muted-foreground">Primary Physical Therapist</div>
            </div>
          </div>
          <div className="text-sm text-blue-600">Contact</div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12 bg-green-100">
              <AvatarFallback className="bg-green-600 text-white">JB</AvatarFallback>
            </Avatar>
            <div>
              <div className="font-medium">Dr. James Brown, MD</div>
              <div className="text-sm text-muted-foreground">Referring Physician</div>
            </div>
          </div>
          <div className="text-sm text-blue-600">Contact</div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12 bg-purple-100">
              <AvatarFallback className="bg-purple-600 text-white">LM</AvatarFallback>
            </Avatar>
            <div>
              <div className="font-medium">Lisa Martinez, RN</div>
              <div className="text-sm text-muted-foreground">Care Coordinator</div>
            </div>
          </div>
          <div className="text-sm text-blue-600">Contact</div>
        </div>
      </div>
    </div>
  ),
};

// With custom colors
export const CustomColors: Story = {
  render: () => (
    <div className="flex gap-4">
      <Avatar className="bg-red-100">
        <AvatarFallback className="bg-red-600 text-white">A</AvatarFallback>
      </Avatar>
      <Avatar className="bg-blue-100">
        <AvatarFallback className="bg-blue-600 text-white">B</AvatarFallback>
      </Avatar>
      <Avatar className="bg-green-100">
        <AvatarFallback className="bg-green-600 text-white">C</AvatarFallback>
      </Avatar>
      <Avatar className="bg-yellow-100">
        <AvatarFallback className="bg-yellow-600 text-white">D</AvatarFallback>
      </Avatar>
      <Avatar className="bg-purple-100">
        <AvatarFallback className="bg-purple-600 text-white">E</AvatarFallback>
      </Avatar>
    </div>
  ),
};
