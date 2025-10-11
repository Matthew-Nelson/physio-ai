# ⚙️ AI Physical Therapy App – Upgrade from Heuristic to ML-Based Form Recognition

## 1. Objective

Upgrade the current **Rule-Based / Heuristic form evaluation system** to an **ML-Based Pattern Recognition system** to provide more accurate and scalable exercise feedback while maintaining the existing mobile and web infrastructure.

---

## 2. Current Architecture Recap (Option A)

- **Mobile App (React Native):**

  - Captures camera feed
  - Runs **MediaPipe** for 2D joint detection
  - Computes **joint angles**
  - Evaluates form using **heuristic rules** (`poseRules.ts` + `useFormFeedback.ts`)
  - Sends joint metrics and session data to the backend via **GraphQL**

- **Backend (Node.js + GraphQL):**

  - Stores **joint metrics**, exercises, sessions
  - Manages authentication (Cognito) and storage (DynamoDB + S3)
  - Provides API for **therapist portal**

- **Therapist Web Portal:**
  - Assigns exercises
  - Views patient progress and session metrics

---

## 3. Upgrade Overview

### 3.1 Replacement Target

- Replace `useFormFeedback.ts` and `poseRules.ts` with an **ML inference layer**.
- Optional: keep heuristic as a **fallback** or for **initial scoring comparison**.

### 3.2 Data Flow After Upgrade

1. Mobile app captures joint positions via MediaPipe (as before)
2. Mobile app computes joint angles
3. **ML Evaluator Hook** replaces heuristic:
   - Input: joint angles (optionally augmented with velocities, positions)
   - Output: ML-predicted form score + feedback cues
4. Session metrics including ML form score are uploaded to backend via GraphQL
5. Therapist portal displays ML-predicted form scores and feedback

---

## 4. Mobile App Changes

### 4.1 New Hook: `useMLFormFeedback.ts`

```ts
// useMLFormFeedback.ts
export async function evaluateFormML(jointAngles) {
  // Option A: On-device ML model (TensorFlow Lite / CoreML)
  // Option B: Cloud inference
  const input = preprocessJointMetrics(jointAngles);
  const result = await mlModel.predict(input); // or POST to cloud API
  return {
    feedback: result.feedback, // array of feedback strings
    score: result.score, // normalized 0-100
  };
}
```

### 4.2 Optional: Fallback to Heuristic

```ts
import { evaluateForm } from "./useFormFeedback";
import { evaluateFormML } from "./useMLFormFeedback";

export async function evaluateFormHybrid(jointAngles, useML = true) {
  if (useML) return await evaluateFormML(jointAngles);
  return evaluateForm(jointAngles);
}
```

---

## 5. Backend Changes

### 5.1 Schema Update

Add ML feedback fields to ExerciseSession:

```graphql
type ExerciseSession {
  id: ID!
  exerciseId: ID!
  patientId: ID!
  performedAt: String!
  repCount: Int!
  averageFormScore: Float!
  mlFormScore: Float
  mlFeedback: [String]
  jointMetrics: [JointMetric]
}
```

## 5.2 Optional: ML Inference Endpoint

**Type:** Cloud-based (AWS Lambda / API Gateway)

**Input:**

- Joint metrics (angles, velocities, etc.)

**Output:**

- Predicted form score
- Textual feedback (e.g., “Keep knees behind toes”)

**Integration:**

```graphql
mutation logMLExerciseSession($input: LogSessionInput!) {
  logMLExerciseSession(input: $input) {
    id
    mlFormScore
    mlFeedback
  }
}
```

## 6. ML Model Considerations

**Input Features**

- 2D or 3D joint angles
- Optional temporal features (velocity, acceleration)

**Output**

- Form score (0–100)
- Feedback cues (e.g., “Keep knees behind toes”)

**Model Type**

- Lightweight CNN or RNN/LSTM for time-series joint data
- **On-device inference:** TensorFlow Lite / CoreML
- **Cloud inference:** AWS SageMaker, Vertex AI, or Hugging Face

**Privacy**

- Only joint metrics are sent to the cloud — no raw video is ever transmitted.

---

## 7. Development Roadmap for Upgrade

| Phase | Goal                | Key Tasks                                                          |
| :---- | :------------------ | :----------------------------------------------------------------- |
| **1** | Data Collection     | Gather anonymized joint metrics and session results                |
| **2** | Model Training      | Train ML model on collected metrics with supervised labels         |
| **3** | Mobile Integration  | Replace heuristic hook with `useMLFormFeedback.ts`                 |
| **4** | Backend Integration | Add `mlFormScore` and `mlFeedback` fields; optional cloud endpoint |
| **5** | Testing             | Compare ML vs heuristic results; validate accuracy and consistency |
| **6** | Deployment          | Release updated mobile app and backend API                         |
| **7** | Monitoring          | Track ML feedback accuracy; retrain or update model periodically   |

---

## 8. Benefits of Upgrade

- More accurate, context-aware feedback
- Scales to multiple clinics without manual rule tuning
- Enables data-driven insights into patient progress
- Retains existing privacy-preserving workflow

---

## 9. Notes

- Current joint metrics storage and GraphQL API design already support ML integration.
- Upgrade requires minimal architectural changes — primarily in the evaluator layer.
- A hybrid approach can be maintained to validate ML predictions against heuristic results during beta testing.

---

**Author:** Matthew Nelson  
**Version:** v1.0 – ML Upgrade Blueprint  
**Date:** October 2025
