import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { format } from 'date-fns';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar } from './calendar.js';
import { Popover, PopoverContent, PopoverTrigger } from './popover.js';
import { Button } from './button.js';
import { cn } from '../../lib/utils.js';
import { Label } from './label.js';
import { Input } from './input.js';

const meta = {
  title: 'UI/DatePicker',
  component: Popover,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Popover>;

export default meta;
type Story = StoryObj<typeof meta>;

// Basic date picker composition
export const Default: Story = {
  render: () => {
    const [date, setDate] = React.useState<Date>();

    return (
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            data-empty={!date}
            className={cn(
              'w-[280px] justify-start text-left font-normal',
              !date && 'text-muted-foreground'
            )}
          >
            <CalendarIcon />
            {date ? format(date, 'PPP') : <span>Pick a date</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0">
          <Calendar mode="single" selected={date} onSelect={setDate} />
        </PopoverContent>
      </Popover>
    );
  },
};

// Date of birth picker
export const DateOfBirthPicker: Story = {
  render: () => {
    const [dob, setDob] = React.useState<Date>();
    const currentYear = new Date().getFullYear();

    return (
      <div className="w-[400px] space-y-4">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Patient Date of Birth</h3>
          <p className="text-sm text-muted-foreground">
            Select patient's date of birth with year dropdown.
          </p>
        </div>
        <div className="space-y-2">
          <Label>Date of Birth</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                data-empty={!dob}
                className={cn(
                  'w-full justify-start text-left font-normal',
                  !dob && 'text-muted-foreground'
                )}
              >
                <CalendarIcon />
                {dob ? format(dob, 'PPP') : <span>Select date of birth</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={dob}
                onSelect={setDob}
                captionLayout="dropdown"
                fromYear={1900}
                toYear={currentYear}
                disabled={(date) => date > new Date() || date < new Date('1900-01-01')}
                defaultMonth={new Date(1980, 0)}
              />
            </PopoverContent>
          </Popover>
          {dob && (
            <p className="text-sm text-muted-foreground">
              Age: {currentYear - dob.getFullYear()} years
            </p>
          )}
        </div>
      </div>
    );
  },
};

// Date picker with input
export const PickerWithInput: Story = {
  render: () => {
    const [date, setDate] = React.useState<Date>();
    const [inputValue, setInputValue] = React.useState('');

    const handleSelect = (selectedDate: Date | undefined) => {
      setDate(selectedDate);
      if (selectedDate) {
        setInputValue(format(selectedDate, 'MM/dd/yyyy'));
      } else {
        setInputValue('');
      }
    };

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setInputValue(e.target.value);
      // Try to parse the date
      const parsed = new Date(e.target.value);
      if (!isNaN(parsed.getTime())) {
        setDate(parsed);
      }
    };

    return (
      <div className="w-[280px] space-y-2">
        <Label>Date</Label>
        <div className="flex gap-2">
          <Input
            type="text"
            placeholder="MM/DD/YYYY"
            value={inputValue}
            onChange={handleInputChange}
            className="flex-1"
          />
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="icon">
                <CalendarIcon className="h-4 w-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar mode="single" selected={date} onSelect={handleSelect} />
            </PopoverContent>
          </Popover>
        </div>
      </div>
    );
  },
};

// Appointment scheduling
export const AppointmentScheduling: Story = {
  render: () => {
    const [appointmentDate, setAppointmentDate] = React.useState<Date>();

    return (
      <div className="w-[500px] border rounded-lg p-6 space-y-4">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Schedule Appointment</h3>
          <p className="text-sm text-muted-foreground">Patient: John Doe (MRN: 123456)</p>
        </div>

        <div className="space-y-2">
          <Label>Appointment Date</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                data-empty={!appointmentDate}
                className={cn(
                  'w-full justify-start text-left font-normal',
                  !appointmentDate && 'text-muted-foreground'
                )}
              >
                <CalendarIcon />
                {appointmentDate ? (
                  format(appointmentDate, 'PPP')
                ) : (
                  <span>Select appointment date</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={appointmentDate}
                onSelect={setAppointmentDate}
                disabled={(date) => date < new Date()}
              />
            </PopoverContent>
          </Popover>
        </div>

        {appointmentDate && (
          <div className="p-3 bg-accent rounded-md text-sm">
            <div className="font-medium">Appointment Details</div>
            <div className="text-muted-foreground">
              {appointmentDate.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}
            </div>
          </div>
        )}
      </div>
    );
  },
};

// Encounter documentation
export const EncounterDocumentation: Story = {
  render: () => {
    const [encounterDate, setEncounterDate] = React.useState<Date>(new Date());

    return (
      <div className="w-[500px] border rounded-lg p-6 space-y-4">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Document Encounter</h3>
          <p className="text-sm text-muted-foreground">
            Patient: Jane Smith | Diagnosis: M54.5 - Low back pain
          </p>
        </div>

        <div className="space-y-2">
          <Label>Encounter Date</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="w-full justify-start text-left font-normal"
              >
                <CalendarIcon />
                {format(encounterDate, 'PPPP')}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={encounterDate}
                onSelect={(date) => date && setEncounterDate(date)}
                disabled={(date) => date > new Date()}
              />
            </PopoverContent>
          </Popover>
          <p className="text-sm text-muted-foreground">
            Past and today's dates only.
          </p>
        </div>

        <div className="space-y-2">
          <Label>Treatment Notes</Label>
          <textarea
            className="w-full min-h-[100px] p-2 border rounded-md"
            placeholder="Document treatment provided during this encounter..."
          />
        </div>
      </div>
    );
  },
};

// Medication start/end dates
export const MedicationTracking: Story = {
  render: () => {
    const [startDate, setStartDate] = React.useState<Date>();
    const [endDate, setEndDate] = React.useState<Date>();

    return (
      <div className="w-[500px] border rounded-lg p-6 space-y-4">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Add Medication</h3>
          <p className="text-sm text-muted-foreground">Patient: Robert Johnson</p>
        </div>

        <div className="space-y-2">
          <Label>Medication Name</Label>
          <Input type="text" placeholder="e.g., Ibuprofen 400mg" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Start Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  data-empty={!startDate}
                  className={cn(
                    'w-full justify-start text-left font-normal',
                    !startDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon />
                  {startDate ? format(startDate, 'MM/dd/yyyy') : <span>Start date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar mode="single" selected={startDate} onSelect={setStartDate} />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <Label>End Date (Optional)</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  data-empty={!endDate}
                  className={cn(
                    'w-full justify-start text-left font-normal',
                    !endDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon />
                  {endDate ? format(endDate, 'MM/dd/yyyy') : <span>End date</span>}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0">
                <Calendar
                  mode="single"
                  selected={endDate}
                  onSelect={setEndDate}
                  disabled={(date) => (startDate ? date < startDate : false)}
                />
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {startDate && endDate && (
          <p className="text-sm text-muted-foreground">
            Duration:{' '}
            {Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))} days
          </p>
        )}
      </div>
    );
  },
};

// Goal target date
export const GoalTargetDate: Story = {
  render: () => {
    const [targetDate, setTargetDate] = React.useState<Date>();

    return (
      <div className="w-[500px] border rounded-lg p-6 space-y-4">
        <h3 className="text-lg font-semibold">Set Treatment Goal</h3>

        <div className="space-y-2">
          <Label>Goal Description</Label>
          <textarea
            className="w-full min-h-[80px] p-2 border rounded-md"
            placeholder="e.g., Increase shoulder flexion ROM to 150°"
          />
        </div>

        <div className="space-y-2">
          <Label>Target Date</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                data-empty={!targetDate}
                className={cn(
                  'w-full justify-start text-left font-normal',
                  !targetDate && 'text-muted-foreground'
                )}
              >
                <CalendarIcon />
                {targetDate ? format(targetDate, 'PPP') : <span>Select target date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={targetDate}
                onSelect={setTargetDate}
                disabled={(date) => date < new Date()}
              />
            </PopoverContent>
          </Popover>
          <p className="text-sm text-muted-foreground">
            When do you expect to achieve this goal?
          </p>
        </div>

        {targetDate && (
          <div className="p-3 bg-accent rounded-md text-sm">
            <div className="font-medium">Target:</div>
            <div className="text-muted-foreground">
              {targetDate.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })}{' '}
              ({Math.ceil((targetDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))}{' '}
              days from now)
            </div>
          </div>
        )}
      </div>
    );
  },
};
