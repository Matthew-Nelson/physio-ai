"use client"

import ReactPhoneInput from "react-phone-number-input"
import type { E164Number } from "libphonenumber-js"
import "react-phone-number-input/style.css"

import { cn } from "../../lib/utils.js"

export interface PhoneInputProps {
  /** The phone number value in E.164 format (e.g., +12025551234) */
  value?: string
  /** Callback when phone changes - returns E.164 format */
  onChange?: (value: string) => void
  /** Placeholder text */
  placeholder?: string
  /** Whether the input is disabled */
  disabled?: boolean
  /** Custom class name */
  className?: string
  /** ID for the input */
  id?: string
  /** aria-invalid for form validation */
  "aria-invalid"?: boolean | "true" | "false"
}

/**
 * PhoneInput Component
 *
 * A phone number input using react-phone-number-input library.
 * Shows country selector, auto-formats based on country, validates length.
 * Returns phone number in E.164 format.
 *
 * Default country: US
 */
export function PhoneInput({
  className,
  value,
  onChange,
  placeholder = "Phone number",
  disabled,
  id,
  "aria-invalid": ariaInvalid,
}: PhoneInputProps) {
  const handleChange = (newValue: E164Number | undefined) => {
    onChange?.(newValue || "")
  }

  return (
    <ReactPhoneInput
      id={id}
      defaultCountry="US"
      value={value as E164Number | undefined}
      onChange={handleChange}
      placeholder={placeholder}
      disabled={disabled}
      aria-invalid={ariaInvalid}
      className={cn("phone-input", className)}
    />
  )
}
