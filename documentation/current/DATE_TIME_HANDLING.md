# Date and Time Handling Strategy

**Status**: ✅ Implemented (2025-11-23)
**Author**: Architecture Team
**Last Updated**: 2025-11-23

## Overview

This document describes the comprehensive date and time handling strategy for the Physio AI platform. Proper timezone handling is critical for a healthcare application with multi-location clinics and appointments.

---

## Core Principles

### 1. **Two Types of Date/Time Data**

| Type | PostgreSQL | Use Cases | Timezone Aware? |
|------|-----------|-----------|-----------------|
| **Calendar Date** | `DATE` | DOB, medication dates, case start/end | ❌ No |
| **Moment in Time** | `TIMESTAMPTZ` | Appointments, audit logs, created_at | ✅ Yes |

### 2. **Storage and Display Rules**

- **Storage**: Always store in UTC (TIMESTAMPTZ) or as calendar date (DATE)
- **Display**: Show in user's or location's timezone
- **Input**: Convert from user's timezone to UTC before storage

---

## Implementation

### Centralized Utilities (`@physio-ai/utils`)

**File**: `libs/utils/src/datetime/timezone-utils.ts`

**Key Functions**:
```typescript
// Calendar dates (no timezone conversion)
formatCalendarDate(date: Date | string): string | undefined
parseCalendarDate(dateString: string): Date
calculateAge(dateOfBirth: string): number
addDays(date: string, days: number): string

// Timestamps (timezone-aware)
formatTimestamp(date: Date | string): string | undefined
nowUTC(): string

// Appointment formatting
formatAppointmentForDisplay(date: Date | string): string

// Utilities
isValidTimezone(timezone: string): boolean
isPast(date: string | Date): boolean
isFuture(date: string | Date): boolean
formatDuration(ms: number): string
```

### BaseRepository Integration

All repositories inherit date formatting methods:

```typescript
// apps/backend/src/domains/shared/base-repository.ts
protected formatDate(date: Date | string | null): string | undefined
protected formatTimestamp(date: Date | string | null): string | undefined
```

**Usage in Repository**:
```typescript
protected mapToEntity(row: DbMedication): Medication {
  return {
    effectiveStartDate: this.formatDate(row.effective_start_date),
    effectiveEndDate: this.formatDate(row.effective_end_date),
    recordedDate: this.formatTimestamp(row.recorded_date),
    createdAt: this.formatTimestamp(row.created_at),
    updatedAt: this.formatTimestamp(row.updated_at),
  };
}
```

---

## Date/Time Field Audit

### ✅ Calendar Dates (DATE columns - No timezone issues)

| Domain | Field | Type | Handling |
|--------|-------|------|----------|
| **patients** | `date_of_birth`, `date_of_death` | DATE | ✅ `formatDate()` |
| **medications** | `effective_start_date`, `effective_end_date` | DATE | ✅ `formatDate()` |
| **cases** | `start_date`, `end_date` | DATE | ✅ `formatDate()` |
| **goals** | `start_date`, `target_date`, `achieved_date` | DATE | ✅ `formatDate()` |
| **conditions** | `onset_date`, `abatement_date` | DATE | ✅ `formatDate()` |
| **allergy_intolerances** | `onset_date`, `last_occurrence` | DATE | ✅ `formatDate()` |
| **coverage** | `period_start`, `period_end` | DATE | ✅ `formatDate()` |

### ✅ Timestamps (TIMESTAMPTZ columns - Timezone-aware)

| Domain | Field | Type | Handling |
|--------|-------|------|----------|
| **All domains** | `created_at`, `updated_at` | TIMESTAMPTZ | ✅ `formatTimestamp()` |
| **medications** | `recorded_date` | TIMESTAMPTZ | ✅ `formatTimestamp()` |
| **appointments** | `appointment_date` | TIMESTAMPTZ | ✅ `formatTimestamp()` + timezone |
| **encounters** | `period_start`, `period_end` | TIMESTAMPTZ | ✅ `formatTimestamp()` |
| **audit_logs** | Action timestamps | TIMESTAMPTZ | ✅ `formatTimestamp()` |

