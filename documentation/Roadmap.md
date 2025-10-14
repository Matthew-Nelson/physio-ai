# Physio AI Development Roadmap

## Phase 1 – Environment Setup (Week 1–2)

**Goals:** Get all development tools running locally and ready to iterate.

### Checklist:
- [ ] Install Node.js (v18+) and Yarn or npm
- [ ] Set up a monorepo (using Nx, Turborepo, or a simple folder structure):
  ```
  /mobile-app
  /web-portal
  /backend
  ```
- [ ] Install React Native CLI and Expo CLI
  - Docs: https://docs.expo.dev/get-started/installation/
- [ ] Create a new Expo React Native app
  ```bash
  npx create-expo-app@latest physio-ai
  ```
- [ ] Run the app in the iOS simulator (Xcode required) or Expo Go app
- [ ] Initialize GitHub repo and connect to CI/CD (GitHub Actions)
- [ ] Set up a GraphQL playground using Apollo Server locally
  - Docs: https://www.apollographql.com/docs/apollo-server/getting-started/
- [ ] Plan your schema: User, Therapist, Exercise, Session

### Learn:
- React Native basics: https://reactnative.dev/docs/getting-started
- Expo camera setup: https://docs.expo.dev/versions/latest/sdk/camera/
- Apollo Client setup in React Native

---

## Phase 2 – Pose Detection Prototype (Week 2–3)

**Goals:** Display real-time skeleton overlay and collect joint data.

### Checklist:
- [ ] Integrate MediaPipe Pose (via TensorFlow.js or React Native wrapper)
  - Docs: https://developers.google.com/mediapipe/solutions/vision/pose
- [ ] Display the camera feed and overlay detected skeleton joints
- [ ] Extract 2D keypoints (x, y) for each major joint
- [ ] Store joint data locally (in memory or AsyncStorage)
- [ ] Test with sample movements (e.g., squats, shoulder raises)

### Learn:
- TensorFlow.js Pose model: https://github.com/tensorflow/tfjs-models/tree/master/pose-detection
- Canvas overlays in React Native (for skeleton visualization)

---

## Phase 3 – Heuristic Form Evaluation (Week 3–4)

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
