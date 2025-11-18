import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Calendar } from './calendar.js';

const meta = {
  title: 'UI/Calendar',
  component: Calendar,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Calendar>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default single date selection
export const Default: Story = {
  render: () => {
    const [date, setDate] = React.useState<Date | undefined>(new Date());

    return (
      <Calendar
        mode="single"
        selected={date}
        onSelect={setDate}
        className="rounded-lg border"
      />
    );
  },
};

// Range selection
export const RangeCalendar: Story = {
  render: () => {
    const [range, setRange] = React.useState<{ from?: Date; to?: Date } | undefined>();

    return (
      <Calendar
        mode="range"
        selected={range}
        onSelect={setRange}
        numberOfMonths={2}
        className="rounded-lg border"
      />
    );
  },
};

// Month and year dropdowns
export const MonthYearSelector: Story = {
  render: () => {
    const [date, setDate] = React.useState<Date | undefined>();

    return (
      <Calendar
        mode="single"
        selected={date}
        onSelect={setDate}
        captionLayout="dropdown"
        fromYear={1900}
        toYear={new Date().getFullYear()}
        className="rounded-lg border"
      />
    );
  },
};

// Date of birth picker (clinical use case)
export const DateOfBirthPicker: Story = {
  render: () => {
    const [dob, setDob] = React.useState<Date | undefined>();
    const currentYear = new Date().getFullYear();

    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Patient Date of Birth</h3>
          <p className="text-sm text-muted-foreground">
            Future dates and dates before 1900 are disabled.
          </p>
        </div>
        <Calendar
          mode="single"
          selected={dob}
          onSelect={setDob}
          captionLayout="dropdown"
          fromYear={1900}
          toYear={currentYear}
          disabled={(date) => date > new Date() || date < new Date('1900-01-01')}
          defaultMonth={new Date(1980, 0)}
          className="rounded-lg border"
        />
        {dob && (
          <div className="text-sm">
            <span className="font-medium">Selected:</span>{' '}
            {dob.toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
            {' '}
            (Age: {currentYear - dob.getFullYear()} years)
          </div>
        )}
      </div>
    );
  },
};

// Custom cell size
export const CustomCellSize: Story = {
  render: () => {
    const [date, setDate] = React.useState<Date | undefined>();

    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <h3 className="text-sm font-medium">Responsive Calendar</h3>
          <p className="text-sm text-muted-foreground">
            Cell size changes based on screen size
          </p>
        </div>
        <Calendar
          mode="single"
          selected={date}
          onSelect={setDate}
          className="rounded-lg border [--cell-size:2.75rem] md:[--cell-size:3rem]"
        />
      </div>
    );
  },
};

// Week numbers
export const WithWeekNumbers: Story = {
  render: () => {
    const [date, setDate] = React.useState<Date | undefined>();

    return (
      <Calendar
        mode="single"
        selected={date}
        onSelect={setDate}
        showWeekNumber
        className="rounded-lg border"
      />
    );
  },
};

// Clinical use case - Appointment scheduling
export const AppointmentScheduling: Story = {
  render: () => {
    const [appointmentDate, setAppointmentDate] = React.useState<Date | undefined>();

    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Schedule Appointment</h3>
          <p className="text-sm text-muted-foreground">
            Only future dates are available.
          </p>
        </div>
        <Calendar
          mode="single"
          selected={appointmentDate}
          onSelect={setAppointmentDate}
          disabled={(date) => date < new Date()}
          className="rounded-lg border"
        />
        {appointmentDate && (
          <div className="text-sm">
            <span className="font-medium">Appointment scheduled for:</span>{' '}
            {appointmentDate.toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </div>
        )}
      </div>
    );
  },
};

// Clinical use case - Encounter date range for reports
export const EncounterDateRange: Story = {
  render: () => {
    const [range, setRange] = React.useState<{ from?: Date; to?: Date } | undefined>();

    return (
      <div className="space-y-4">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Encounter Report Date Range</h3>
          <p className="text-sm text-muted-foreground">
            Select a date range to filter patient encounters.
          </p>
        </div>
        <Calendar
          mode="range"
          selected={range}
          onSelect={setRange}
          numberOfMonths={2}
          className="rounded-lg border"
        />
        {range?.from && (
          <div className="text-sm space-y-1">
            {range.to ? (
              <>
                <div>
                  <span className="font-medium">From:</span>{' '}
                  {range.from.toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </div>
                <div>
                  <span className="font-medium">To:</span>{' '}
                  {range.to.toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })}
                </div>
              </>
            ) : (
              <div>
                <span className="font-medium">Start date selected:</span>{' '}
                {range.from.toLocaleDateString('en-US', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  },
};
