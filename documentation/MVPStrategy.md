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
- **Exercise-Specific Camera Angles**: Front camera (selfie mode) for user convenience
- **Camera Setup Guidance**: Visual instructions for proper camera placement
- **Keyframe Capture**: Record exercise frames during set (2 FPS)
- **Batch Analysis**: Server-side pose detection and form evaluation after set completion
- **Comprehensive Feedback**: Detailed per-rep analysis with trend detection
- **Rep Counting**: Manual counting (automatic detection in backend analysis)
- **Session Logging**: Store frames, analysis results, and session metadata
- **Therapist Portal**: Simple web interface for viewing patient sessions
- **Basic Authentication**: Simple login system for therapists and patients

**⚠️ ARCHITECTURE CHANGE (Oct 13, 2025)**: Pivoted from real-time on-device analysis to batch server-side analysis. See `ArchitecturePivot-BatchAnalysis.md` for full rationale.

#### Technical Stack (Simplified)
- **Mobile**: React Native with Expo (iOS focus initially)
- **Backend**: Apollo Server with GraphQL + Python ML Service
- **Database**: PostgreSQL (cloud) + S3 for frame storage
- **Pose Detection**: MediaPipe or MoveNet (server-side Python/TensorFlow)
- **Hosting**: Vercel (web) + Render (backend) + AWS Lambda (ML processing)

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

### Phase 1: Foundation (Weeks 1-2) ✅ COMPLETE
**Goal**: Get basic infrastructure running

#### Week 1 Tasks ✅ COMPLETE
- [x] Set up GraphQL backend with basic schema
- [x] Create simple authentication system
- [x] Create basic React Native app structure
- [x] Set up database (PostgreSQL)
- [x] Deploy backend to cloud platform
- [x] Connect mobile app to production GraphQL backend

**Status**: All Week 1 infrastructure is deployed and operational on Render.

#### Week 2 Tasks
- [ ] Integrate MediaPipe pose detection library
- [ ] Display camera feed with skeleton overlay
- [ ] Implement basic joint angle calculation
- [ ] Test pose detection accuracy on target devices
- [ ] Integrate session logging in mobile app (backend already ready)

**Note**: Mobile-to-backend connection is already established. Session logging backend is implemented and ready for frontend integration.

### Phase 2: Core Functionality (Weeks 3-4)
**Goal**: Implement exercise evaluation and feedback

#### Week 3 Tasks
- [ ] Implement squat-specific form rules
- [ ] Create heuristic evaluation system
- [ ] Add real-time feedback display
- [ ] Implement rep counting logic
- [ ] Test form evaluation accuracy

#### Week 4 Tasks
- [ ] Test end-to-end data flow (patient exercise → backend → storage)
- [ ] Add session history and progress tracking
- [ ] Improve mobile app UI/UX
- [ ] Implement basic error handling and loading states
- [ ] Performance optimization for pose detection

### Phase 3: Polish & Therapist Tools (Weeks 5-6)
**Goal**: Refine experience and build therapist-facing features

#### Week 5 Tasks
- [ ] Create basic therapist web portal (view patient sessions)
- [ ] Enhance therapist portal interface
- [ ] Add patient progress visualization
- [ ] Implement therapist assignment of exercises
- [ ] Conduct internal testing with team

#### Week 6 Tasks
- [ ] Gather feedback from test users
- [ ] Fix critical bugs and issues
- [ ] Add comprehensive error handling
- [ ] Performance tuning and optimization
- [ ] Prepare for pilot testing (documentation, onboarding)

### Phase 4: Pilot Validation (Weeks 7-8)
**Goal**: Validate with real users and gather feedback

#### Week 7 Tasks
- [x] Deploy to production environment (backend already on Render with PostgreSQL)
- [ ] Onboard pilot therapists
- [ ] Conduct user testing sessions
- [ ] Collect usage data and feedback
- [ ] Monitor performance and error rates

#### Week 8 Tasks
- [ ] Analyze pilot results and user feedback
- [ ] Document lessons learned and key insights
- [ ] Identify critical improvements for next iteration
- [ ] Plan next iteration features (ML upgrade path)
- [ ] Prepare investor/partner demos

---

## 5. MVP Success Metrics

### 5.1 Technical Metrics
- **Pose Detection Accuracy**: >90% joint detection rate
- **Form Evaluation Consistency**: <10% variance in scoring
- **App Performance**: <3 second load time, 15+ FPS pose detection
- **Data Sync Reliability**: >99% successful session uploads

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

### 8.2 Infrastructure Costs
- **Backend Hosting**: $20-50/month
- **Database**: $10-30/month
- **CDN/Storage**: $5-15/month
- **Total Monthly**: $35-95/month

### 8.3 External Services
- **MediaPipe**: Free (Google)
- **GraphQL Playground**: Free
- **Basic Analytics**: Free tier sufficient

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
