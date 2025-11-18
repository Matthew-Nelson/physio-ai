import type { Meta, StoryObj } from '@storybook/react';
import { Popover, PopoverContent, PopoverTrigger } from './popover.js';
import { Button } from './button.js';
import { Label } from './label.js';
import { Input } from './input.js';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './select.js';
import { Calendar, Filter, Info, Settings, User } from 'lucide-react';

const meta = {
  title: 'UI/Popover',
  component: Popover,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default popover
export const Default: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">Open Popover</Button>
      </PopoverTrigger>
      <PopoverContent>
        <div className="space-y-2">
          <h4 className="font-medium leading-none">Popover Title</h4>
          <p className="text-sm text-muted-foreground">
            This is a popover with some example content.
          </p>
        </div>
      </PopoverContent>
    </Popover>
  ),
};

// Different positions
export const Positions: Story = {
  render: () => (
    <div className="flex gap-4">
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline">Top</Button>
        </PopoverTrigger>
        <PopoverContent side="top">
          <p className="text-sm">Top position</p>
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline">Right</Button>
        </PopoverTrigger>
        <PopoverContent side="right">
          <p className="text-sm">Right position</p>
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline">Bottom</Button>
        </PopoverTrigger>
        <PopoverContent side="bottom">
          <p className="text-sm">Bottom position</p>
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline">Left</Button>
        </PopoverTrigger>
        <PopoverContent side="left">
          <p className="text-sm">Left position</p>
        </PopoverContent>
      </Popover>
    </div>
  ),
};

// Different alignments
export const Alignments: Story = {
  render: () => (
    <div className="flex gap-4">
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline">Start</Button>
        </PopoverTrigger>
        <PopoverContent align="start">
          <p className="text-sm">Aligned to start</p>
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline">Center</Button>
        </PopoverTrigger>
        <PopoverContent align="center">
          <p className="text-sm">Aligned to center</p>
        </PopoverContent>
      </Popover>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline">End</Button>
        </PopoverTrigger>
        <PopoverContent align="end">
          <p className="text-sm">Aligned to end</p>
        </PopoverContent>
      </Popover>
    </div>
  ),
};

// With form controls
export const WithForm: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">
          <Settings className="mr-2 h-4 w-4" />
          Settings
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <div className="space-y-4">
          <div className="space-y-2">
            <h4 className="font-medium leading-none">Display Settings</h4>
            <p className="text-sm text-muted-foreground">
              Customize your preferences
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="theme">Theme</Label>
            <Select>
              <SelectTrigger id="theme">
                <SelectValue placeholder="Select theme" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="system">System</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="language">Language</Label>
            <Select>
              <SelectTrigger id="language">
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="es">Spanish</SelectItem>
                <SelectItem value="fr">French</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button className="w-full">Save Changes</Button>
        </div>
      </PopoverContent>
    </Popover>
  ),
};

// Clinical use case - Patient filters
export const PatientFilters: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">
          <Filter className="mr-2 h-4 w-4" />
          Filter Patients
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <div className="space-y-4">
          <div className="space-y-2">
            <h4 className="font-medium">Filter Options</h4>
            <p className="text-sm text-muted-foreground">
              Narrow down your patient list
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select>
              <SelectTrigger id="status">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="discharged">Discharged</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="diagnosis">Primary Diagnosis</Label>
            <Select>
              <SelectTrigger id="diagnosis">
                <SelectValue placeholder="Select diagnosis" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="m545">M54.5 - Low back pain</SelectItem>
                <SelectItem value="m7510">M75.10 - Rotator cuff syndrome</SelectItem>
                <SelectItem value="m171">M17.1 - Osteoarthritis of knee</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="lastVisit">Last Visit After</Label>
            <Input id="lastVisit" type="date" />
          </div>
          <div className="flex gap-2">
            <Button className="flex-1">Apply</Button>
            <Button variant="outline" className="flex-1">
              Reset
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  ),
};

// Clinical use case - Appointment date picker
export const AppointmentDatePicker: Story = {
  render: () => (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline">
          <Calendar className="mr-2 h-4 w-4" />
          Schedule Appointment
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <div className="space-y-4">
          <div className="space-y-2">
            <h4 className="font-medium">Schedule New Appointment</h4>
            <p className="text-sm text-muted-foreground">
              Select date and time for patient visit
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="appt-date">Date</Label>
            <Input id="appt-date" type="date" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="appt-time">Time</Label>
            <Input id="appt-time" type="time" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="appt-type">Appointment Type</Label>
            <Select>
              <SelectTrigger id="appt-type">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="initial">Initial Evaluation</SelectItem>
                <SelectItem value="followup">Follow-up Visit</SelectItem>
                <SelectItem value="discharge">Discharge Evaluation</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button className="w-full">Confirm Appointment</Button>
        </div>
      </PopoverContent>
    </Popover>
  ),
};

// Clinical use case - Patient info tooltip
export const PatientInfoTooltip: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <User className="h-5 w-5" />
      <span className="font-medium">John Doe (MRN: 123456)</span>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" size="icon">
            <Info className="h-4 w-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent side="top" className="w-80">
          <div className="space-y-3">
            <h4 className="font-medium">Patient Information</h4>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="text-muted-foreground">DOB:</div>
              <div>01/15/1980</div>
              <div className="text-muted-foreground">Age:</div>
              <div>44 years</div>
              <div className="text-muted-foreground">Primary Dx:</div>
              <div>M54.5 - Low back pain</div>
              <div className="text-muted-foreground">Last Visit:</div>
              <div>2025-11-10</div>
              <div className="text-muted-foreground">Next Appt:</div>
              <div>2025-11-17 @ 10:00 AM</div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  ),
};

// Clinical use case - ROM measurement info
export const ROMMeasurementInfo: Story = {
  render: () => (
    <div className="space-y-2 border p-4 rounded-lg">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Shoulder Flexion</span>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon">
              <Info className="h-4 w-4" />
            </Button>
          </PopoverTrigger>
          <PopoverContent side="left" className="w-80">
            <div className="space-y-3">
              <h4 className="font-medium">Shoulder Flexion Range of Motion</h4>
              <div className="space-y-2 text-sm">
                <div>
                  <span className="font-medium">Normal Range:</span> 0° - 180°
                </div>
                <div>
                  <span className="font-medium">Current:</span> 145°
                </div>
                <div>
                  <span className="font-medium">Progress:</span> +25° from initial evaluation
                </div>
                <div className="text-muted-foreground">
                  Patient showing good improvement. Continue current exercise prescription.
                </div>
              </div>
            </div>
          </PopoverContent>
        </Popover>
      </div>
      <div className="text-2xl font-bold">145°</div>
      <div className="text-sm text-muted-foreground">80.6% of normal</div>
    </div>
  ),
};
