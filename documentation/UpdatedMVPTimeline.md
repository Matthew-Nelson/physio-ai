# 📅 Updated MVP Timeline (Post-Architecture Pivot)

**Last Updated:** October 14, 2025  
**Status:** Phase 1 Complete, Phase 2 Starting

---

## 🎯 Quick Summary

**Total Time to MVP:** 6 weeks (down from original 8 weeks)  
**Current Progress:** Week 2 complete (33% done)  
**Next Milestone:** Python ML service integration (Week 3)

---

## ✅ Phase 1: Foundation & Camera Integration (COMPLETE)
**Duration:** 2 weeks  
**Status:** ✅ 100% Complete

### Achievements:
- ✅ Node.js + GraphQL backend deployed on Render
- ✅ PostgreSQL database with sessions, users, exercises
- ✅ React Native mobile app with authentication
- ✅ Camera capture at 5 FPS on physical iPhone
- ✅ Test recording service for simulator development
- ✅ Session logging (metadata only)
- ✅ Session history and summary screens
- ✅ iOS deployment workflow established

### Key Decisions Made:
1. **Architecture Pivot:** Real-time → Batch server-side analysis
2. **Frame Rate:** 5 FPS (optimal quality/size tradeoff)
3. **ML Model:** MediaPipe Pose (free, fast, accurate)
4. **Backend:** Node.js + Python microservice (no rewrite)

---

## 🔄 Phase 2: ML Integration & Frame Upload (IN PROGRESS)
**Duration:** 3-4 days (Week 3)  
**Status:** 🔄 0% Complete

### Day 1: Python ML Service Setup (4-6 hours)
- [ ] Create `apps/ml-service` directory
- [ ] Install FastAPI, MediaPipe, OpenCV, NumPy
- [ ] Implement `/analyze` endpoint
- [ ] Add MediaPipe pose detection
- [ ] Test with sample images
- [ ] Calculate angles (knee, hip, back)

### Day 2: Backend Integration (4-6 hours)
- [ ] Update GraphQL schema for frames
- [ ] Add `FrameInput` type (base64Data, width, height, timestamp)
- [ ] Update `logSession` resolver to call Python service
- [ ] Add error handling
- [ ] Update database for pose data
- [ ] Test Node.js → Python communication

### Day 3: Mobile App Frame Upload (4-6 hours)
- [ ] Install `expo-file-system`
- [ ] Convert frames to base64
- [ ] Update `LOG_SESSION` mutation
- [ ] Add loading states
- [ ] Test upload with 50 frames
- [ ] Optimize payload size

### Day 4: End-to-End Testing (3-4 hours)
- [ ] Test complete flow
- [ ] Verify pose data storage
- [ ] Add error handling
- [ ] Test on physical iPhone
- [ ] Deploy Python service to Render

**Deliverables:**
- Python ML service running
- Frames uploading from mobile
- MediaPipe analyzing poses
- Pose data in database

---

## 📊 Phase 3: Form Analysis & Results Display
**Duration:** 3-4 days (Week 4)  
**Status:** ⏳ Not Started

### Day 1: Rule-Based Form Analysis (4-6 hours)
- [ ] Implement squat form rules
- [ ] Define ideal angle ranges
- [ ] Create feedback templates
- [ ] Add per-rep analysis
- [ ] Implement trend detection

### Day 2: Results Screen (4-6 hours)
- [ ] Create `SessionResultsScreen`
- [ ] Display overall score
- [ ] Show rep-by-rep cards
- [ ] Render skeleton overlays
- [ ] Add trends section

### Day 3: Backend Response Enhancement (3-4 hours)
- [ ] Return structured results
- [ ] Include per-rep scores
- [ ] Add key frame indices
- [ ] Return keypoints for skeleton
- [ ] Test payload size

### Day 4: Integration & Polish (3-4 hours)
- [ ] Wire up results screen
- [ ] Add loading states
- [ ] Handle failures
- [ ] Test on iPhone
- [ ] Refine feedback

**Deliverables:**
- Form analysis working
- Results screen complete
- Skeleton overlay rendering
- Actionable feedback

---

## 🎨 Phase 4: Polish & Optimization
**Duration:** 3-4 days (Week 5)  
**Status:** ⏳ Not Started

### Focus Areas:
1. **UX Improvements:** Progress indicators, camera guidance, haptics
2. **Performance:** Frame compression, retry logic, caching
3. **Error Handling:** Network failures, offline mode, edge cases
4. **Testing:** Comprehensive testing on physical device

**Deliverables:**
- Production-ready mobile app
- Robust error handling
- Optimized performance

---

## 🌐 Phase 5: Therapist Portal
**Duration:** 4-5 days (Week 6)  
**Status:** ⏳ Not Started

### Tasks:
1. **Setup:** Next.js app, authentication, deployment
2. **Patient View:** List patients, session history
3. **Analysis View:** Skeleton overlays, rep breakdown
4. **Polish:** Responsive design, testing

