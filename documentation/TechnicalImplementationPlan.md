# ⚙️ AI Physical Therapy App – Technical Implementation Plan

## 1. Project Summary

This is a **React Native + GraphQL** application for **physical therapists** to assign exercises and for **patients** to perform exercises with **real-time form feedback**.

- **Frontend (Mobile):** React Native app for patients (iOS first, Android later)
- **Frontend (Web):** React web app for therapists
- **Backend:** Node.js + GraphQL (Apollo Server) hosted on AWS
- **AI / Computer Vision:** MediaPipe or TensorFlow.js for local pose estimation
- **Storage:** DynamoDB or Supabase (optional PostgreSQL)
- **Auth:** AWS Cognito or Auth0
- **Hosting:** AWS Amplify (for mobile backend + web dashboard)
- **Payments:** Stripe for SaaS billing

---

## 2. Architecture Overview

### React Native App (Patients)

- Pose Estimation (MediaPipe)
- Heuristic Form Evaluation
- Exercise Display & Rep Counter
- GraphQL Client (Apollo)

### React Web Portal (Therapists)

- Exercise Assignment UI
- Patient Management Dashboard
- Reports & Analytics
- GraphQL Client (Apollo)

### Backend (Node.js)

- Apollo Server (GraphQL)
- DynamoDB (exercise + user data)
- AWS S3 (video and file storage)
- Cognito (auth)
- Lambda (microservices)
- Stripe Integration

### AI Layer

- MediaPipe Pose Estimation (on-device)
- Pose-to-Joint-Angle Converter
- Heuristic Evaluator (per-exercise rules)
- Metrics Uploader (to backend)

---

## 3. Core Directories and Files

### Root Structure

- `/mobile-app/` – React Native app
- `/web-portal/` – React web dashboard
- `/backend/` – Node.js GraphQL API
- `/shared/` – Shared types, constants, GraphQL fragments
- `README.md`

### Mobile App Directory

- `App.tsx`
- `/src/components`
- `/src/screens`
  - `LoginScreen.tsx`
  - `ExerciseScreen.tsx`
  - `ResultsScreen.tsx`
- `/src/hooks`
  - `usePoseDetection.ts`
  - `useFormFeedback.ts`
  - `useRepCounter.ts`
- `/src/graphql`
  - `queries.ts`
  - `mutations.ts`
- `/src/services`
  - `api.ts` (Apollo Client config)
  - `auth.ts`
- `/src/utils`
  - `angles.ts`
  - `poseRules.ts`
  - `constants.ts`

---

## 4. Key Libraries and Dependencies

### React Native App

- `react-native` / `expo`
- `@tensorflow/tfjs` or `@mediapipe/pose`
- `expo-camera`
- `react-native-reanimated`
- `@apollo/client`
- `graphql`
- `aws-amplify` (auth + storage)
- `react-navigation`
- `expo-sensors` (optional)

### Backend

- `apollo-server-lambda`
- `graphql`
- `aws-sdk`
- `dynamodb-toolbox`
- `jsonwebtoken`
- `bcryptjs`
- `stripe`
- `uuid`

### Web Portal

- `react` / `vite`
- `@apollo/client`
- `graphql`
- `chakra-ui` or `mui`
- `recharts`
- `aws-amplify` (auth)
- `react-router-dom`

---

## 5. GraphQL API Schema (Draft v1)

```graphql
type User {
  id: ID!
  role: UserRole! # THERAPIST or PATIENT
  name: String!
  email: String!
  clinicId: ID
  assignedExercises: [ExerciseAssignment]
}

type Exercise {
  id: ID!
  name: String!
  description: String
  demoVideoUrl: String
  idealAngles: [JointAngleRange]
}

type ExerciseAssignment {
  id: ID!
  patientId: ID!
  exerciseId: ID!
  sets: Int!
  reps: Int!
  assignedAt: String!
  completedSessions: [ExerciseSession]
}

type ExerciseSession {
  id: ID!
  exerciseId: ID!
  patientId: ID!
  performedAt: String!
  repCount: Int!
  averageFormScore: Float!
  jointMetrics: [JointMetric]
}

type JointAngleRange {
  joint: String!
  min: Float!
  max: Float!
}

type JointMetric {
  joint: String!
  angle: Float!
  timestamp: Float!
}

enum UserRole {
  THERAPIST
  PATIENT
}

type Query {
  me: User
  exercises: [Exercise]
  patients: [User]
  sessions(patientId: ID!): [ExerciseSession]
}

type Mutation {
  createExerciseAssignment(
    patientId: ID!
    exerciseId: ID!
    sets: Int!
    reps: Int!
  ): ExerciseAssignment
  logExerciseSession(input: LogSessionInput!): ExerciseSession
  updateExercise(exerciseId: ID!, input: ExerciseInput!): Exercise
}

input LogSessionInput {
  exerciseId: ID!
  repCount: Int!
  averageFormScore: Float!
  jointMetrics: [JointMetricInput!]
}

input JointMetricInput {
  joint: String!
  angle: Float!
  timestamp: Float!
}

input ExerciseInput {
  name: String
  description: String
  idealAngles: [JointAngleRangeInput!]
}

input JointAngleRangeInput {
  joint: String!
  min: Float!
  max: Float!
}
```