### ⚠️ Appointments - Special Handling

**Current Schema** (Migration 001):
```sql
appointment_date TIMESTAMPTZ NOT NULL  -- Stores UTC timestamp
```

**Future Enhancement** (Migration 002 - Planned):
```sql
appointment_date TIMESTAMPTZ NOT NULL
timezone VARCHAR(50) NOT NULL DEFAULT 'America/Los_Angeles'
location_id UUID REFERENCES locations(id)
```

**Why Timezone Matters for Appointments**:
- Appointment at "2pm" must specify which timezone
- Clinics may have multiple locations across timezones
- Patients may view from different timezones

---

## Common Pitfalls and How We Avoid Them

### ❌ Problem 1: Date Shifting

**Issue**: Using `.toISOString()` on DATE columns converts to UTC, shifting dates by timezone offset.

```typescript
// ❌ WRONG: Date shifts by timezone
const date = new Date('2024-01-15T00:00:00');  // Local midnight
date.toISOString();  // '2024-01-14T08:00:00Z' (shifts to previous day!)
date.toISOString().split('T')[0];  // '2024-01-14' ❌
```

**Solution**: Use local date components without timezone conversion.

```typescript
// ✅ CORRECT: No timezone conversion
formatCalendarDate(date);  // '2024-01-15' ✅
```

### ❌ Problem 2: Appointment Timezone Ambiguity

**Issue**: "2pm appointment" means different actual times depending on location.

```typescript
// ❌ WRONG: No timezone context
appointment_date: '2024-01-15T14:00:00Z'  // 2pm... where?
```

**Solution**: Store location/timezone with appointment (Migration 002).

```typescript
// ✅ CORRECT: Timezone context preserved
{
  appointment_date: '2024-01-15T22:00:00Z',  // UTC storage
  timezone: 'America/Los_Angeles',            // Display context
  location_id: 'clinic-seattle-uuid'          // Physical location
}
```

### ❌ Problem 3: Inconsistent Date Formatting

**Issue**: Each repository formats dates differently, leading to bugs.

**Solution**: Centralized formatting in BaseRepository (all repos inherit).

---

## Development Guidelines

### When to Use DATE vs TIMESTAMPTZ

**Use DATE for**:
- ✅ Date of birth
- ✅ Medication start/end dates
- ✅ Case start/end dates
- ✅ Goal target dates
- ✅ Condition onset dates
- ✅ Any "calendar date" without specific time

**Use TIMESTAMPTZ for**:
- ✅ Appointments (with timezone)
- ✅ Encounter start/end times
- ✅ Audit log timestamps
- ✅ created_at / updated_at
- ✅ Any "moment in time" that needs timezone

### Adding Date Fields to New Domains

**Step 1**: Choose correct PostgreSQL type
```sql
-- Calendar date (no timezone)
date_of_birth DATE

-- Moment in time (with timezone)
appointment_date TIMESTAMPTZ NOT NULL
created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

**Step 2**: Use inherited formatters in repository
```typescript
protected mapToEntity(row: DbMyEntity): MyEntity {
  return {
    // Calendar dates
    startDate: this.formatDate(row.start_date),

    // Timestamps
    appointmentDate: this.formatTimestamp(row.appointment_date),
    createdAt: this.formatTimestamp(row.created_at),
  };
}
```

**Step 3**: No additional code needed! BaseRepository handles it.

### Frontend Display

**Calendar Dates**:
```typescript
// Just display as-is (no conversion)
<p>Date of Birth: {patient.dateOfBirth}</p>  // '1990-01-15'
```

**Appointments** (Future with timezone support):
```typescript
import { formatAppointmentForDisplay } from '@physio-ai/utils';

