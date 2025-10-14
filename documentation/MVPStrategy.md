# 🚀 Physio AI - MVP Development Strategy

## Executive Summary

After analyzing the comprehensive goal state and current documentation, this document outlines a focused MVP approach that validates core value propositions while maintaining technical feasibility and market readiness within 8-10 weeks.

---

## 1. MVP Core Value Proposition

**Primary Goal**: Demonstrate AI-powered form feedback for physical therapy exercises with therapist oversight.

**Key Validation Points**:
- Can we accurately detect and evaluate exercise form using computer vision?
- Do therapists find the feedback valuable for patient care?
- Can patients successfully use the mobile app for guided exercises?
- Is the data flow between mobile app and therapist portal effective?

---

## 2. MVP Scope Definition

### 2.1 What's INCLUDED in MVP

#### Core Features
- **Single Exercise Type**: Squats (most common, well-defined form criteria)
- **Exercise-Specific Camera Angles**: Side view for optimal squat analysis
- **Camera Setup Guidance**: Visual instructions for proper camera placement
- **Video Recording**: Record exercise as H.264 video during set (720p @ 30 FPS)
- **Batch Analysis**: Server-side pose detection and form evaluation after set completion
- **MediaPipe Integration**: 33-keypoint pose detection with temporal analysis
- **ML-Based Rep Detection**: Automatic rep counting using velocity and smoothing algorithms
- **Movement Quality Analysis**: Tempo, smoothness, and symmetry evaluation
- **Rule-Based Feedback**: Heuristic form evaluation (knee angle, hip angle, back alignment)
- **Session Logging**: Store frames, pose data, analysis results, and session metadata
- **Results Screen**: Display per-rep analysis with skeleton overlay on key frames
- **Session History**: View past sessions with progression tracking
- **Therapist Portal**: Simple web interface for viewing patient sessions (Phase 3)
- **Basic Authentication**: Simple login system for therapists and patients

**⚠️ ARCHITECTURE CHANGES**:
- **Oct 13, 2025**: Pivoted from real-time on-device analysis to batch server-side analysis. See `ArchitecturePivot-BatchAnalysis.md`.
- **Oct 14, 2025**: Pivoted from discrete JPEG frames to H.264 video processing for superior ML analysis and efficiency. See `VideoArchitecturePivot.md`.

#### Technical Stack (Updated Oct 2025)
- **Mobile**: React Native with Expo (iOS focus initially)
- **Backend**: Node.js + Apollo Server with GraphQL (existing)
- **ML Service**: Python + FastAPI + MediaPipe (new microservice)
- **Database**: PostgreSQL on Render (existing)
- **Frame Storage**: Base64 in mutation (MVP), S3 migration (Phase 2)
- **Pose Detection**: MediaPipe Pose (33 keypoints, free, production-ready)
- **Hosting**: Render (Node.js backend + Python ML service)

### 2.2 What's EXCLUDED from MVP

#### Advanced Features (Post-MVP)
- Multiple exercise types
- ML-based form evaluation
- Real-time streaming to therapists
- Advanced analytics and insights
- Payment processing
- HIPAA compliance (basic privacy only)
- Mobile app store deployment
- Enterprise features

---

## 3. MVP Technical Architecture

### 3.1 Simplified Data Flow
```
Mobile App → Pose Detection → Heuristic Evaluation → Session Data → GraphQL API → Therapist Portal
```

### 3.2 Core GraphQL Schema (MVP)
```graphql
type User {
  id: ID!
  email: String!
  role: UserRole!
  name: String!
}

type Exercise {
  id: ID!
  name: String!
  description: String
  idealAngles: [JointAngleRange]
}

type ExerciseSession {
  id: ID!
  userId: ID!
  exerciseId: ID!
  performedAt: String!
  repCount: Int!
  averageFormScore: Float!
  jointMetrics: [JointMetric]
  feedback: [String]
}

type JointMetric {
  joint: String!
  angle: Float!
  timestamp: Float!
}

type JointAngleRange {
  joint: String!
  min: Float!
  max: Float!
}

enum UserRole {
  THERAPIST
  PATIENT
}

type Query {
  me: User
  exercises: [Exercise]
  sessions(userId: ID): [ExerciseSession]
}

type Mutation {
  logSession(input: LogSessionInput!): ExerciseSession
}

input LogSessionInput {
  exerciseId: ID!
  repCount: Int!
  averageFormScore: Float!
  jointMetrics: [JointMetricInput!]
  feedback: [String!]
}
```

---

## 4. MVP Development Phases

### Phase 1: Foundation & Camera Integration ✅ COMPLETE
**Goal**: Get basic infrastructure and camera capture working

