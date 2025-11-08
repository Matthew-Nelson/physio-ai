# Patient Mobile App - Product Requirements Document

**Status**: Draft
**Owner**: Product Strategy
**Target Release**: Q2 2026
**Last Updated**: 2025-11-08

## Executive Summary

A mobile application enabling patients to engage with their physical therapy treatment outside the clinic. Key capabilities include viewing exercise prescriptions, logging exercise sessions, tracking ROM progress, and communicating with clinicians.

## Problem Statement

Currently, patients have no digital touchpoint with the Physio AI platform between clinic visits. This leads to:
- Poor exercise compliance (patients forget exercises or perform them incorrectly)
- Missed appointments (no automated reminders)
- Limited patient engagement (no visibility into progress)
- Clinician time spent on manual follow-ups

## Goals & Success Metrics

### Primary Goals
1. **Increase Compliance**: 80%+ of patients log exercises at least 3x/week
2. **Reduce No-Shows**: Decrease appointment no-shows by 30% via reminders
3. **Improve Outcomes**: Patients who use the app show 25% faster ROM improvement

### Secondary Goals
- Reduce clinician administrative burden (fewer follow-up calls)
- Increase patient satisfaction scores
- Enable asynchronous patient-clinician communication

## User Personas

### Primary: Sarah (Active Patient)
- Age: 42, recovering from shoulder surgery
- Tech-savvy, owns iPhone
- Motivated to recover quickly to return to tennis
- **Needs**: Clear exercise instructions, progress tracking, motivation

### Secondary: Robert (Compliance Challenge)
- Age: 67, chronic lower back pain
- Less tech-savvy, owns Android phone
- Struggles to remember exercise routine
- **Needs**: Simple interface, gentle reminders, encouragement

## Features (MVP)

### P0: Must-Have
1. **Authentication**
   - Email/password login
   - Biometric auth (Face ID, Touch ID)
   - Secure session management

2. **Exercise Prescription View**
   - List of assigned exercises
   - Exercise instructions (text + video)
   - Sets, reps, frequency
   - Offline access

3. **Exercise Logging**
   - Quick log completion (tap to mark done)
   - Pain/difficulty rating (1-10 scale)
   - Notes field (optional)

4. **Appointment Reminders**
   - Push notifications 24hr before appointment
   - In-app calendar view

### P1: Should-Have
5. **ROM Progress Tracking**
   - View ROM assessment history
   - Charts showing improvement over time

6. **Messaging with Clinician**
   - Secure in-app messaging
   - HIPAA-compliant
   - Clinician can respond when available

### P2: Nice-to-Have
7. **Video Exercise Library**
   - Browse all exercises
   - Filter by body part, difficulty
   - Save favorites

8. **Gamification**
   - Streaks for consecutive days
   - Achievement badges
   - Progress milestones

## Technical Requirements

### Platform
- **Framework**: React Native (pending evaluation vs Flutter)
- **Backend**: Existing GraphQL API (`/graphql`)
- **Authentication**: JWT tokens with refresh flow
- **Offline Support**: React Query with persistence

### Security & Compliance
- **HIPAA Compliance**: All PHI encrypted at rest and in transit
- **Biometric Auth**: Native iOS/Android biometric APIs
- **Session Management**: 30-minute inactivity timeout
- **Push Notifications**: No PHI in notification content (generic reminders only)

### Performance
- **App Size**: < 50MB initial download
- **Cold Start**: < 3 seconds on mid-range devices
- **API Latency**: < 500ms for all queries (95th percentile)

## User Flows

### Exercise Logging Flow
1. User opens app → sees today's exercises
2. Tap exercise → view instructions/video
3. Perform exercise
4. Tap "Mark Complete" → quick log modal
5. Rate pain/difficulty (optional)
6. Submit → exercise marked done, progress updated

### Appointment Reminder Flow
1. 24hr before appointment → push notification
2. User taps notification → app opens to appointment details
3. Can confirm, reschedule, or cancel

## Design Requirements

- **Accessibility**: WCAG 2.1 AA compliance
- **Dark Mode**: Support system dark mode preference
- **Font Scaling**: Support iOS/Android dynamic type
- **Internationalization**: English only for MVP, i18n framework in place

## Open Questions

1. **Offline Mode Scope**: How long can users be offline before forcing sync?
2. **Video Storage**: Stream from CDN or download for offline? (bandwidth/storage tradeoff)
3. **Clinician Alerts**: Should clinicians get alerts for logged pain > 7?
4. **Data Retention**: How long to keep exercise logs locally?

## Dependencies

- Backend API enhancements:
  - Exercise video URLs in GraphQL schema
  - Push notification token registration endpoint
  - Exercise log mutation
  - Messaging endpoints

- Infrastructure:
  - Video CDN (S3 + CloudFront or similar)
  - Push notification service (FCM for Android, APNS for iOS)

## Timeline (Tentative)

- **Q4 2025**: User research, technical spike, design
- **Q1 2026**: MVP development (P0 features)
- **Q2 2026**: Beta testing with 20 patients, iterate
- **Q3 2026**: Production launch

## Success Criteria

**Launch Criteria**:
- 95%+ crash-free users
- < 3% API error rate
- HIPAA security audit passed
- 80%+ of beta testers rate app 4+ stars

**Post-Launch (3 months)**:
- 60%+ of active patients install app
- 40%+ weekly active users
- 70%+ exercise logging compliance among active users

## Out of Scope (Future Phases)

- Telehealth video calls
- Wearable device integration (Apple Watch, Fitbit)
- Social features (patient community)
- Payment/billing features
- Spanish language support
