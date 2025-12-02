# Activity Timeline Component

**Type:** Engineering Improvement (Feature-Agnostic)
**Priority:** Medium - Audit visibility
**Estimated Effort:** 1 day
**Dependencies:** None
**Status:** Planned

---

## Overview

Create a reusable timeline component for displaying chronological activity/events. This will serve:
- **Patient activity** - Actions taken on patient record
- **Encounter timeline** - Events during a clinical visit
- **Audit history** - HIPAA audit log visualization
- **Medication history** - Start/stop events
- **Condition history** - Status changes

### Why This Matters
- **HIPAA Compliance** - Visualize who accessed what and when
- **Clinical Context** - See the full picture of patient care
- **Debugging** - Understand what happened and in what order

---

## Component API

```typescript
interface TimelineEvent {
  id: string;
  timestamp: Date | string;
  title: string;
  description?: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'system';
  icon?: React.ReactNode;
  actor?: {
    name: string;
    role?: string;
    avatar?: string;
  };
  metadata?: Record<string, any>;
}

interface ActivityTimelineProps {
  events: TimelineEvent[];

  // Display options
  maxItems?: number;          // Limit visible items (with "show more")
  showTimestamps?: boolean;   // Default: true
  showActors?: boolean;       // Default: true
  compact?: boolean;          // Condensed view

  // Grouping
  groupByDate?: boolean;      // Group events by day

  // Interactions
  onEventClick?: (event: TimelineEvent) => void;

  // Loading
  isLoading?: boolean;

  className?: string;
}
```

---

## Implementation

**File:** `apps/clinician-web/src/components/ui/ActivityTimeline.tsx`