#### Completed Tasks ✅
- [x] Set up GraphQL backend with basic schema
- [x] Create simple authentication system
- [x] Create basic React Native app structure
- [x] Set up database (PostgreSQL on Render)
- [x] Deploy backend to cloud platform (Render)
- [x] Connect mobile app to production GraphQL backend
- [x] Implement camera capture at 5 FPS on physical iPhone
- [x] Add recording indicators and frame counter
- [x] Create test recording service for simulator development
- [x] Implement session logging (metadata only, no frames yet)
- [x] Add session history and summary screens
- [x] Deploy iOS app to physical device via Xcode
- [x] Fix device detection for simulator vs. real device
- [x] Optimize camera viewport layout (full-screen)

**Status**: All Phase 1 infrastructure is deployed and operational. Camera capture working on iPhone. Ready for ML integration.

**Current State (as of Oct 14, 2025):**
- ✅ Backend: Node.js + GraphQL on Render
- ✅ Database: PostgreSQL with sessions, users, exercises
- ✅ Mobile: React Native app capturing frames at 5 FPS
- ✅ Authentication: Working login/logout
- ✅ Session flow: Record → Count reps → Save metadata
- ❌ Frame upload: NOT YET IMPLEMENTED
- ❌ ML analysis: NOT YET IMPLEMENTED

### Phase 2: ML Integration & Frame Upload (Week 3) 🔄 IN PROGRESS
**Goal**: Set up Python ML service and frame upload pipeline

**Estimated Time**: 3-4 days

#### Tasks
- [ ] **Day 1: Python ML Service Setup (4-6 hours)**
  - [ ] Create `apps/ml-service` directory structure
  - [ ] Set up Python virtual environment
  - [ ] Install dependencies (FastAPI, MediaPipe, OpenCV, NumPy)
  - [ ] Create basic FastAPI server with `/analyze` endpoint
  - [ ] Implement MediaPipe pose detection
  - [ ] Test locally with sample images
  - [ ] Add angle calculation helpers (knee, hip, back)

- [ ] **Day 2: Backend Integration (4-6 hours)**
  - [ ] Update GraphQL schema to accept `frames: [FrameInput!]`
  - [ ] Add `FrameInput` type (base64Data, width, height, timestamp)
  - [ ] Update `logSession` resolver to call Python ML service
  - [ ] Add error handling for ML service failures
  - [ ] Update database schema for pose data storage
  - [ ] Test Node.js → Python communication locally

- [ ] **Day 3: Mobile App Frame Upload (4-6 hours)**
  - [ ] Install `expo-file-system` in mobile-app package
  - [ ] Update `ExerciseSessionScreen` to convert frames to base64
  - [ ] Update `LOG_SESSION` mutation to include frames
  - [ ] Add loading state during upload/analysis
  - [ ] Test frame upload with 5 FPS capture (~50 frames per 10 seconds)
  - [ ] Optimize payload size (consider compression)

- [ ] **Day 4: End-to-End Testing & Polish (3-4 hours)**
  - [ ] Test complete flow: Record → Upload → Analyze → Results
  - [ ] Verify pose data is stored correctly
  - [ ] Add error handling for network failures
  - [ ] Test on physical iPhone
  - [ ] Performance optimization (frame upload time)
  - [ ] Deploy Python ML service to Render

**Deliverables:**
- ✅ Python ML service running on Render
- ✅ Frames uploaded from mobile app
- ✅ MediaPipe analyzing poses
- ✅ Pose data stored in database
- ✅ Basic angle calculations working

**Success Criteria:**
- Frames successfully upload to backend (< 10 seconds for 50 frames)
- MediaPipe detects poses with >90% keypoint confidence
- Angle calculations return reasonable values (0-180°)
- Session includes pose data in database

### Phase 3: Form Analysis & Results Display (Week 4)
**Goal**: Implement rule-based form evaluation and results screen

**Estimated Time**: 3-4 days

#### Tasks
- [ ] **Day 1: Rule-Based Form Analysis (4-6 hours)**
  - [ ] Implement squat-specific form rules in Python ML service
  - [ ] Define ideal angle ranges (knee: 80-100°, hip: 70-110°, back: 0-15°)
  - [ ] Create feedback message templates
  - [ ] Implement per-rep analysis logic
  - [ ] Add trend detection (improving, declining, consistent)
  - [ ] Test with various squat videos

- [ ] **Day 2: Results Screen Implementation (4-6 hours)**
  - [ ] Create `SessionResultsScreen` component
  - [ ] Display overall session score
  - [ ] Show rep-by-rep analysis cards
  - [ ] Render skeleton overlay on key frames
  - [ ] Add trends and recommendations sections
  - [ ] Style for professional appearance

- [ ] **Day 3: Backend Response Enhancement (3-4 hours)**
  - [ ] Update Python ML service to return structured results
  - [ ] Include per-rep scores, feedback, and key frame indices
  - [ ] Add overall score and trends calculation
  - [ ] Return pose keypoints for client-side skeleton rendering
  - [ ] Test response payload size and performance

