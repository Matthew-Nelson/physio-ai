# Appointments & Scheduling Module - Industry Research & Proposal

**Date**: December 12, 2025
**Status**: Draft for Review
**Author**: Claude Code (AI-assisted)

---

## Executive Summary

Based on research into leading PT EMRs (WebPT, TheraOffice, Clinicient) and healthcare scheduling best practices, I've identified the features, pain points, and goals for building an industry-standard scheduling module.

**Key Insight**: Scheduling is the **front door** to the entire clinical workflow. A poor scheduling experience frustrates patients, burns out front desk staff, and creates downstream chaos for clinicians. Getting this right is foundational.

---

## Table of Contents

1. [Industry Standards](#part-1-industry-standards)
2. [Common UX Pain Points](#part-2-common-ux-pain-points)
3. [Our Goals](#part-3-our-goals-for-physio-ai-scheduling)
4. [Proposed Feature Set](#part-4-proposed-feature-set)
5. [User Actions by Role](#part-5-user-actions-by-role)
6. [Proposed Epic Structure](#part-6-proposed-epic-structure)
7. [Architectural Decisions](#part-7-architectural-decisions)
8. [Next Steps & Questions](#next-steps)
9. [Sources](#sources)

---

## Part 1: Industry Standards

### What Competitors Offer

#### Table Stakes Features (Must Have)

| Feature | WebPT | TheraOffice | Clinicient | Industry Standard |
|---------|-------|-------------|------------|-------------------|
| Visual Calendar View | ✅ | ✅ | ✅ | Day/Week/Month views, color-coded by type |
| Multi-Clinician View | ✅ | ✅ | ✅ | See all providers' schedules side-by-side |
| Appointment Types | ✅ | ✅ | ✅ | Initial eval, follow-up, ROM, telehealth |
| Duration Templates | ✅ | ✅ | ✅ | 30/45/60 min defaults by type |
| Automated Reminders | ✅ | ✅ | ✅ | SMS/email 24-48 hours before |
| EMR Integration | ✅ | ✅ | ✅ | Links to patient record, documentation |
| Recurring Appointments | ✅ | ✅ | ✅ | PT patients often need 2-3x/week for weeks |
| Check-In Flow | ✅ | ✅ | ✅ | Mark arrived, ready for clinician |

#### Differentiating Features (Nice to Have)

| Feature | Prevalence | Notes |
|---------|-----------|-------|
| Patient Self-Scheduling | ~60% | Online booking portal, 24/7 |
| Waitlist Management | ~50% | Auto-fill cancellations |
| Insurance Visit Tracking | ~40% | "3 of 12 authorized visits used" |
| No-Show Prediction | ~20% | AI-based risk scoring |
| SMS Two-Way Confirm | ~70% | "Reply Y to confirm" |

### PT-Specific Scheduling Needs

Physical therapy has unique scheduling patterns that differ from general medical practices:

1. **High Frequency**: Patients come 2-3x/week for 6-12 weeks (vs. doctor visits 1-2x/year)
2. **Treatment Plans**: Need to book entire series (e.g., "12 visits over 6 weeks")
3. **Insurance Authorization**: Must track approved visits vs. used visits
4. **Visit Limits**: Many plans cap at 20-30 visits/year
5. **Recurring Patterns**: Same patient, same time slot, multiple weeks
6. **Session Duration**: Typically 40-60 minutes per visit
7. **Tapering Frequency**: Often starts at 3x/week, tapers to 2x, then 1x
8. **Concurrent Patients**: Therapists commonly treat 2 patients simultaneously (one doing exercises while therapist works hands-on with another)

### Concurrent Scheduling (Multi-Patient per Therapist)

**This is a critical PT-specific feature.** Unlike doctors who see one patient at a time, physical therapists commonly manage 2 (sometimes 3) patients in overlapping time slots:

```
Example: Dr. Smith's Schedule
┌─────────────┬─────────────────────────────────────────┐
│ 9:00 AM     │ Patient A (9:00-10:00) - Hands-on       │
│             │ Patient B (9:00-9:45) - Exercise program│
├─────────────┼─────────────────────────────────────────┤
│ 9:30 AM     │ Patient A - Exercise program            │
│             │ Patient B - Hands-on                    │
├─────────────┼─────────────────────────────────────────┤
│ 10:00 AM    │ Patient C (10:00-11:00) - New patient   │
│             │ (1:1 for initial eval)                  │
└─────────────┴─────────────────────────────────────────┘
```

**Why this happens:**
- Maximizes therapist productivity and clinic revenue
- Patients need rest periods between exercises
- Some activities (e.g., heat/ice, electrical stim) don't require constant supervision
- Initial evaluations are typically 1:1, follow-ups allow overlap

**Implementation requirements:**
- Calendar must allow overlapping appointments for same clinician
- Visual distinction between 1:1 and concurrent slots
- Configurable "max concurrent patients" per clinician (default: 2)
- Conflict detection should warn but NOT block concurrent booking
- Different appointment types may have different concurrency rules (initial eval = 1:1 only)

---

## Part 2: Common UX Pain Points

### Front Desk Staff Pain Points

| Pain Point | Impact | Prevalence |
|------------|--------|------------|
| **Phone tag** - hours spent calling to confirm/reschedule | Staff burnout, high turnover | 72% cite as major obstacle |
| **Manual data entry** - re-typing info from paper forms | Errors, slow check-in | Very common |
| **Double-booking confusion** - calendar not real-time | Overbooking, patient frustration | Common |
| **Filling cancellations manually** - calling waitlist one by one | Lost revenue, inefficiency | Very common |
| **Insurance verification delays** - discovering issues at check-in | Patient frustration, claim denials | Common |
| **Multiple systems** - switching between scheduling, EMR, billing | Cognitive load, errors | Very common |

### Clinician Pain Points

| Pain Point | Impact | Notes |
|------------|--------|-------|
| **Overloaded schedules** - no buffer between patients | Burnout, rushed care | Leads to documentation backlog |
| **No visibility into schedule** - surprises throughout day | Stress, poor preparation | Want to see who's coming |
| **Wrong appointment types** - patient booked for wrong thing | Wasted time, reschedules | Especially initial vs. follow-up |
| **Documentation timing unclear** - when to document vs. see next patient | Documentation backlog | Need dedicated time |
| **Can't see who's checked in** - no real-time status | Inefficient patient flow | Want "ready" indicator |

### Patient Pain Points

| Pain Point | Impact | Statistics |
|------------|--------|------------|
| **Can't book online** - must call during business hours | Friction, abandonment | Major complaint |
| **Long hold times** - 5-10 min waits to schedule | Frustration | Common |
| **No flexibility** - "next available is 3 weeks out" | Delayed care | Access issue |
| **Forgot appointment** - no reminder received | No-shows | 73% of PT patients miss at least 1 session |
| **Insurance surprise** - didn't know visits were limited | Financial stress | Common |
| **Inconsistent times** - can't get same slot each week | Disrupts routine | Important for PT |

---

## Part 3: Our Goals for Physio AI Scheduling

Based on the research, here are the **strategic goals** for our scheduling module:

### Goal 1: Reduce Front Desk Phone Time by 50%

**How we'll achieve this:**
- Self-scheduling portal (Phase 2)
- SMS confirmations with 2-way reply
- Automated reminders (email first, SMS later)
- Online rescheduling/cancellation

**Metrics:**
- Track calls per day before/after
- Track online bookings vs. phone bookings

### Goal 2: Smart Concurrent Scheduling

**How we'll achieve this:**
- Allow intentional overlapping appointments (PT-specific)
- Configurable max concurrent patients per clinician (default: 2)
- Appointment type rules (e.g., Initial Eval = 1:1 only)
- Warning when exceeding concurrent limit, but allow override
- Visual calendar showing concurrent appointments clearly
- Prevent TRUE double-bookings (same patient, same time)

**Metrics:**
- Concurrent utilization rate (slots with 2 patients)
- Override frequency (exceeding max concurrent)
- Zero same-patient double-bookings

### Goal 3: 90%+ Appointment Slot Utilization

**How we'll achieve this:**
- Waitlist with auto-notify on cancellation
- Next-day slot visibility dashboard
- No-show tracking and pattern analysis
- Easy rebooking flow

**Metrics:**
- Slots filled / Total available slots
- Cancellation recovery rate

### Goal 4: Seamless Check-In to Encounter Flow

**How we'll achieve this:**
- One-click check-in creates encounter
- Patient status visible to clinician in real-time
- No duplicate data entry
- Automatic encounter linking

**Metrics:**
- Time from patient arrival to clinician notification
- Steps in check-in flow

### Goal 5: Insurance Transparency

**How we'll achieve this:**
- Authorized visits tracking per patient/case
- "3 of 12 visits used" visibility on patient card
- Alerts when approaching limits (80%, 100%)
- Expiration date tracking for authorizations

**Metrics:**
- Claim denials due to exceeded visits
- Patient complaints about surprise limits

### Goal 6: PT-Optimized Recurring Scheduling

**How we'll achieve this:**
- Book treatment series (e.g., "12 visits over 6 weeks")
- Same time slot preference across weeks
- Skip holidays/conflicts automatically
- Visualize full treatment plan on calendar

**Metrics:**
- Time to book recurring series
- Patient adherence to scheduled series

---

## Part 4: Proposed Feature Set

### MVP Features (Phase 1)

#### Calendar Views

| View | Description | Priority |
|------|-------------|----------|
| **Daily View** | Hour-by-hour for single clinician, 6 AM - 8 PM | P0 |
| **Weekly View** | Week at a glance with appointment blocks | P1 |
| **Multi-Provider View** | Side-by-side columns for all clinicians | P1 |

#### Appointment Management

| Feature | Description | Priority |
|---------|-------------|----------|
| **Create Appointment** | Patient, clinician, date/time, type, duration, notes | P0 |
| **Edit Appointment** | Change time, clinician, type, notes | P0 |
| **Cancel Appointment** | With reason (patient, clinic, no-show) | P0 |
| **Reschedule Appointment** | Move to new slot with one flow | P0 |
| **View Appointment Details** | Full info modal/drawer | P0 |

#### Appointment Types (Configurable per Organization)

| Type | Default Duration | Color | Concurrent Allowed? |
|------|------------------|-------|---------------------|
| Initial Evaluation | 60 min | Blue | No (1:1 only) |
| Follow-Up | 45 min | Green | Yes (up to 2) |
| Telehealth | 30 min | Teal | No (1:1 only) |
| Custom (org-defined) | Configurable | Configurable | Configurable |

**Note:** ROM assessments happen WITHIN encounters (follow-up or initial eval), not as separate appointment types. The encounter contains activities like ROM capture, exercises, manual therapy, etc.

#### Concurrent Scheduling Settings

| Setting | Default | Description |
|---------|---------|-------------|
| `maxConcurrentPatients` | 2 | Max patients a clinician can see simultaneously |
| `concurrentWarningEnabled` | true | Show warning when booking concurrent |
| `allowConcurrentOverride` | true | Allow staff to override max concurrent |

**Per Appointment Type:**
- `allowConcurrent`: boolean - Can this type overlap with others?
- `requiresExclusive`: boolean - Does this type block all other concurrent?

**Calendar Display:**
- Concurrent appointments shown side-by-side in same time slot
- Different background pattern/opacity for concurrent vs. exclusive
- Badge showing "1/2" or "2/2" concurrent capacity

#### Status Flow

```
Scheduled → Confirmed → Checked In → In Progress → Completed
                ↓              ↓
           Cancelled       No-Show
```

| Status | Meaning | Actions Available |
|--------|---------|-------------------|
| `scheduled` | Initial state | Edit, Cancel, Confirm |
| `confirmed` | Patient confirmed attendance | Edit, Cancel, Check In |
| `checked_in` | Patient arrived, waiting | Start Encounter, Cancel |
| `in_progress` | Encounter active | (Managed by Encounter) |
| `completed` | Visit finished | View Only |
| `cancelled` | Cancelled with reason | View Only |
| `no_show` | Patient didn't arrive | Reschedule, View |

#### Check-In Flow

1. Front desk clicks "Check In" on appointment
2. System creates Encounter linked to appointment
3. Appointment status → `checked_in`
4. Patient appears in clinician's "Checked In" list
5. Clinician clicks patient → Opens Encounter

#### Basic Reminders (Phase 1)

- Manual reminder trigger via UI ("Send Reminder" button)
- Email reminder template (24 hours before)
- Reminder status tracking (sent, opened, clicked)

---

### Enhanced Features (Phase 2)

#### Automated Reminders

| Timing | Channel | Content |
|--------|---------|---------|
| 48 hours before | Email | Full details, cancel/reschedule links |
| 24 hours before | SMS | Short reminder with confirm option |
| 2 hours before | SMS | "See you soon" with directions |

**Two-Way SMS:**
- "Reply C to confirm, R to reschedule, X to cancel"
- Auto-update appointment status based on reply

#### Recurring Appointments

| Feature | Description |
|---------|-------------|
| **Series Booking** | "Every Tuesday and Thursday for 6 weeks" |
| **Conflict Detection** | Flag conflicts across entire series |
| **Skip Dates** | Exclude holidays, vacation days |
| **Template Patterns** | 2x/week, 3x/week, weekly, biweekly |
| **Visual Treatment Plan** | See all visits on calendar at once |

#### Waitlist

| Feature | Description |
|---------|-------------|
| **Add to Waitlist** | Patient, preferred times, urgency level |
| **Auto-Notify** | Email/SMS when matching slot opens |
| **One-Click Book** | Confirm from notification |
| **Waitlist Dashboard** | View all waiting patients, match to openings |
| **Urgency Levels** | High (same-day), Medium (this week), Low (whenever) |

#### Insurance Visit Tracking

| Feature | Description |
|---------|-------------|
| **Authorization Entry** | # visits approved, start/end dates |
| **Used Counter** | Auto-increment on completed encounter |
| **Visual Indicator** | "5 of 20 visits used" on patient card |
| **80% Alert** | Warning when 80% exhausted |
| **Expiration Alert** | Warning when authorization expiring |

---

### Future Features (Phase 3+)

| Feature | Description | Complexity |
|---------|-------------|------------|
| Patient Self-Scheduling Portal | 24/7 online booking | High |
| Telehealth Integration | Auto-generate video links | Medium |
| No-Show Prediction | AI risk scoring | High |
| Automated Waitlist Fill | Auto-book when cancellation | Medium |
| Reporting Dashboard | Utilization, no-shows, revenue | Medium |
| Staff Scheduling | Clinician availability management | High |
| Multi-Location Support | Schedule across locations | High |
| Mobile App | Native scheduling app | High |

---

## Part 5: User Actions by Role

### Front Desk Staff (Primary Users)

| Action | Frequency | Priority | Notes |
|--------|-----------|----------|-------|
| View today's schedule | 50x/day | P0 | Most common action |
| Book new appointment | 20x/day | P0 | Core workflow |
| Check in patient | 20x/day | P0 | Triggers encounter |
| Reschedule appointment | 10x/day | P0 | Common request |
| Cancel appointment | 5x/day | P0 | With reason tracking |
| View patient's appointments | 15x/day | P0 | Past and upcoming |
| Mark no-show | 2x/day | P0 | End of day cleanup |
| Add to waitlist | 3x/day | P1 | For full schedules |
| Send reminder manually | 5x/day | P1 | Before automation |
| Book recurring series | 5x/day | P1 | PT-specific need |
| View week schedule | 10x/day | P1 | Planning ahead |

### Clinicians

| Action | Frequency | Priority | Notes |
|--------|-----------|----------|-------|
| View my schedule today | 5x/day | P0 | Morning + throughout day |
| See who's checked in | 10x/day | P0 | Real-time status |
| Start encounter from appointment | 20x/day | P0 | Primary workflow |
| View my schedule this week | 2x/day | P1 | Planning |
| Block off time | 1x/week | P1 | Lunch, admin, meetings |
| View patient's visit history | 5x/day | P1 | Context before visit |
| Request schedule change | 1x/week | P2 | Via admin |

### Clinic Admin

| Action | Frequency | Priority | Notes |
|--------|-----------|----------|-------|
| View all clinicians' schedules | 2x/day | P0 | Oversight |
| Configure appointment types | 1x/month | P1 | Setup |
| Set clinician availability | 1x/month | P1 | Hours, days off |
| Manage waitlist | 1x/day | P1 | Fill openings |
| View scheduling reports | 1x/week | P2 | Utilization metrics |
| Configure reminder settings | 1x/month | P2 | Templates, timing |

---

## Part 6: Proposed Epic Structure

### Overview

| Phase | Stories | Effort | Timeline |
|-------|---------|--------|----------|
| Phase 1 (MVP) | 10 stories | ~3-4 weeks | First |
| Phase 2 (Enhanced) | 8 stories | ~3-4 weeks | After Encounters |

### Phase 1: Core Scheduling (MVP)

#### Backend Stories (4)

**APT-001: Update Appointment Schema & Types** (S)
```
- Add checked_in_at, checked_in_by fields
- Add appointment_type_id FK to new appointment_types table
- Update status enum: add 'checked_in', 'no_show'
- Create appointment_types table (org-specific)
- Migration: 002_appointments_enhanced.sql
```

**APT-002: Appointment CRUD Mutations** (M)
```
- createAppointment(input): Full validation, conflict check
- updateAppointment(id, input): With audit logging
- cancelAppointment(id, reason, notes): Reason tracking
- rescheduleAppointment(id, newDateTime): Combined cancel+create
- confirmAppointment(id): Status transition
- markNoShow(id): End-of-day action
```

**APT-003: Schedule Query Optimizations** (S)
```
- appointmentsByDate(date, clinicianId?): Daily view
- appointmentsByDateRange(start, end, clinicianId?): Week/month view
- appointmentsByPatient(patientId): Patient history
- todaysAppointments: Current user's day
- checkedInPatients: Real-time list for clinician
```

**APT-004: Check-In Mutation** (S)
```
- checkInAppointment(appointmentId):
  → Validates appointment status
  → Creates encounter linked to appointment
  → Sets checked_in_at, checked_in_by
  → Returns { appointment, encounter }
- Note: This bridges Appointments and Encounters epics
```

#### Frontend Stories (5)

**APT-005: Daily Schedule View** (L)
```
- Hour-by-hour calendar (6 AM - 8 PM)
- Appointment cards: patient name, type, duration, status
- Color coding by appointment type
- Status badges (confirmed, checked-in, etc.)
- CONCURRENT DISPLAY:
  - Side-by-side cards for overlapping appointments
  - Visual indicator showing "1/2" or "2/2" capacity
  - Exclusive appointments span full width
  - Slight opacity/pattern difference for concurrent vs. exclusive
- Click appointment → Open detail drawer
- Clinician selector dropdown
- Date navigation (prev/next day, date picker)
- Current time indicator line
- Location: /schedule or /appointments
```

**APT-006: Book Appointment Modal** (M)
```
- Patient search/select (autocomplete)
- Clinician selector
- Date picker with availability hints
- Time slot selector (based on clinician availability)
- Appointment type dropdown (loads org types)
- Duration auto-fills from type, editable
- Reason/notes field
- CONCURRENT SCHEDULING:
  - Show current concurrent count for selected slot ("1 patient already booked")
  - Warning if exceeding max concurrent (allow override)
  - Block if appointment type requires exclusive (e.g., Initial Eval)
  - Block if same patient already booked at this time
- Create button with loading state
- Success toast with "View" link
```

**APT-007: Appointment Detail & Actions** (M)
```
- Slide-out drawer or modal
- Patient info header (name, DOB, phone)
- Appointment details (date, time, type, clinician)
- Status with timeline (created → confirmed → etc.)
- Action buttons based on status:
  - Scheduled: Edit, Cancel, Send Reminder
  - Confirmed: Edit, Cancel, Check In
  - Checked In: View Encounter
  - Completed: View Encounter
  - Cancelled/No-Show: Reschedule
- Edit mode: Inline editing
- Cancel flow: Reason selector modal
```

**APT-008: Check-In Flow** (S)
```
- "Check In" button on appointment card/detail
- Confirmation: "Check in [Patient Name]?"
- Calls checkInAppointment mutation
- Success:
  - Appointment card updates to checked-in style
  - Toast: "Patient checked in. Encounter created."
  - Optional: Navigate to encounter
- Updates EncounterContext with new encounter
```

**APT-009: Patient Appointments Tab** (S)
```
- New tab on patient detail page: "Appointments"
- Upcoming appointments list (sorted by date)
- Past appointments list (last 90 days)
- Each row: Date, Time, Type, Clinician, Status
- Click → Navigate to appointment detail or encounter
- "Book Appointment" button → Opens APT-006 modal
- Empty states for no upcoming/past
```

#### Testing & Documentation (1)

**APT-010: Testing & Documentation** (M)
```
Backend tests:
- Appointment CRUD operations
- Status transitions (valid/invalid)
- Conflict detection
- Check-in flow
- Multi-tenancy isolation

Frontend tests:
- Calendar rendering
- Booking flow
- Check-in flow
- Status updates

Documentation:
- User guide for front desk
- Technical docs in CLAUDE.md
```

---

### Phase 2: Enhanced Features

**APT-011: [BE] Recurring Appointments Support** (M)
**APT-012: [FE] Recurring Booking UI** (L)
**APT-013: [BE] Waitlist Domain** (M)
**APT-014: [FE] Waitlist Management UI** (M)
**APT-015: [BE] Automated Reminder System** (L)
**APT-016: [FE] Weekly Calendar View** (M)
**APT-017: [FE] Multi-Provider Schedule View** (M)
**APT-018: [BE+FE] Insurance Visit Tracking Integration** (L)

---

## Part 7: Architectural Decisions

### Calendar Component

| Option | Pros | Cons | Recommendation |
|--------|------|------|----------------|
| **Build Custom** | Full control, no deps | Time-consuming, edge cases | ❌ |
| **react-big-calendar** | Mature, flexible | Moderate bundle size | ✅ Consider |
| **@fullcalendar/react** | Very powerful, good docs | Larger bundle, licensing | ✅ Consider |
| **Custom with date-fns** | Lightweight, control | More work for complex views | ⚠️ Fallback |

**Recommendation**: Start with `@fullcalendar/react` or `react-big-calendar`. The day/week view logic is complex enough that reinventing it isn't worth the time. Both integrate well with React and can be styled to match our design system.

### Real-Time Updates

| Option | Pros | Cons | Recommendation |
|--------|------|------|----------------|
| **Poll every 30s** | Simple, reliable | Slight delay, server load | ✅ Start here |
| **WebSockets** | Instant updates | Complex, connection management | ❌ Later |
| **Server-Sent Events** | Simpler than WS | One-way only | ⚠️ Consider |

**Recommendation**: Start with polling (30 seconds). It's simple and sufficient for most clinics. Real-time WebSockets can be added in Phase 3 if customers request instant updates.

### Appointment Slots vs. Free-Form

| Option | Pros | Cons | Recommendation |
|--------|------|------|----------------|
| **Time Slots** (8:00, 8:30...) | Clean calendar, no gaps | Less flexible | ✅ |
| **Free-Form** (any time) | Maximum flexibility | Messy gaps, hard to read | ❌ |
| **Hybrid** | Best of both | More complex | ⚠️ Consider |

**Recommendation**: **Slot-based with 15-minute intervals**. PT clinics generally work in predictable blocks. Slots prevent weird gaps like "8:07 AM" appointments. Interval can be configurable per organization.

### State Management

| Option | For | Recommendation |
|--------|-----|----------------|
| **Apollo Cache** | Appointment data | ✅ Use for server data |
| **React Context** | Selected date, view mode | ✅ Use for UI state |
| **localStorage** | Preferred view, filters | ✅ Use for persistence |
| **URL params** | Current date, clinician filter | ✅ Use for shareability |

**Recommendation**:
- `?date=2025-12-12&clinician=xxx` in URL for bookmarkable views
- Apollo cache for appointment data with polling
- React context for transient UI state (selected appointment, modal open)
- localStorage for user preferences (default view, filters)

---

## Next Steps

### Immediate Actions

1. **Review this proposal** - Does this align with your vision for scheduling?
2. **Decide on Phase 1 scope** - Any features to add/remove from MVP?
3. **Choose calendar library** - I can prototype with fullcalendar or react-big-calendar
4. **Create epic JSON file** - Once aligned, I'll create the formal epic

### Questions for Discussion

1. **Phase 1 scope** - Is the 10-story MVP the right size, or should we expand/contract?

2. **Self-scheduling** - Is patient self-booking important for MVP, or can it wait for Phase 2? (Most competitors have it, but it's complex)

3. **Calendar library** - Any preference on using an existing calendar component vs. building custom?

4. **Recurring appointments** - Should this be in Phase 1 given PT's high-frequency visit patterns? (Currently Phase 2)

5. **Reminder channels** - Start with email only, or include SMS in MVP? (SMS requires Twilio/similar integration)

6. **Check-in kiosk** - Is patient self-check-in (tablet in lobby) a future consideration?

---

## Sources

### PT EMR Research
- [WebPT - Physical Therapy EMR](https://www.webpt.com)
- [TheraOffice by Netsmart](https://www.ntst.com/solutions/specialty-practices/theraoffice)
- [Sprypt - PT EMR Comparison 2025](https://www.sprypt.com/blog/best-emr-physical-therapy-2025-buyers-guide)
- [FindEMR - Top 10 PT EMRs](https://www.findemr.com/resources/best-emrs-for-physical-therapy-top-10-picks/)
- [Blaze - PT EMR Software](https://blaze.today/blog/physical-therapy-emr/)

### Healthcare Scheduling Best Practices
- [Experian Healthcare - Digital Front Door](https://www.experian.com/blogs/healthcare/addressing-pain-points-of-healthcares-digital-front-door/)
- [Curogram - Patient Check-In Procedures](https://curogram.com/blog/patient-check-in-procedure)
- [AMA - Wave Scheduling](https://edhub.ama-assn.org/steps-forward/module/2810481)
- [DocResponse - Scheduling Workflow](https://docresponse.com/blog/patient-scheduling-workflow/)

### PT-Specific Scheduling
- [Weave - PT Scheduling Best Practices](https://www.getweave.com/physical-therapy-scheduling/)
- [Learntastic - PT Frequency & Schedules](https://learntastic.com/blog/physical-therapy-frequency-and-treatment-schedules-explained)
- [BreakThrough PT - Visit Frequency](https://breakthrough-pt.com/blog/how-frequently-should-you-be-seeing-a-physical-therapist/)

### Software Comparisons
- [CertifyHealth - Patient Scheduling Software 2025](https://www.certifyhealth.com/blog/10-best-patient-scheduling-software-in-2025/)
- [Pearl Talent - Medical Scheduling Software](https://www.pearltalent.com/resources/medical-appointment-scheduling-software)
- [Capterra - Medical Scheduling Software](https://www.capterra.com/medical-scheduling-software/)

### UX Pain Points
- [MindK - Healthcare UX Design](https://www.mindk.com/blog/healthcare-ux-design/)
- [HTD Health - Patient-Centric UX](https://htdhealth.com/insights/designing-patient-centric-ux-for-healthcare/)
- [ClearSurvey - Patient Journey Pain Points](https://clearsurvey.com/the-top-8-patient-journey-pain-points-and-how-to-address-them/)
- [Plus Physio - Scheduling Challenges](https://www.plusphysio.com/blog/8-patient-appointment-scheduling-challenges-and-their-solutions)

---

*Document generated: December 12, 2025*
*For: Physio AI Platform - Appointments & Scheduling Epic Planning*