**Deliverables:**
- Therapist web portal deployed
- View patient sessions
- Analyze form visually

---

## 🧪 Phase 6: Pilot Validation
**Duration:** 2 weeks (Weeks 7-8)  
**Status:** ⏳ Not Started

### Week 7: User Testing
- Onboard 2-3 therapists
- Onboard 5-10 patients
- Collect usage data
- Monitor performance

### Week 8: Analysis & Planning
- Analyze feedback
- Document insights
- Plan next iteration
- Prepare demos

---

## 📈 Progress Tracking

| Phase | Duration | Status | Completion |
|-------|----------|--------|------------|
| **Phase 1: Foundation** | 2 weeks | ✅ Complete | 100% |
| **Phase 2: ML Integration** | 3-4 days | 🔄 In Progress | 0% |
| **Phase 3: Form Analysis** | 3-4 days | ⏳ Not Started | 0% |
| **Phase 4: Polish** | 3-4 days | ⏳ Not Started | 0% |
| **Phase 5: Therapist Portal** | 4-5 days | ⏳ Not Started | 0% |
| **Phase 6: Pilot** | 2 weeks | ⏳ Not Started | 0% |
| **TOTAL** | **6 weeks** | **33% Complete** | **33%** |

---

## 🎯 Key Milestones

### ✅ Milestone 1: Infrastructure Live (Oct 11, 2025)
- Backend deployed
- Database operational
- Mobile app connecting

### ✅ Milestone 2: Camera Capture Working (Oct 14, 2025)
- 5 FPS frame capture
- Recording on physical iPhone
- Session metadata saving

### 🎯 Milestone 3: ML Analysis Working (Target: Oct 17, 2025)
- Frames uploading
- MediaPipe detecting poses
- Angles calculated

### 🎯 Milestone 4: End-to-End Flow Complete (Target: Oct 21, 2025)
- Record exercise
- Analyze form
- Display results

### 🎯 Milestone 5: MVP Ready for Pilot (Target: Oct 28, 2025)
- Polished mobile app
- Therapist portal live
- Ready for users

### 🎯 Milestone 6: Pilot Complete (Target: Nov 11, 2025)
- User feedback collected
- Insights documented
- Next iteration planned

---

## 💰 Cost Breakdown

### Development Time
- **Phase 1:** 80 hours (2 weeks) - ✅ COMPLETE
- **Phase 2:** 16-20 hours (3-4 days)
- **Phase 3:** 16-20 hours (3-4 days)
- **Phase 4:** 16-20 hours (3-4 days)
- **Phase 5:** 20-25 hours (4-5 days)
- **Phase 6:** 40 hours (2 weeks)
- **TOTAL:** ~190-205 hours (6 weeks @ 32-34 hours/week)

### Infrastructure
- **Current (MVP):** $14-50/month
- **Production:** $25-75/month
- **With GPT-4V (optional):** +$100-250/month

---

## 🚀 Next Actions (This Week)

### Immediate (Today/Tomorrow):
1. ✅ Update MVP strategy document
2. ✅ Create ML backend strategy document
3. ✅ Document frame upload plan
4. 🔄 Set up Python ML service
5. 🔄 Implement MediaPipe integration

### This Week (Week 3):
- Complete Phase 2 (ML Integration)
- Start Phase 3 (Form Analysis)
- Test end-to-end flow

### Next Week (Week 4):
- Complete Phase 3 (Form Analysis)
- Start Phase 4 (Polish)
- Begin therapist portal planning

---

## 📊 Risk Assessment

### Low Risk ✅
- MediaPipe integration (well-documented, proven)
- Frame upload (straightforward base64)
- Results display (UI work)

### Medium Risk ⚠️
- Form analysis accuracy (needs tuning)
- Upload performance (50 frames = 2-5 MB)
- Python service deployment (new infrastructure)

### Mitigation Strategies:
1. **Form Analysis:** Start with simple rules, iterate based on testing
2. **Upload Performance:** Compress frames, add progress indicators
3. **Python Deployment:** Use Render's Python support, test thoroughly

---

## ✅ Success Criteria

### Technical:
- [x] Camera captures at 5 FPS consistently
- [ ] Frames upload successfully (>95% success rate)
- [ ] MediaPipe detects poses (>90% keypoint confidence)
- [ ] Analysis completes in <5 seconds
- [ ] Results display correctly with skeleton overlay

### User Experience:
- [ ] Exercise session takes <5 minutes
- [ ] Feedback is clear and actionable
- [ ] App feels responsive and polished
- [ ] Therapists find portal useful

### Business:
- [ ] 2-3 therapists willing to pilot
- [ ] 5-10 patients complete sessions
- [ ] Positive feedback on form analysis
- [ ] Clear path to monetization

---

**Status:** On track for 6-week MVP delivery  
**Next Review:** End of Week 3 (after Phase 2 complete)  
**Confidence Level:** High (Phase 1 success, clear path forward)

