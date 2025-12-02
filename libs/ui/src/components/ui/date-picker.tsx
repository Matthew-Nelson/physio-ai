"use client"

import * as React from "react"
import { format } from "date-fns"
import { Calendar as CalendarIcon } from "lucide-react"

import { cn } from "../../lib/utils.js"
import { Button } from "./button.js"
import { Calendar } from "./calendar.js"
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js"

export interface DatePickerProps {
  /** The selected date value */
  value?: Date
  /** Callback when date changes */
  onChange?: (date: Date | undefined) => void
  /** Placeholder text when no date selected */
  placeholder?: string
  /** Whether the picker is disabled */
  disabled?: boolean
  /** Custom class name for the trigger button */
  className?: string
  /** Date format string (date-fns format) */
  dateFormat?: string
  /** Disable dates before this date */
  fromDate?: Date
  /** Disable dates after this date */
  toDate?: Date
  /** For date of birth: enables year dropdown from 1900 to current year */
  isDateOfBirth?: boolean
  /** Whether to disable future dates (useful for DOB, encounter dates) */
  disableFuture?: boolean
  /** Whether to disable past dates (useful for appointments, target dates) */
  disablePast?: boolean
  /** ID for accessibility */
  id?: string
  /** aria-invalid for form validation */
  "aria-invalid"?: boolean | "true" | "false"
}

/**
 * DatePicker Component
 *
 * A reusable date picker built on Calendar + Popover.
 * Supports various use cases:
 * - Date of birth (with year dropdown)
 * - Appointment scheduling (future dates only)
 * - Encounter documentation (past/today dates only)
 * - General date selection
 */
export function DatePicker({
  value,
  onChange,
  placeholder = "Pick a date",
  disabled = false,
  className,
  dateFormat = "PPP",
  fromDate,
  toDate,
  isDateOfBirth = false,
  disableFuture = false,
  disablePast = false,
  id,
  "aria-invalid": ariaInvalid,
}: DatePickerProps) {
  const currentYear = new Date().getFullYear()

  // Determine disabled date function
  const disabledDates = React.useCallback(
    (date: Date) => {
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      if (disableFuture && date > today) return true
      if (disablePast && date < today) return true
      if (fromDate && date < fromDate) return true
      if (toDate && date > toDate) return true
      if (isDateOfBirth && date > new Date()) return true

      return false
    },
    [disableFuture, disablePast, fromDate, toDate, isDateOfBirth]
  )

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          id={id}
          variant="outline"
          disabled={disabled}
          aria-invalid={ariaInvalid}
          className={cn(
            "w-full justify-start text-left font-normal",
            !value && "text-muted-foreground",
            className
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {value ? format(value, dateFormat) : <span>{placeholder}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value}
          onSelect={onChange}
          disabled={disabledDates}
          captionLayout={isDateOfBirth ? "dropdown" : "label"}
          fromYear={isDateOfBirth ? 1900 : undefined}
          toYear={isDateOfBirth ? currentYear : undefined}
          defaultMonth={isDateOfBirth && !value ? new Date(1980, 0) : value}
        />
      </PopoverContent>
    </Popover>
  )
}

DatePicker.displayName = "DatePicker"
