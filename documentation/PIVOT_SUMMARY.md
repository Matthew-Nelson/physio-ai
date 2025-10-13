# Architecture Pivot Summary - October 13, 2025

## 🎯 What Changed

We are pivoting from **real-time on-device pose analysis** to **batch server-side analysis**.

---

## 📚 Documentation Created

### 1. **ArchitecturePivot-BatchAnalysis.md**
**Purpose**: Complete technical specification of the architecture change

**Contents**:
- Why we're making this change
- Before/After architecture diagrams
- User experience changes
- 4-phase migration plan
- Technical specifications
- Success metrics
- Risk mitigation

**Key Takeaway**: Server-side batch analysis is more reliable, scalable, and provides better feedback than real-time on-device processing.

---

### 2. **MVPStrategy.md** (Updated)
**Changes Made**:
- Updated "Core Features" to reflect batch analysis
- Changed from "Real-time Feedback" to "Batch Analysis"
- Updated technical stack to include Python ML service
- Added architecture change notice with reference to pivot doc

**Key Takeaway**: MVP roadmap now aligns with batch analysis approach.

---

### 3. **iOSDeploymentWorkflow.md** (New)
**Purpose**: Complete guide for iOS development workflow

**Contents**:
- What files to commit to Git
- What files to ignore (.gitignore)
- Build & deploy commands
- Device connection requirements
- Troubleshooting guide
- Quick command reference

**Key Takeaway**: Clear, repeatable process for building and deploying to iPhone.

---

## 🔑 Key Questions Answered

### Q1: What should I commit to Git?

**Commit:**
- ✅ All source code (`src/`, `assets/`)
- ✅ Configuration files (`app.json`, `package.json`, `tsconfig.json`)
- ✅ `ios/Podfile` (CocoaPods config)
- ✅ `ios/.gitignore`
- ✅ Documentation

**Don't Commit:**
- ❌ `ios/Pods/` (dependencies)
- ❌ `ios/build/` (build artifacts)
- ❌ `node_modules/`
- ❌ `.expo/`
- ❌ `Podfile.lock`
- ❌ `.env` files

---

### Q2: What commands do I run to build & deploy?

**Most Common (Code changes only):**
```bash
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app
npx expo run:ios --device --configuration Release
```

**When config changes (app.json, dependencies):**
```bash
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app
npx expo prebuild --platform ios --clean
npx expo run:ios --device --configuration Release
```

**Nuclear option (when nothing works):**
```bash
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app
rm -rf ios/ node_modules/ .expo/
npm install
npx expo prebuild --platform ios --clean
npx expo run:ios --device --configuration Release
```

---

### Q3: Does my iPhone need to stay connected?

**During Build & Deploy:**
- ✅ YES - Must be connected via USB
- Xcode needs to install the app
- Signing certificates are verified

**After App is Installed:**
- ✅ NO - Can unplug and use anywhere
- Release builds run independently
- Works on cellular/WiFi
- No Mac connection needed

**To View Logs:**
- ✅ YES - Reconnect to see logs in Xcode Console
- Or use wireless debugging (same WiFi)

---

## 🚀 Next Steps

### Immediate (Don't Make Changes Yet - Documenting First)

1. **Review Documentation**
   - Read `ArchitecturePivot-BatchAnalysis.md`
   - Understand the 4-phase migration plan
   - Review technical specifications

2. **Validate Approach**
   - Confirm this aligns with business goals
   - Verify timeline is acceptable (3-4 weeks)
   - Approve moving forward

### Phase 1: Remove Real-time Processing (Week 1)
- Remove TensorFlow.js from client
- Remove PoseNet model loading
- Remove skeleton overlay during exercise
- Keep camera preview working
- Result: Stable app, no crashes

### Phase 2: Implement Keyframe Capture (Week 1-2)
- Add frame capture every 0.5 seconds
- Store frames in memory
- Upload batch to backend
- Add "Analyzing..." loading state
- Result: End-to-end flow with stub analysis

### Phase 3: Backend ML Analysis (Week 2-3)
- Set up Python ML service
- Implement pose detection
- Implement rep detection
- Implement form validation
- Generate comprehensive feedback
- Result: Full batch analysis working

### Phase 4: Optimization (Week 3-4)
- Optimize upload size
- Add caching
- Improve feedback quality
- Add exercise-specific analysis
- Result: Production-ready

---

## 📊 Expected Outcomes

### Technical Benefits
- ✅ No more app crashes
- ✅ Better battery life
- ✅ Faster development
- ✅ Easier to maintain

### User Benefits
- ✅ Richer, more actionable feedback
- ✅ Trend analysis across reps
- ✅ More reliable experience
- ✅ Faster camera startup

### Business Benefits
- ✅ Faster iteration on ML models
- ✅ No app store releases for model updates
- ✅ Better data collection for training
- ✅ Scalable architecture

---

## ⚠️ Important Notes

1. **This is a pivot, not a failure**: The real-time approach taught us what users need and revealed technical constraints.

2. **Industry-proven pattern**: Tempo, Tonal, and Form all use server-side analysis successfully.

3. **Better foundation**: This architecture supports advanced features like:
   - Multi-angle analysis
   - Comparison to population benchmarks
   - Personalized form recommendations
   - Progress tracking over time

4. **User expectations**: 5-10 second processing time is acceptable and expected for quality analysis.

---

## 📁 File Organization

```
documentation/
├── ArchitecturePivot-BatchAnalysis.md  # Full technical spec
├── MVPStrategy.md                      # Updated roadmap
├── iOSDeploymentWorkflow.md            # Build & deploy guide
├── PIVOT_SUMMARY.md                    # This file
├── LoggingGuide.md                     # How to use new logger
└── CameraFeaturesGuide.md              # Camera testing guide
```

---

## ✅ Approval Checklist

Before proceeding with implementation:

- [ ] Read `ArchitecturePivot-BatchAnalysis.md`
- [ ] Understand why we're making this change
- [ ] Review 4-phase migration plan
- [ ] Confirm timeline is acceptable
- [ ] Approve moving forward with Phase 1

**Once approved, we'll begin Phase 1 implementation.**

---

**Date**: October 13, 2025  
**Status**: Documented - Awaiting Approval  
**Next Action**: Review docs and approve to proceed

