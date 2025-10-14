# Physio AI Development Roadmap

**Last Updated:** October 14, 2025  
**Status:** Phase 1 Complete, Phase 2 In Progress  
**Architecture:** Batch server-side analysis with MediaPipe

> **📝 Note:** This roadmap has been updated to reflect the architectural pivot from real-time client-side analysis to batch server-side analysis. See `ArchitecturePivot-BatchAnalysis.md` and `MLBackendStrategy.md` for details.

---

## ✅ Phase 1 – Foundation & Camera Integration (COMPLETE)

**Duration:** 2 weeks (Oct 1-14, 2025)  
**Status:** ✅ 100% Complete

**Goals:** Get infrastructure running and camera capture working.

### Completed:
- [x] Set up Nx monorepo with mobile-app and backend
- [x] Install Node.js, React Native, and Expo
- [x] Create Expo React Native app
- [x] Run app on iOS simulator and physical iPhone
- [x] Initialize GitHub repo (github.com/Matthew-Nelson/physio-ai)
- [x] Set up GraphQL backend with Apollo Server
- [x] Deploy backend to Render with PostgreSQL
- [x] Implement authentication (login/logout)
- [x] Create GraphQL schema (User, Exercise, ExerciseSession)
- [x] Implement camera capture at 5 FPS
- [x] Add recording indicators and frame counter
- [x] Create test recording service for simulator
- [x] Implement session logging (metadata)
- [x] Add session history and summary screens
- [x] Establish iOS deployment workflow via Xcode

### Key Achievements:
- ✅ Production backend live on Render
- ✅ PostgreSQL database operational
- ✅ Mobile app capturing frames on physical iPhone
- ✅ Authentication working end-to-end
- ✅ Session metadata saving to production database

---

## 🔄 Phase 2 – ML Integration & Frame Upload (Week 3)

**Duration:** 3-4 days (Oct 15-18, 2025)  
**Status:** 🔄 In Progress (0% complete)

**Goals:** Set up Python ML service and implement frame upload pipeline.

### Checklist:
- [ ] **Python ML Service Setup**
  - [ ] Create `apps/ml-service` directory
  - [ ] Install FastAPI, MediaPipe, OpenCV, NumPy
  - [ ] Implement `/analyze` endpoint
  - [ ] Add MediaPipe pose detection (33 keypoints)
  - [ ] Calculate joint angles (knee, hip, back)
  - [ ] Test locally with sample images

- [ ] **Backend Integration**
  - [ ] Update GraphQL schema to accept frames
  - [ ] Add `FrameInput` type (base64Data, width, height, timestamp)
  - [ ] Update `logSession` resolver to call Python service
  - [ ] Add error handling for ML service failures
  - [ ] Update database schema for pose data
  - [ ] Test Node.js → Python communication

- [ ] **Mobile App Frame Upload**
  - [ ] Install `expo-file-system` in mobile-app
  - [ ] Convert captured frames to base64
  - [ ] Update `LOG_SESSION` mutation to include frames
  - [ ] Add loading state during upload/analysis
  - [ ] Test with 50-frame upload (~2-5 MB)
  - [ ] Optimize payload size

- [ ] **Deployment & Testing**
  - [ ] Deploy Python ML service to Render
  - [ ] Test end-to-end flow on physical iPhone
  - [ ] Verify pose data storage
  - [ ] Performance optimization

### Key Deliverables:
- ✅ Python ML service running on Render
- ✅ Frames uploading from mobile app
- ✅ MediaPipe analyzing poses (>90% confidence)
- ✅ Pose data stored in database

### Resources:
- MediaPipe Pose: https://developers.google.com/mediapipe/solutions/vision/pose_landmarker
- FastAPI: https://fastapi.tiangolo.com/
- Render Python Deployment: https://render.com/docs/deploy-fastapi

---

## Phase 3 – Form Analysis & Results Display (Week 4)

**Goals:** Turn keypoint data into useful form feedback.

### Checklist:
- [ ] Write `angles.ts` utility for computing joint angles
- [ ] Define `poseRules.ts` for exercises (e.g., squats, lunges)
- [ ] Implement `useFormFeedback()` to compare angles → feedback
- [ ] Display feedback in-app (e.g., toast or banner)
- [ ] Add rep counting and form score logic
- [ ] Save metrics locally

