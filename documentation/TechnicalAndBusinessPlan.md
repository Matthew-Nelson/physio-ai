# 🧠 AI-Powered Physical Therapy App (MVP/POC)

## 1. Overview

**Concept:**  
A mobile and web application for **physical therapists** to assign exercises to patients.  
Patients perform exercises while the app uses **AI-powered motion analysis** to:

- Count reps and sets
- Detect improper form via computer vision
- Give **real-time corrective feedback**
- Log progress and share results with therapists

**Primary Market:** B2B – Clinics, physical therapy offices, rehab centers  
**Phase 1 Goal:** Build a functional MVP that demonstrates local posture recognition and form evaluation with therapist dashboard integration.

---

## 2. Core Features (MVP)

### For Therapists (Web Portal)

- Create, assign, and manage patient exercise programs
- Upload exercise demo videos and form guidelines
- Review progress and reports from patient sessions
- Adjust prescriptions and provide feedback

### For Patients (Mobile App)

- Log in and view assigned exercises
- Watch demonstration videos
- Perform exercises with real-time posture feedback
- Rep counting and set tracking
- Sync data to therapist dashboard

### AI/Computer Vision

- Local inference using **TensorFlow.js or MediaPipe** (pose estimation)
- Extract joint coordinates and angles
- Compare angles to ideal reference models
- Detect range-of-motion and form errors
- Feedback generated via heuristic rules (Phase 1)
- Optionally upload derived metrics (not raw video) to the cloud for analysis or audit

---

## 3. Architecture Overview

- React Native (Mobile App)
- Local Pose Estimation (MediaPipe / TF.js)
- Joint Data + Metrics
- GraphQL API (Apollo Server)
- AWS (AppSync / Lambda / DynamoDB / S3)
- React Web Portal for Therapists

---

## 4. Tech Stack

| Layer                 | Technology                            | Description                                 |
| --------------------- | ------------------------------------- | ------------------------------------------- |
| **Frontend (Mobile)** | React Native (Expo or CLI)            | Cross-platform app starting with iOS        |
| **Frontend (Web)**    | React + TypeScript                    | Therapist dashboard                         |
| **AI / CV Layer**     | TensorFlow.js + MediaPipe             | Pose estimation and joint detection locally |
| **Backend**           | Node.js + GraphQL (Apollo Server)     | API for user, exercise, and report data     |
| **Database**          | DynamoDB (or PostgreSQL via Supabase) | Store structured user and exercise data     |
| **Auth**              | AWS Cognito / Auth0                   | Secure login for therapists & patients      |
| **Storage**           | AWS S3                                | For demo videos and metadata                |
| **Deployment**        | AWS Amplify / Vercel                  | Fast and cost-effective deployment          |
| **Analytics**         | Mixpanel / Amplitude                  | Track engagement and exercise compliance    |

---

## 5. Data Flow Summary

1. Therapist assigns exercise via web portal → stored in backend.
2. Patient opens mobile app → retrieves assigned exercise list via GraphQL.
3. Patient performs exercise:
   - Camera captures pose (MediaPipe → JSON of keypoints)
   - Local script evaluates form (rule-based)
   - Results stored in backend (reps, form score, etc.)
4. Therapist can view results and adherence data in web dashboard.

---

## 6. Phase 1 (MVP) Roadmap

| Phase        | Goal                              | Deliverables                                                             |
| ------------ | --------------------------------- | ------------------------------------------------------------------------ |
| **Phase 1A** | Local Pose Estimation             | Implement MediaPipe pose model in React Native, display skeleton overlay |
| **Phase 1B** | Rep Counting + Basic Form Scoring | Heuristic angle checks (e.g., squat depth, knee alignment)               |
| **Phase 1C** | Therapist Portal                  | Web interface to assign exercises, view logs                             |
| **Phase 1D** | Secure Cloud Sync                 | Store joint metrics and session summaries (no video uploads)             |
| **Phase 1E** | Basic Subscription Model          | Stripe integration for clinics                                           |

---

## 7. Potential Future Features (Post-MVP)

- Upgrade to ML-based form evaluation (Option B)
- Real-time audio/voice feedback
- Personalized training plans generated via AI
- Integration with Apple Health / Google Fit
- 3D motion estimation via multi-angle setup
- Clinic analytics dashboard (aggregate patient data)
- Telehealth video sessions with AI feedback

---

## 8. Business Model

### Market

- Physical therapists, clinics, and sports rehabilitation centers
- Initially target **small to medium-sized private practices**

### Pricing (B2B SaaS Model)

| Tier           | Description                       | Monthly Cost   |
| -------------- | --------------------------------- | -------------- |
| **Free Trial** | 1 therapist, 3 patients           | $0             |
| **Pro**        | 5 therapists, 50 patients         | $99 / month    |
| **Clinic**     | 25 therapists, unlimited patients | $499 / month   |
| **Enterprise** | Custom integrations               | Custom pricing |

### Competitive Advantage

- Real-time AI feedback without needing cloud inference
- HIPAA-compliant data storage and processing
- Therapist-focused workflow integration

---

## 9. Technical Considerations

- **HIPAA compliance:** Ensure minimal identifiable patient data is stored. Only transmit keypoints/joint metrics.
- **Performance:** Run pose detection at ≤15 FPS for low-end devices.
- **Privacy:** Offer option for fully local inference without cloud sync.
- **Offline Mode:** Allow patients to perform exercises without an internet connection.

---

## 10. Estimated Costs (MVP Stage)

| Item                    | Monthly Cost (Estimate) |
| ----------------------- | ----------------------- |
| AWS (API, DB, Storage)  | $25–$75                 |
| Auth0 / Cognito         | Free–$25                |
| MediaPipe (local)       | Free                    |
| Stripe (billing)        | % fee per transaction   |
| Domain + SSL            | $15                     |
| Apple Developer Account | $99/year                |
| **Total (MVP)**         | **≈ $50–$100/month**    |

---

## 11. Milestones

1. ✅ MVP Architecture Plan (You are here)
2. 🔧 Prototype Pose Estimation in React Native
3. 🧪 Validate Rule-Based Feedback Accuracy
4. 🚀 Launch Beta with 2–3 Partner Clinics
5. 💰 Introduce Subscription Model
6. 🤖 Begin ML-Based Upgrade (Option B)

---

## 12. Summary

This project leverages **computer vision, AI, and React Native** to create a transformative tool for physical therapy professionals.  
The MVP focuses on local inference and therapist-driven exercise management — balancing technical feasibility, privacy, and clinical value.

**Long-term vision:**  
Build a scalable, HIPAA-compliant, AI-powered rehab platform that integrates seamlessly into existing clinical workflows and enhances patient outcomes through intelligent motion analysis.

---

**Author:** Matthew Nelson  
**Version:** v1.0 – AI Healthcare Startup Foundation Document  
**Date:** October 2025