// Displays in appointment's location timezone
const displayDate = formatAppointmentForDisplay(appointment.appointmentDate);
// 'Monday, January 15, 2024 at 2:00 PM'
```

---

## Testing

### Test Date Handling

**Calendar Date Test**:
```typescript
it('should not shift calendar dates by timezone', () => {
  const med = await repository.create({
    effectiveStartDate: '2024-01-15'
  });

  expect(med.effectiveStartDate).toBe('2024-01-15');  // ✅ No shift
});
```

**Timestamp Test**:
```typescript
it('should store timestamps in UTC', () => {
  const appointment = await repository.create({
    appointmentDate: '2024-01-15T22:00:00Z'  // UTC
  });

  expect(appointment.appointmentDate).toContain('2024-01-15');
  expect(appointment.appointmentDate).toContain('Z');  // UTC indicator
});
```

---

## Future Enhancements

### Migration 002: Appointment Timezone Support

**Planned Addition**:
```sql
ALTER TABLE appointments
ADD COLUMN timezone VARCHAR(50) NOT NULL DEFAULT 'America/Los_Angeles',
ADD COLUMN location_id UUID REFERENCES locations(id);

COMMENT ON COLUMN appointments.timezone IS
  'IANA timezone (e.g., America/New_York) where appointment occurs';
```

**Benefits**:
- Appointments display correctly across timezones
- Supports multi-location clinics
- Clinician and patient see correct local time

### User Timezone Preferences

**Planned Addition**:
```sql
ALTER TABLE users
ADD COLUMN timezone VARCHAR(50) DEFAULT 'America/Los_Angeles';
```

**Benefits**:
- Each user sees times in their preferred timezone
- Supports remote clinicians
- Supports patients traveling

---

## Common IANA Timezones

**US Timezones** (for clinic locations):
- `America/New_York` - Eastern Time (ET)
- `America/Chicago` - Central Time (CT)
- `America/Denver` - Mountain Time (MT)
- `America/Phoenix` - Arizona (no DST)
- `America/Los_Angeles` - Pacific Time (PT)
- `America/Anchorage` - Alaska Time (AKT)
- `Pacific/Honolulu` - Hawaii Time (HST)

**Validation**:
```typescript
import { isValidTimezone } from '@physio-ai/utils';

isValidTimezone('America/Los_Angeles');  // true
isValidTimezone('PST');  // false (use IANA names)
```

---

## Troubleshooting

### Date Shifts by One Day

**Symptom**: Test expects '2024-01-15' but gets '2024-01-14'

**Cause**: Using `.toISOString()` on DATE column

**Fix**: Use `this.formatDate()` in repository

### Appointment Shows Wrong Time

**Symptom**: 2pm appointment shows as 5pm for East Coast user

**Cause**: Missing timezone context (Migration 002 not yet applied)

**Workaround**: All times currently displayed in UTC

**Permanent Fix**: Apply Migration 002 (add timezone column)

### Cannot Find `formatCalendarDate`

**Symptom**: Import error for date utilities

**Cause**: Utils library not rebuilt

**Fix**:
```bash
npm run build:utils
npm run build:backend
```

---

## Summary

| Aspect | Solution | Status |
|--------|----------|--------|
| **Calendar dates** | `formatDate()` in BaseRepository | ✅ Implemented |
| **Timestamps** | `formatTimestamp()` in BaseRepository | ✅ Implemented |
| **Centralized utilities** | `@physio-ai/utils/datetime` | ✅ Implemented |
| **Medication date bug** | Fixed with new formatters | ✅ Fixed |
| **Appointment timezone** | Migration 002 planned | 📋 Planned |
| **User timezone prefs** | Migration 003 planned | 📋 Planned |
| **Documentation** | This file | ✅ Complete |

---

## Related Documentation

- [Migration 001](../../apps/backend/migrations/001_uscdi_v3_complete_baseline.sql) - Database schema
- [BaseRepository](../../apps/backend/src/domains/shared/base-repository.ts) - Date formatting methods
- [Timezone Utils](../../libs/utils/src/datetime/timezone-utils.ts) - Centralized utilities

---

**Questions?** See architecture team or refer to root CLAUDE.md "Date/Time Handling" section.