- [ ] **Day 4: Integration & Polish (3-4 hours)**
  - [ ] Wire up `SessionResultsScreen` to session completion flow
  - [ ] Add loading states during analysis
  - [ ] Handle analysis failures gracefully
  - [ ] Test on physical iPhone with real exercises
  - [ ] Refine feedback messages based on testing

**Deliverables:**
- ✅ Rule-based form analysis working
- ✅ Results screen displaying analysis
- ✅ Skeleton overlay on key frames
- ✅ Per-rep feedback and scores
- ✅ Overall trends and recommendations

**Success Criteria:**
- Form analysis completes in < 5 seconds for 50 frames
- Feedback is relevant and actionable
- Skeleton overlay renders correctly on frames
- Users can understand their form issues

### Phase 4: Polish & Optimization (Week 5)
**Goal**: Refine UX, add error handling, optimize performance

**Estimated Time**: 3-4 days

#### Tasks
- [ ] **Day 1: UX Improvements (4-6 hours)**
  - [ ] Add progress indicators during upload/analysis
  - [ ] Improve camera setup guidance (visual cues)
  - [ ] Add haptic feedback for rep counting
  - [ ] Refine session history UI
  - [ ] Add pull-to-refresh on history screen
  - [ ] Improve error messages (user-friendly)

- [ ] **Day 2: Performance Optimization (4-6 hours)**
  - [ ] Optimize frame compression before upload
  - [ ] Add frame upload retry logic
  - [ ] Implement request timeout handling
  - [ ] Cache session results locally
  - [ ] Optimize skeleton rendering performance
  - [ ] Profile and fix any slow operations

- [ ] **Day 3: Error Handling & Edge Cases (3-4 hours)**
  - [ ] Handle network failures gracefully
  - [ ] Add offline mode detection
  - [ ] Handle ML service failures (fallback to basic feedback)
  - [ ] Add validation for frame quality
  - [ ] Test with poor lighting conditions
  - [ ] Test with partial body visibility

- [ ] **Day 4: Testing & Bug Fixes (3-4 hours)**
  - [ ] Comprehensive testing on physical iPhone
  - [ ] Test with various exercise speeds
  - [ ] Test with different body types/sizes
  - [ ] Fix any critical bugs found
  - [ ] Update documentation
  - [ ] Prepare demo video

**Deliverables:**
- ✅ Polished, production-ready mobile app
- ✅ Robust error handling
- ✅ Optimized performance
- ✅ Comprehensive testing completed

**Success Criteria:**
- App feels responsive (< 3 second load times)
- Error messages are clear and actionable
- Works reliably on poor network connections
- Handles edge cases gracefully

---

### Phase 5: Therapist Portal (Week 6)
**Goal**: Build basic therapist web interface

**Estimated Time**: 4-5 days

#### Tasks
- [ ] **Day 1-2: Portal Setup & Authentication (6-8 hours)**
  - [ ] Create Next.js web app
  - [ ] Implement therapist login
  - [ ] Set up Apollo Client for GraphQL
  - [ ] Create basic layout and navigation
  - [ ] Deploy to Vercel

- [ ] **Day 3: Patient List & Session View (4-6 hours)**
  - [ ] Display list of patients
  - [ ] Show patient session history
  - [ ] Display session details (reps, score, feedback)
  - [ ] Add date filtering
  - [ ] Basic styling with Tailwind CSS

- [ ] **Day 4: Session Analysis View (4-6 hours)**
  - [ ] Display skeleton overlays on frames
  - [ ] Show per-rep breakdown
  - [ ] Display trends and recommendations
  - [ ] Add notes/comments feature (optional)
  - [ ] Export session report (PDF - optional)

- [ ] **Day 5: Polish & Testing (3-4 hours)**
  - [ ] Responsive design for tablets
  - [ ] Add loading states
  - [ ] Error handling
  - [ ] Test with real therapist
  - [ ] Gather feedback and iterate

**Deliverables:**
- ✅ Therapist web portal deployed
- ✅ View patient sessions
- ✅ Analyze form with visual aids
- ✅ Basic patient management

---

### Phase 6: Pilot Validation (Weeks 7-8)
**Goal**: Validate with real users and gather feedback

#### Week 7 Tasks
- [x] Deploy to production environment (backend already on Render with PostgreSQL)
- [ ] Onboard 2-3 pilot therapists
- [ ] Onboard 5-10 pilot patients
- [ ] Conduct user testing sessions
- [ ] Collect usage data and feedback
- [ ] Monitor performance and error rates
- [ ] Track key metrics (completion rate, feedback quality)