```typescript
'use client';

import * as React from 'react';
import { format, isToday, isYesterday, isSameDay } from 'date-fns';
import { Avatar, AvatarFallback, AvatarImage } from '@physio-ai/ui';
import { Skeleton } from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import { cn } from '@physio-ai/ui';
import {
  Info,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Settings,
  ChevronDown,
} from 'lucide-react';

interface TimelineEvent {
  id: string;
  timestamp: Date | string;
  title: string;
  description?: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'system';
  icon?: React.ReactNode;
  actor?: {
    name: string;
    role?: string;
    avatar?: string;
  };
  metadata?: Record<string, any>;
}

interface ActivityTimelineProps {
  events: TimelineEvent[];
  maxItems?: number;
  showTimestamps?: boolean;
  showActors?: boolean;
  compact?: boolean;
  groupByDate?: boolean;
  onEventClick?: (event: TimelineEvent) => void;
  isLoading?: boolean;
  className?: string;
}

const TYPE_CONFIG = {
  info: {
    icon: Info,
    color: 'text-blue-500',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
  },
  success: {
    icon: CheckCircle,
    color: 'text-green-500',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
  },
  warning: {
    icon: AlertTriangle,
    color: 'text-yellow-500',
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-200',
  },
  error: {
    icon: XCircle,
    color: 'text-red-500',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
  },
  system: {
    icon: Settings,
    color: 'text-gray-500',
    bgColor: 'bg-gray-50',
    borderColor: 'border-gray-200',
  },
};

function formatTimestamp(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;

  if (isToday(d)) {
    return `Today at ${format(d, 'h:mm a')}`;
  }
  if (isYesterday(d)) {
    return `Yesterday at ${format(d, 'h:mm a')}`;
  }
  return format(d, 'MMM d, yyyy \'at\' h:mm a');
}

function formatDateHeader(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;

  if (isToday(d)) return 'Today';
  if (isYesterday(d)) return 'Yesterday';
  return format(d, 'EEEE, MMMM d, yyyy');
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function ActivityTimeline({
  events,
  maxItems,
  showTimestamps = true,
  showActors = true,
  compact = false,
  groupByDate = false,
  onEventClick,
  isLoading = false,
  className,
}: ActivityTimelineProps) {
  const [showAll, setShowAll] = React.useState(false);

  // Sort events by timestamp (newest first)
  const sortedEvents = React.useMemo(() => {
    return [...events].sort((a, b) => {
      const dateA = new Date(a.timestamp);
      const dateB = new Date(b.timestamp);
      return dateB.getTime() - dateA.getTime();
    });
  }, [events]);

  // Apply maxItems limit
  const visibleEvents = maxItems && !showAll
    ? sortedEvents.slice(0, maxItems)
    : sortedEvents;

  const hasMore = maxItems && sortedEvents.length > maxItems;

  // Group by date if enabled
  const groupedEvents = React.useMemo(() => {
    if (!groupByDate) return null;

    const groups: { date: Date; events: TimelineEvent[] }[] = [];
    let currentGroup: { date: Date; events: TimelineEvent[] } | null = null;

    visibleEvents.forEach(event => {
      const eventDate = new Date(event.timestamp);

      if (!currentGroup || !isSameDay(currentGroup.date, eventDate)) {
        currentGroup = { date: eventDate, events: [] };
        groups.push(currentGroup);
      }

      currentGroup.events.push(event);
    });

    return groups;
  }, [visibleEvents, groupByDate]);

  // Loading skeleton
  if (isLoading) {
    return (
      <div className={cn('space-y-4', className)}>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="h-8 w-8 rounded-full flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Empty state
  if (events.length === 0) {
    return (
      <div className={cn('text-center py-8 text-muted-foreground', className)}>
        No activity to display
      </div>
    );
  }

  // Render a single event
  const renderEvent = (event: TimelineEvent, isLast: boolean) => {
    const config = TYPE_CONFIG[event.type];
    const Icon = event.icon || config.icon;

    return (
      <div
        key={event.id}
        className={cn(
          'relative flex gap-3',
          onEventClick && 'cursor-pointer hover:bg-muted/50 rounded-lg p-2 -m-2',
          compact ? 'pb-3' : 'pb-4'
        )}
        onClick={() => onEventClick?.(event)}
      >
        {/* Timeline line */}
        {!isLast && (
          <div
            className="absolute left-4 top-8 bottom-0 w-px bg-border"
            style={{ transform: 'translateX(-50%)' }}
          />
        )}

        {/* Icon */}
        <div
          className={cn(
            'relative z-10 flex-shrink-0 rounded-full p-1.5',
            config.bgColor
          )}
        >
          {typeof Icon === 'function' ? (
            <Icon className={cn('h-4 w-4', config.color)} />
          ) : (
            Icon
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className={cn(
                'font-medium',
                compact ? 'text-sm' : 'text-base'
              )}>
                {event.title}
              </p>
              {event.description && (
                <p className={cn(
                  'text-muted-foreground mt-0.5',
                  compact ? 'text-xs' : 'text-sm'
                )}>
                  {event.description}
                </p>
              )}
            </div>

            {/* Timestamp */}
            {showTimestamps && !groupByDate && (
              <span className="text-xs text-muted-foreground whitespace-nowrap">
                {formatTimestamp(event.timestamp)}
              </span>
            )}
          </div>

          {/* Actor */}
          {showActors && event.actor && (
            <div className="flex items-center gap-2 mt-2">
              <Avatar className="h-5 w-5">
                <AvatarImage src={event.actor.avatar} />
                <AvatarFallback className="text-[10px]">
                  {getInitials(event.actor.name)}
                </AvatarFallback>
              </Avatar>
              <span className="text-xs text-muted-foreground">
                {event.actor.name}
                {event.actor.role && (
                  <span className="text-muted-foreground/60"> • {event.actor.role}</span>
                )}
              </span>
            </div>
          )}

          {/* Grouped timestamp */}
          {showTimestamps && groupByDate && (
            <span className="text-xs text-muted-foreground mt-1 block">
              {format(new Date(event.timestamp), 'h:mm a')}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={className}>
      {groupByDate && groupedEvents ? (
        // Grouped view
        <div className="space-y-6">
          {groupedEvents.map((group, groupIndex) => (
            <div key={group.date.toISOString()}>
              <h3 className="text-sm font-semibold text-muted-foreground mb-3">
                {formatDateHeader(group.date)}
              </h3>
              <div className="space-y-0">
                {group.events.map((event, eventIndex) => {
                  const isLastInGroup = eventIndex === group.events.length - 1;
                  const isLastOverall =
                    groupIndex === groupedEvents.length - 1 && isLastInGroup;
                  return renderEvent(event, isLastOverall);
                })}
              </div>
            </div>
          ))}
        </div>
      ) : (
        // Flat view
        <div className="space-y-0">
          {visibleEvents.map((event, index) =>
            renderEvent(event, index === visibleEvents.length - 1)
          )}
        </div>
      )}

      {/* Show more button */}
      {hasMore && !showAll && (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowAll(true)}
          className="w-full mt-4"
        >
          <ChevronDown className="mr-2 h-4 w-4" />
          Show {sortedEvents.length - maxItems!} more events
        </Button>
      )}
    </div>
  );
}
```

---

## Usage Examples

### Basic Usage
```typescript
import { ActivityTimeline } from '@/components/ui/ActivityTimeline';

const events = [
  {
    id: '1',
    timestamp: new Date(),
    title: 'Patient record updated',
    description: 'Address changed',
    type: 'info',
    actor: { name: 'Dr. Smith', role: 'Clinician' },
  },
  {
    id: '2',
    timestamp: new Date(Date.now() - 3600000),
    title: 'Allergy added',
    description: 'Penicillin - High criticality',
    type: 'warning',
    actor: { name: 'Dr. Smith', role: 'Clinician' },
  },
];

<ActivityTimeline events={events} />
```

