import type { Meta, StoryObj } from '@storybook/react';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from './select.js';
import { Label } from './label.js';

const meta = {
  title: 'UI/Select',
  component: Select,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default select
export const Default: Story = {
  render: () => (
    <Select>
      <SelectTrigger className="w-[180px]">
        <SelectValue placeholder="Select a fruit" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="apple">Apple</SelectItem>
        <SelectItem value="banana">Banana</SelectItem>
        <SelectItem value="blueberry">Blueberry</SelectItem>
        <SelectItem value="grapes">Grapes</SelectItem>
        <SelectItem value="pineapple">Pineapple</SelectItem>
      </SelectContent>
    </Select>
  ),
};

// With label
export const WithLabel: Story = {
  render: () => (
    <div className="w-[350px] space-y-2">
      <Label>Select an option</Label>
      <Select>
        <SelectTrigger>
          <SelectValue placeholder="Choose..." />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="option1">Option 1</SelectItem>
          <SelectItem value="option2">Option 2</SelectItem>
          <SelectItem value="option3">Option 3</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
};

// With groups
export const WithGroups: Story = {
  render: () => (
    <Select>
      <SelectTrigger className="w-[280px]">
        <SelectValue placeholder="Select a timezone" />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>North America</SelectLabel>
          <SelectItem value="est">Eastern Standard Time (EST)</SelectItem>
          <SelectItem value="cst">Central Standard Time (CST)</SelectItem>
          <SelectItem value="mst">Mountain Standard Time (MST)</SelectItem>
          <SelectItem value="pst">Pacific Standard Time (PST)</SelectItem>
        </SelectGroup>
        <SelectGroup>
          <SelectLabel>Europe</SelectLabel>
          <SelectItem value="gmt">Greenwich Mean Time (GMT)</SelectItem>
          <SelectItem value="cet">Central European Time (CET)</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  ),
};

// Disabled state
export const Disabled: Story = {
  render: () => (
    <Select disabled>
      <SelectTrigger className="w-[180px]">
        <SelectValue placeholder="Disabled select" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="option1">Option 1</SelectItem>
        <SelectItem value="option2">Option 2</SelectItem>
      </SelectContent>
    </Select>
  ),
};

// Clinical use case - ICD-10 codes
export const ICD10Diagnosis: Story = {
  render: () => (
    <div className="w-[500px] space-y-2">
      <Label htmlFor="diagnosis">Primary Diagnosis (ICD-10)</Label>
      <Select>
        <SelectTrigger id="diagnosis">
          <SelectValue placeholder="Select diagnosis code" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Musculoskeletal - Low Back</SelectLabel>
            <SelectItem value="m545">M54.5 - Low back pain</SelectItem>
            <SelectItem value="m5416">M54.16 - Radiculopathy, lumbar region</SelectItem>
            <SelectItem value="m5117">M51.17 - Intervertebral disc disorder with radiculopathy</SelectItem>
          </SelectGroup>
          <SelectGroup>
            <SelectLabel>Musculoskeletal - Shoulder</SelectLabel>
            <SelectItem value="m7510">M75.10 - Rotator cuff syndrome</SelectItem>
            <SelectItem value="m7540">M75.40 - Impingement syndrome of shoulder</SelectItem>
            <SelectItem value="m2551">M25.51 - Pain in shoulder</SelectItem>
          </SelectGroup>
          <SelectGroup>
            <SelectLabel>Musculoskeletal - Knee</SelectLabel>
            <SelectItem value="m171">M17.1 - Unilateral primary osteoarthritis of knee</SelectItem>
            <SelectItem value="m2356">M23.56 - Chronic instability of knee</SelectItem>
            <SelectItem value="m2256">M22.56 - Chondromalacia patellae</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  ),
};

// Clinical use case - Treatment frequency
export const TreatmentFrequency: Story = {
  render: () => (
    <div className="w-[400px] space-y-4">
      <div className="space-y-2">
        <Label htmlFor="frequency">Treatment Frequency</Label>
        <Select defaultValue="2x">
          <SelectTrigger id="frequency">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1x">1x per week</SelectItem>
            <SelectItem value="2x">2x per week</SelectItem>
            <SelectItem value="3x">3x per week</SelectItem>
            <SelectItem value="daily">Daily</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="duration">Duration</Label>
        <Select defaultValue="4weeks">
          <SelectTrigger id="duration">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="2weeks">2 weeks</SelectItem>
            <SelectItem value="4weeks">4 weeks</SelectItem>
            <SelectItem value="6weeks">6 weeks</SelectItem>
            <SelectItem value="8weeks">8 weeks</SelectItem>
            <SelectItem value="12weeks">12 weeks</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  ),
};

// Clinical use case - Body region
export const BodyRegion: Story = {
  render: () => (
    <div className="w-[400px] space-y-2">
      <Label htmlFor="body-region">Affected Body Region</Label>
      <Select>
        <SelectTrigger id="body-region">
          <SelectValue placeholder="Select body region" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Upper Extremity</SelectLabel>
            <SelectItem value="shoulder">Shoulder</SelectItem>
            <SelectItem value="elbow">Elbow</SelectItem>
            <SelectItem value="wrist">Wrist/Hand</SelectItem>
          </SelectGroup>
          <SelectGroup>
            <SelectLabel>Lower Extremity</SelectLabel>
            <SelectItem value="hip">Hip</SelectItem>
            <SelectItem value="knee">Knee</SelectItem>
            <SelectItem value="ankle">Ankle/Foot</SelectItem>
          </SelectGroup>
          <SelectGroup>
            <SelectLabel>Spine</SelectLabel>
            <SelectItem value="cervical">Cervical Spine</SelectItem>
            <SelectItem value="thoracic">Thoracic Spine</SelectItem>
            <SelectItem value="lumbar">Lumbar Spine</SelectItem>
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  ),
};
