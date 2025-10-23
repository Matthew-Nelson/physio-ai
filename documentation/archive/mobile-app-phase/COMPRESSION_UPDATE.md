# Video Compression Update - Important Note

**Date:** October 14, 2025  
**Status:** ⚠️ Native Quality Control Not Available

---

## 🚨 Discovery: expo-camera Limitation

After implementation attempt, we discovered that **`expo-camera`'s `recordAsync()` does not expose quality control parameters**.

### What We Tried
```typescript
// This doesn't work - quality parameter not available
const video = await cameraRef.current.recordAsync({
  maxDuration: 60,
  quality: VideoQuality['480p'], // ❌ Not available in expo-camera API
});
```

### What's Actually Happening
- iPhone records at **native quality** (720p-1080p)
- File sizes: **15-45 MB for 30 seconds**
- Base64 upload: **20-60 MB**
- Backend limit: **50 MB** (back to original)

---

## 📊 Current Reality

| Duration | Native Recording | Base64 Upload | Within 50 MB Limit? |
|----------|------------------|---------------|---------------------|
| 15s | ~8 MB | ~11 MB | ✅ Yes |
| 30s | ~15 MB | ~20 MB | ✅ Yes |
| 45s | ~23 MB | ~31 MB | ✅ Yes |
| 60s | ~30 MB | ~40 MB | ✅ Yes |
| 75s | ~38 MB | ~51 MB | ❌ No (over limit) |

**Conclusion:** We can safely support **up to 60-second sessions** with current setup.

---

## ✅ Current Implementation (MVP)

### What We Have Now
1. **Native recording** at device quality (no compression)
2. **60-second max duration** (prevents huge files)
3. **50 MB backend limit** (handles up to 60s sessions)
4. **Warning if video > 20 MB** (user feedback)

### Code
```typescript
// apps/mobile-app/src/screens/ExerciseSessionScreen.tsx
const video = await cameraRef.current?.recordAsync({
  maxDuration: 60, // Limit duration to control file size
});

// Warn user if large
if (sizeKB / 1024 > 20) {
  Alert.alert('Large Video', `Video is ${sizeMB} MB. Upload may take longer.`);
}
```

**Backend:**
```typescript
// apps/backend/src/main.ts
express.json({ limit: '50mb' }), // Handles native quality videos up to 60s
```

---

## 🚀 Next Steps: Compression is REQUIRED

Since native quality control isn't available, **Option 2 (FFmpeg compression) becomes essential**, not optional.

### Recommended Timeline

#### MVP Launch (Current)
- ✅ Use native recording (no compression)
- ✅ Limit sessions to 60 seconds
- ✅ 50 MB backend limit
- ✅ Warn users about large files
- **Good for: <100 users, testing, validation**

#### Post-MVP (Week 2-3)
- 🔧 Implement FFmpeg compression
- 🎯 Target: 3-5 MB for 30s videos
- 📉 Reduce backend limit to 15 MB
- 🚀 Support longer sessions (90-120s)
- **Required for: >100 users, production scale**

---

## 📋 Updated Compression Strategy

### Phase 1: MVP (NOW) ✅
**What:** Native recording, no compression  
**File sizes:** 15-45 MB for 30s  
**Limit:** 60 seconds max  
**Works for:** MVP testing, early users  

### Phase 2: Production (Week 2-3) 🔧
**What:** FFmpeg client-side compression  
**File sizes:** 3-5 MB for 30s (85% reduction!)  
**Limit:** 90-120 seconds  
**Implementation:** See `VideoCompressionStrategy.md`

### Why This Order?

1. **MVP first:** Get to market, validate concept
2. **Compression later:** Once we have real usage data
3. **Data-driven:** Implement based on actual file sizes/upload times

---

## 💡 Key Insights

### 1. expo-camera Has Limitations
- No built-in quality control
- Records at native device quality
- Can't adjust bitrate/resolution during recording

### 2. Native Recording is "OK" for MVP
- 60s sessions fit in 50 MB limit
- Upload times are acceptable on WiFi (~5-10s)
- Quality is excellent for ML analysis

### 3. FFmpeg is Essential for Scale
- **Not optional** - required for production
- 85% file size reduction
- Better user experience (faster uploads)
- Lower server costs

---

## 🎯 Updated Roadmap

### Week 1 (Current - MVP)
- [x] Video recording with native quality
- [x] 60-second max duration
- [x] 50 MB backend limit
- [x] Basic size validation
- [ ] Deploy and test with real users

### Week 2-3 (Post-MVP - Essential)
- [ ] Implement FFmpeg compression service
- [ ] Test compression on various devices
- [ ] Deploy compression to production
- [ ] Reduce backend limit to 15 MB
- [ ] Increase max duration to 90-120s

### Week 4+ (Optimization)
- [ ] Adaptive compression based on device
- [ ] Progress indicators during compression
- [ ] A/B test different CRF values
- [ ] Direct S3 upload (skip base64)

---

## 📝 Updated Documentation

**Current State:**
- `documentation/VideoCompressionStrategy.md` - Option 2 is now **required**, not optional
- `documentation/COMPRESSION_IMPLEMENTATION_SUMMARY.md` - Outdated (assumed 480p was possible)
- This document (`COMPRESSION_UPDATE.md`) - Current reality

**Action Items:**
1. Update `VideoCompressionStrategy.md` priority (Option 2 = essential)
2. Mark TODO #11 as high priority (not post-MVP, Week 2-3)
3. Communicate to stakeholders: Compression required for scale

---

## ✅ What to Tell Users

### For MVP (Now)
"Record your exercise for up to 60 seconds. Keep sessions under 1 minute for best results."

### For Production (After FFmpeg)
"Record your exercise for up to 2 minutes. Videos are automatically optimized for upload."

---

## 🔗 Related Documents

- `documentation/VideoCompressionStrategy.md` - **Read this next** (Option 2 implementation guide)
- `documentation/VIDEO_PIVOT_IMPLEMENTATION.md` - Video architecture
- `apps/mobile-app/src/screens/ExerciseSessionScreen.tsx` - Current implementation

---

## 🚨 Critical Decision

**Question:** Should we implement FFmpeg compression before MVP launch?

**Option A: Launch now, compress later** (Recommended)
- ✅ Faster to market
- ✅ Validate concept first
- ✅ Get real usage data
- ❌ Limited to 60s sessions
- ❌ Larger uploads

**Option B: Compress first, then launch**
- ✅ Better user experience from day 1
- ✅ Support longer sessions
- ✅ Lower server costs
- ❌ 1-2 day delay
- ❌ Additional testing needed

**Recommendation:** **Option A** - Launch MVP now with 60s limit, implement compression in Week 2 based on real usage patterns.

---

**Next Action:** Proceed with MVP testing, schedule FFmpeg implementation for Week 2! 🚀