#### Week 8 Tasks
- [ ] Analyze pilot results and user feedback
- [ ] Document lessons learned and key insights
- [ ] Identify critical improvements for next iteration
- [ ] Plan next iteration features (more exercises, ML improvements)
- [ ] Prepare investor/partner demos
- [ ] Create pitch deck with real usage data
- [ ] Plan roadmap for next 3-6 months

---

## 5. MVP Success Metrics

### 5.1 Technical Metrics
- **Pose Detection Accuracy**: >90% keypoint detection rate (MediaPipe confidence)
- **Form Evaluation Consistency**: <10% variance in scoring across similar reps
- **Frame Capture Performance**: Consistent 5 FPS capture rate
- **Upload Success Rate**: >95% successful frame uploads
- **Analysis Speed**: <5 seconds for 50-frame session analysis
- **App Performance**: <3 second load time, smooth 60 FPS UI

### 5.2 User Experience Metrics
- **Therapist Satisfaction**: >7/10 rating for feedback quality
- **Patient Engagement**: >80% completion rate for assigned exercises
- **Usability**: <5 minutes to complete first exercise session
- **Feedback Relevance**: >70% of feedback rated as helpful

### 5.3 Business Validation Metrics
- **Market Interest**: >5 therapists willing to pay for full version
- **Value Demonstration**: Clear ROI for therapy practices
- **Scalability Potential**: Architecture supports 100+ concurrent users
- **Technical Feasibility**: Core AI functionality proven viable

---

## 6. MVP Risk Mitigation

### 6.1 Technical Risks
- **Pose Detection Accuracy**: Start with simple exercises, validate with ground truth data
- **Performance Issues**: Optimize for target devices, implement fallbacks
- **Data Sync Problems**: Implement offline mode with sync retry logic
- **Cross-platform Compatibility**: Focus on iOS first, Android as secondary

### 6.2 Market Risks
- **User Adoption**: Start with friendly therapists, gather feedback early
- **Competition**: Focus on unique AI-powered feedback differentiation
- **Regulatory Concerns**: Avoid medical claims, position as fitness tool
- **Technical Complexity**: Keep MVP simple, avoid over-engineering

---

## 7. Post-MVP Roadmap

### 7.1 Immediate Next Steps (Months 2-3)
- Add 2-3 more exercise types (lunges, shoulder raises)
- Implement basic ML model for form evaluation
- Add real-time therapist monitoring
- Improve UI/UX based on feedback

### 7.2 Short-term Expansion (Months 4-6)
- **HIPAA compliance implementation** (See `HIPAA-Privacy-Plan.md`)
  - Image de-identification (face blurring)
  - Metadata removal
  - Privacy policy updates
  - Security audit
- Payment processing integration
- Mobile app store deployment
- Advanced analytics dashboard

### 7.3 Medium-term Growth (Months 7-12)
- Multiple exercise categories
- Advanced ML capabilities
- Enterprise features
- API for third-party integrations

---

## 8. Resource Requirements

### 8.1 Development Team
- **1 Full-stack Developer** (you) - 40 hours/week
- **1 UI/UX Designer** (part-time) - 10 hours/week
- **1 Physical Therapy Consultant** (part-time) - 5 hours/week

### 8.2 Infrastructure Costs (Updated Oct 2025)
- **Node.js Backend (Render)**: $7-25/month (Starter to Standard)
- **Python ML Service (Render)**: $7-25/month (Starter to Standard)
- **PostgreSQL Database (Render)**: $0-7/month (Free to Starter)
- **S3 Storage (Phase 2)**: $5-15/month (for frame storage)
- **Total Monthly (MVP)**: $14-50/month
- **Total Monthly (Production)**: $25-75/month

### 8.3 External Services
- **MediaPipe**: $0/month (Free, open source)
- **GraphQL Playground**: $0/month (Free)
- **GPT-4 Vision (Optional)**: $100-250/month (1000 sessions @ $0.01-0.03 per session)
- **Basic Analytics**: $0/month (Free tier sufficient)

---

## 9. MVP Validation Strategy

### 9.1 User Testing Approach
- **Internal Testing**: Friends, family, colleagues
- **Therapist Testing**: 2-3 friendly physical therapists
- **Patient Testing**: 5-10 volunteer patients
- **Iterative Feedback**: Weekly feedback sessions

### 9.2 Success Criteria
- **Technical**: All core features working reliably
- **User Experience**: Positive feedback from test users
- **Market Validation**: Interest from potential customers
- **Scalability**: Architecture supports growth

---

## 10. Conclusion

This MVP approach focuses on proving the core value proposition while maintaining technical feasibility and market readiness. By limiting scope to essential features and validating with real users, we can build a solid foundation for future growth while demonstrating market potential.

The key is to **start simple, validate early, and iterate quickly** based on real user feedback rather than assumptions about what the market needs.

---

**Author:** Matthew Nelson  
**Version:** v1.0 – MVP Development Strategy  
**Date:** October 2025  
**Status:** Active Development Plan