---

## 6. Local Pose Estimation Workflow

1. Access camera feed using `expo-camera`.
2. Run MediaPipe Pose detection every N frames.
3. Extract 2D keypoints `(x, y)` for major joints.
4. Compute joint angles via `angles.ts`.
5. Compare angles to stored ideal ranges in `poseRules.ts`.
6. Generate feedback (examples):
   - "Go deeper in your squat"
   - "Keep your knees behind your toes"
7. Log session metrics:
   - Total reps
   - Average form score
   - Duration

---

## 7. Example Heuristic Rule Definition

```ts
// poseRules.ts
export const squatRules = {
  kneeAngle: { min: 80, max: 100 },
  hipAngle: { min: 70, max: 110 },
  torsoLean: { max: 20 }, // degrees from vertical
};
```

---

## 8. Example Local Evaluation Function

```ts
// useFormFeedback.ts
export function evaluateForm(jointAngles) {
  const feedback = [];

  if (jointAngles.kneeAngle < 80) feedback.push("Go deeper into the squat.");

  if (jointAngles.torsoLean > 20) feedback.push("Keep your back more upright.");

  const score = Math.max(
    0,
    100 -
      Math.abs(90 - jointAngles.kneeAngle) -
      Math.abs(90 - jointAngles.hipAngle)
  );

  return { feedback, score };
}
```

---

## 9. Security and Privacy Guidelines

- Do not upload raw video or identifiable body images.
- Only send joint metrics (angles, counts, anonymized keypoints).
- Use HTTPS for all API requests.
- Implement JWT auth and AWS Cognito for session control.
- Ensure database encryption at rest (AWS KMS).
- Store minimal PHI data (avoid DOB, address, etc.).

---

## 10. Development Roadmap (Technical)

| Phase | Goal                     | Key Tasks                                                        |
| ----- | ------------------------ | ---------------------------------------------------------------- |
| 1     | Environment Setup        | Scaffold mobile, backend, web projects; setup AWS, Auth, GraphQL |
| 2     | Pose Detection Prototype | Integrate MediaPipe; display skeleton overlay                    |
| 3     | Form Scoring System      | Implement heuristic evaluation; add sample rules                 |
| 4     | API & Sync               | Connect to GraphQL backend; log sessions                         |
| 5     | Therapist Portal         | Build web dashboard; assign/view exercises                       |
| 6     | Payments & Auth          | Add Stripe and Cognito; restrict therapist features              |
| 7     | Beta Testing             | Test with pilot clinics; collect feedback                        |
| 8     | ML Upgrade (Optional)    |                                                                  |

---

## 11. Testing Strategy

- Unit Testing: Jest for functions (pose rules, form scoring)
- Integration Testing: GraphQL resolver tests via Apollo
- UI Testing: React Native Testing Library, Cypress for web 
- Device Testing: iPhone 12/13 simulators, physical device tests for camera FPS

---

## 12. Deployment Plan

- Frontend (Web): Deploy via Vercel or AWS Amplify
- Mobile App: TestFlight (iOS), later Google Play
- Backend: AWS Lambda (GraphQL API) + DynamoDB Storage: S3 buckets with restrictive CORS
- CI/CD: GitHub Actions → Build → Test → Deploy pipeline

---

## 13. Next Steps

1. Initialize monorepo (mobile-app, web-portal, backend).
2. Configure Apollo Server and GraphQL schema.
3. Prototype pose estimation overlay (React Native).
4. Create 1–2 example exercises (e.g., Squat, Shoulder Raise).
5. Build GraphQL connection and rep logging.
6. Deploy minimal therapist dashboard (exercise assignment).
7. Prepare TestFlight beta for clinic testing.

---

**Author:** Matthew Nelson  
**Version:** v1.0 Technical Blueprint  
**Date:** October 2025