### Learn:
- Trigonometry basics for joint angles (atan2)
- React Native hooks and state management (you already know React!)

---

## Phase 4 – Backend & GraphQL Integration (Week 5–6)

**Goals:** Store session data, connect therapists to patients.

### Checklist:
- [ ] Deploy GraphQL API (Apollo Server on AWS Lambda)
  - Docs: https://docs.aws.amazon.com/lambda/latest/dg/welcome.html
- [ ] Use AWS Amplify or AppSync for simplified backend setup
- [ ] Define schemas for:
  ```graphql
  type User
  type Therapist
  type Exercise
  type Session {
    id: ID!
    userId: ID!
    exercise: Exercise!
    feedback: [String!]
    score: Int
    createdAt: DateTime
  }
  ```
- [ ] Store data in DynamoDB
- [ ] Connect React Native app → GraphQL API via Apollo Client
- [ ] Test mutation for saving session metrics

### Learn:
- AWS Amplify GraphQL setup: https://docs.amplify.aws/javascript/build-a-backend/graphqlapi/connect-to-api/
- Authentication with AWS Cognito

---

## Phase 5 – Therapist Web Portal (Week 6–8)

**Goals:** Build simple web dashboard for assigning and reviewing exercises.

### Checklist:
- [ ] Create new React + Vite web app
- [ ] Connect to the same GraphQL API
- [ ] Therapist login (AWS Cognito)
- [ ] Exercise assignment view
- [ ] Patient progress dashboard
- [ ] Simple analytics (form scores over time)

### Learn:
- React + Apollo Client setup
- GraphQL queries and subscriptions

---

## Phase 6 – MVP Release (Week 8–10)

**Goals:** Prepare for first pilot clinic or small therapist group.

### Checklist:
- [ ] Polish UX in React Native app
- [ ] Add exercise completion tracking
- [ ] Enable data sync between mobile and web
- [ ] Deploy backend (AWS)
- [ ] Deploy web portal (Vercel or AWS Amplify)
- [ ] Publish app to TestFlight
  - Docs: https://developer.apple.com/testflight/
- [ ] Conduct internal pilot testing

---

## Phase 7 – Privacy & HIPAA Compliance (Week 9-12)

**Goals:** Implement image de-identification and prepare for production launch.

**⚠️ IMPORTANT:** Must be completed before public launch or healthcare partnerships.

### Checklist:
- [ ] **Image De-identification** (See `HIPAA-Privacy-Plan.md`)
  - [ ] Integrate face detection library (expo-face-detector or ML Kit)
  - [ ] Implement face blurring/removal algorithm
  - [ ] Test on various skin tones, lighting conditions
  - [ ] Ensure pose detection still works with blurred faces
  - [ ] Performance testing (<500ms per frame)
- [ ] **Metadata Removal**
  - [ ] Strip EXIF data (GPS, timestamps, device info)
  - [ ] Remove any identifying information from uploads
  - [ ] Verify metadata fully removed
- [ ] **Local Storage**
  - [ ] Implement secure local storage for original frames
  - [ ] Show non-blurred frames in results (locally only)
  - [ ] Add data cleanup policies
- [ ] **Feature Flags**
  - [ ] Add de-identification toggle for gradual rollout
  - [ ] Test with beta users before full deployment
- [ ] **Compliance Documentation**
  - [ ] Update privacy policy
  - [ ] Update terms of service
  - [ ] Add user consent flows
  - [ ] Document data retention policies
- [ ] **Security Audit**
  - [ ] Verify HTTPS/TLS everywhere
  - [ ] Test encryption at rest
  - [ ] Validate access controls
  - [ ] Implement audit logging

### Learn:
- HIPAA De-identification Standards: https://www.hhs.gov/hipaa/for-professionals/privacy/special-topics/de-identification/
- iOS Vision Framework: https://developer.apple.com/documentation/vision
- ML Kit Face Detection: https://developers.google.com/ml-kit/vision/face-detection

---

## Phase 8 – Optional ML Upgrade (Later Phase)

**Goals:** Use stored metrics to train ML model for automatic feedback.

### Checklist:
- [ ] Collect anonymized joint metrics (de-identified!)
- [ ] Train model (TensorFlow / PyTorch)
- [ ] Add cloud inference endpoint
- [ ] Compare ML vs heuristic feedback