### With Date Grouping
```typescript
<ActivityTimeline
  events={events}
  groupByDate
  maxItems={10}
/>
```

### Compact Mode (Sidebar)
```typescript
<ActivityTimeline
  events={events}
  compact
  showActors={false}
  maxItems={5}
/>
```

### For Audit Logs
```typescript
const auditEvents = auditLogs.map(log => ({
  id: log.id,
  timestamp: log.timestamp,
  title: `${log.action} ${log.resourceType}`,
  description: log.resourceId,
  type: log.action === 'DELETE' ? 'error' : 'info',
  actor: { name: log.userName, role: log.userRole },
}));

<ActivityTimeline
  events={auditEvents}
  groupByDate
  onEventClick={(event) => showAuditDetail(event.id)}
/>
```

### For Encounter Timeline
```typescript
import { Play, FileText, Activity, CheckCircle } from 'lucide-react';

const encounterEvents = [
  {
    id: '1',
    timestamp: encounter.startedAt,
    title: 'Encounter started',
    type: 'info',
    icon: <Play className="h-4 w-4" />,
  },
  {
    id: '2',
    timestamp: romSession.capturedAt,
    title: 'ROM captured',
    description: 'Shoulder flexion: 145°',
    type: 'success',
    icon: <Activity className="h-4 w-4" />,
  },
  {
    id: '3',
    timestamp: soapNote.signedAt,
    title: 'SOAP note signed',
    type: 'success',
    icon: <FileText className="h-4 w-4" />,
    actor: { name: soapNote.signedBy.name },
  },
  {
    id: '4',
    timestamp: encounter.completedAt,
    title: 'Encounter completed',
    type: 'success',
    icon: <CheckCircle className="h-4 w-4" />,
  },
];

<ActivityTimeline events={encounterEvents} showActors />
```

---

## Event Type Styling

| Type | Icon | Use Case |
|------|------|----------|
| `info` | Info circle (blue) | General updates, views, edits |
| `success` | Check circle (green) | Completions, saves, approvals |
| `warning` | Triangle (yellow) | Important changes, alerts |
| `error` | X circle (red) | Deletions, failures, revocations |
| `system` | Gear (gray) | Automated actions, migrations |

---

## Integration with Audit Logs

The backend already has an `audit_logs` table. Create a query and mapper:

```typescript
// GraphQL query
export const GET_PATIENT_ACTIVITY = gql`
  query GetPatientActivity($patientId: ID!, $limit: Int) {
    auditLogs(resourceType: "PATIENT", resourceId: $patientId, limit: $limit) {
      id
      action
      resourceType
      resourceId
      userId
      userName
      userRole
      timestamp
      details
    }
  }
`;

// Mapper
function mapAuditToTimelineEvent(log: AuditLog): TimelineEvent {
  const actionMap: Record<string, { title: string; type: TimelineEvent['type'] }> = {
    CREATE: { title: 'Record created', type: 'success' },
    READ: { title: 'Record viewed', type: 'info' },
    UPDATE: { title: 'Record updated', type: 'info' },
    DELETE: { title: 'Record deleted', type: 'error' },
  };

  const config = actionMap[log.action] || { title: log.action, type: 'info' };

  return {
    id: log.id,
    timestamp: log.timestamp,
    title: config.title,
    description: log.details?.changes ? summarizeChanges(log.details.changes) : undefined,
    type: config.type,
    actor: {
      name: log.userName,
      role: log.userRole,
    },
  };
}
```

---

## Testing Checklist

- [ ] Events render in correct order (newest first)
- [ ] Date grouping works correctly
- [ ] "Show more" button appears when maxItems exceeded
- [ ] "Show more" reveals all events
- [ ] Compact mode reduces spacing
- [ ] Actor avatars display with initials fallback
- [ ] Timestamps format correctly (Today, Yesterday, full date)
- [ ] Event click callback fires
- [ ] Loading skeleton displays
- [ ] Empty state displays when no events
- [ ] Different event types show correct colors/icons
- [ ] Custom icons work

---

## Acceptance Criteria

1. **Chronological display** - Events sorted newest first
2. **Type differentiation** - Visual distinction between event types
3. **Date grouping** - Optional grouping by day
4. **Actor display** - Show who performed actions
5. **Expandable** - Show more events on demand
6. **Clickable** - Events can trigger detail views
7. **Loading/empty states** - Graceful handling of edge cases

---

## Files to Create

1. `apps/clinician-web/src/components/ui/ActivityTimeline.tsx`
2. `apps/clinician-web/src/lib/graphql/audit-queries.ts` (optional - for audit integration)

## Dependencies

```bash
npm install date-fns  # Already installed
```
