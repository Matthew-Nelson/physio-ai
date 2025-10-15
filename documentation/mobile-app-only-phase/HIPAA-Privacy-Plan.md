# HIPAA Compliance & Privacy Plan

**Status**: Documented - To Be Implemented Post-MVP  
**Priority**: High (Legal/Compliance)  
**Timeline**: Phase 5-6 (Weeks 9-12)  
**Date Created**: October 13, 2025

---

## 🎯 Executive Summary

Exercise videos/photos containing faces are considered **Protected Health Information (PHI)** under HIPAA. This document outlines our compliance strategy.

**MVP Approach (Current):** Upload full images (accept the risk for early testing)  
**Production Approach (Future):** De-identify images before upload  

---

## ⚠️ Current State (MVP - Weeks 1-8)

### What We're Doing
- Uploading full exercise photos (including faces)
- Storing on backend servers
- No face blurring
- No HIPAA compliance measures

### Why This is Acceptable for MVP
1. ✅ Limited user base (internal testing only)
2. ✅ No real patients yet
3. ✅ Controlled environment
4. ✅ Allows faster development
5. ✅ Will be replaced before public launch

### Limitations
- ❌ Cannot launch to public
- ❌ Cannot work with real healthcare providers
- ❌ Cannot market as HIPAA-compliant
- ❌ Must disclose in terms of service

### Required Disclosure
```
PRIVACY NOTICE (MVP):
This is a beta/testing version. Exercise videos 
are stored on our servers and may contain your 
face. Do not use if you require HIPAA compliance.
By using this app, you consent to this data storage.
```

---

## ✅ Future State (Production - Post-MVP)

### Proposed Solution: Image De-identification

**Approach:** Remove faces from images before uploading to backend

```
User performs exercise
   ↓
Capture frames locally (with face)
   ↓
De-identify frames (blur/remove face)
   ↓
Upload de-identified frames to backend
   ↓
Backend analyzes pose (face not needed)
   ↓
Return results to user
   ↓
Show results with original frames (stored locally only)
```

---

## 🔧 Technical Implementation

### Phase 1: Client-Side De-identification

#### Step 1: Face Detection
Use native iOS/Android APIs to detect faces:

```typescript
import Vision from 'react-native-vision'; // Or similar

const detectFaces = async (imageUri: string): Promise<FaceRect[]> => {
  const faces = await Vision.detectFaces(imageUri, {
    mode: 'fast',
    detectLandmarks: false,
    detectClassifications: false
  });
  
  return faces.map(face => ({
    x: face.boundingBox.x,
    y: face.boundingBox.y,
    width: face.boundingBox.width,
    height: face.boundingBox.height
  }));
};
```

**Libraries to consider:**
- iOS: Native Vision framework
- Android: ML Kit Face Detection
- Cross-platform: `react-native-mlkit` or `expo-face-detector`

---

#### Step 2: Face Blurring/Removal

```typescript
import { manipulateAsync } from 'expo-image-manipulator';

const blurFace = async (
  imageUri: string, 
  faceRect: FaceRect
): Promise<string> => {
  // Option 1: Black box over face (simplest)
  const deidentified = await manipulateAsync(
    imageUri,
    [{
      crop: {
        originX: faceRect.x,
        originY: faceRect.y,
        width: faceRect.width,
        height: faceRect.height
      }
    }],
    { format: SaveFormat.JPEG, compress: 0.5 }
  );
  
  // Option 2: Gaussian blur (more sophisticated)
  // Would need native module or canvas-based solution
  
  return deidentified.uri;
};
```

**Recommended approach:**
- **MVP → Production transition:** Black box (simple, reliable)
- **Future enhancement:** Gaussian blur (more aesthetic)

---

#### Step 3: Frame Processing Pipeline

```typescript
// apps/mobile-app/src/services/FrameProcessingService.ts

interface FrameProcessingConfig {
  deidentify: boolean;
  keepOriginalLocally: boolean;
  removeMetadata: boolean;
}

class FrameProcessingService {
  async processFramesForUpload(
    frames: string[],
    config: FrameProcessingConfig
  ): Promise<ProcessedFrames> {
    const processedFrames: string[] = [];
    const originalFrames: string[] = [];
    
    for (const frameUri of frames) {
      // 1. Remove metadata (GPS, timestamps)
      const cleanFrame = await this.removeMetadata(frameUri);
      
      // 2. Detect and blur faces (if enabled)
      let uploadFrame = cleanFrame;
      if (config.deidentify) {
        const faces = await detectFaces(cleanFrame);
        uploadFrame = await this.blurFaces(cleanFrame, faces);
      }
      
      // 3. Store original locally (if enabled)
      if (config.keepOriginalLocally) {
        const localPath = await this.saveToSecureStorage(cleanFrame);
        originalFrames.push(localPath);
      }
      
      processedFrames.push(uploadFrame);
    }
    
    return {
      forUpload: processedFrames,
      localOriginals: originalFrames
    };
  }
  
  private async removeMetadata(imageUri: string): Promise<string> {
    // Strip EXIF data (GPS, timestamps, camera info)
    // Use expo-image-manipulator or similar
    return imageUri; // Placeholder
  }
  
  private async blurFaces(
    imageUri: string, 
    faces: FaceRect[]
  ): Promise<string> {
    let result = imageUri;
    for (const face of faces) {
      result = await blurFace(result, face);
    }
    return result;
  }
  
  private async saveToSecureStorage(imageUri: string): Promise<string> {
    // Save to secure local storage (encrypted if possible)
    // Use expo-secure-store or similar
    return imageUri; // Placeholder
  }
}
```

---

### Phase 2: Feature Flag for De-identification

```typescript
// apps/mobile-app/src/config/features.ts

export const FEATURES = {
  // During MVP → Production transition
  DEIDENTIFY_FRAMES: false,  // Toggle to true when ready
  
  // Future features
  KEEP_ORIGINALS_LOCALLY: true,
  OPTIONAL_THERAPIST_SHARING: false
};
```

**Usage:**
```typescript
const processedFrames = await frameProcessor.processFramesForUpload(
  capturedFrames,
  {
    deidentify: FEATURES.DEIDENTIFY_FRAMES,
    keepOriginalLocally: FEATURES.KEEP_ORIGINALS_LOCALLY,
    removeMetadata: true
  }
);
```

**Transition plan:**
1. Implement de-identification code
2. Test thoroughly (OFF by default)
3. Enable for beta users
4. Monitor for issues
5. Enable for all users
6. Remove feature flag after stable

---

## 📋 Implementation Checklist

### Phase 5: Privacy Infrastructure (Week 9-10)

- [ ] **Face Detection Integration**
  - [ ] Research and select library (expo-face-detector, ML Kit)
  - [ ] Implement face detection service
  - [ ] Test on various skin tones and lighting
  - [ ] Handle edge cases (no face detected, multiple faces)
  
- [ ] **Image De-identification**
  - [ ] Implement face blurring/removal
  - [ ] Test blur quality
  - [ ] Ensure pose detection still works
  - [ ] Performance testing (processing time)
  
- [ ] **Metadata Removal**
  - [ ] Strip EXIF data (GPS, timestamps)
  - [ ] Strip device information
  - [ ] Verify metadata fully removed

- [ ] **Local Storage**
  - [ ] Implement secure local storage
  - [ ] Store original (non-blurred) frames locally
  - [ ] Encryption at rest (if possible)
  - [ ] Cleanup/deletion policies

- [ ] **Feature Flags**
  - [ ] Add de-identification toggle
  - [ ] Add A/B testing capability
  - [ ] Gradual rollout mechanism

---

### Phase 6: HIPAA Compliance (Week 11-12)

- [ ] **Technical Safeguards**
  - [ ] Verify HTTPS/TLS everywhere
  - [ ] Implement encryption at rest (backend)
  - [ ] Add access controls
  - [ ] Implement audit logging
  - [ ] Session management improvements
  - [ ] Automatic timeout

- [ ] **Administrative**
  - [ ] Privacy policy updates
  - [ ] Terms of service updates
  - [ ] User consent flows
  - [ ] Data retention policies
  - [ ] Breach notification procedures

- [ ] **Testing**
  - [ ] Verify no faces in uploaded images
  - [ ] Verify metadata removed
  - [ ] Verify pose detection quality unchanged
  - [ ] Security audit
  - [ ] Privacy impact assessment

- [ ] **Documentation**
  - [ ] User privacy guide
  - [ ] Developer guidelines
  - [ ] Compliance procedures
  - [ ] Incident response plan

---

## 🎯 Success Criteria

### Technical Validation
- ✅ 99%+ face detection rate
- ✅ 100% faces blurred in uploaded images
- ✅ Pose detection accuracy unchanged
- ✅ Metadata fully stripped
- ✅ <500ms processing time per frame

### User Experience
- ✅ No visible impact on app performance
- ✅ Results screen still shows clear images (from local storage)
- ✅ Users feel their privacy is protected
- ✅ No confusion about privacy features

### Legal/Compliance
- ✅ Images are de-identified per HIPAA standards
- ✅ Privacy policy approved by legal
- ✅ Data flow documented
- ✅ Ready for healthcare provider partnerships

---

## 📊 De-identification Verification

### 18 HIPAA Identifiers Checklist

Images must not contain:

1. ✅ Names → Not in image
2. ✅ Geographic subdivisions → Removed from metadata
3. ✅ Dates → Removed from EXIF
4. ✅ Phone numbers → Not in image
5. ✅ Email addresses → Not in image
6. ✅ Social security numbers → Not in image
7. ✅ Medical record numbers → Not in image
8. ✅ Health plan numbers → Not in image
9. ✅ Account numbers → Not in image
10. ✅ Certificate/license numbers → Not in image
11. ✅ Vehicle identifiers → Blur license plates (if visible)
12. ✅ Device identifiers/serial numbers → Removed from metadata
13. ✅ Web URLs → Not in image
14. ✅ IP addresses → Not in image metadata
15. ✅ Biometric identifiers → **FACE BLURRED**
16. ✅ **Full-face photographs** → **FACE BLURRED**
17. ✅ Any other unique identifying characteristic → Check for tattoos
18. ✅ Other → Background objects with names/addresses

**Primary concern for exercise videos:** #16 (faces) and #11 (license plates if outdoors)

---

## 🔮 Future Enhancements

### Optional Therapist Sharing (Phase 7+)

If therapists need to see full-face videos:

```typescript
interface TherapistSharingOptions {
  sessionId: string;
  therapistId: string;
  includeFullFace: boolean;  // User must consent
  expiresIn: string;         // '7 days'
  allowDownload: boolean;
}

const shareWithTherapist = async (options: TherapistSharingOptions) => {
  if (options.includeFullFace) {
    // Require explicit consent
    const consent = await requestFullFaceConsent();
    if (!consent) {
      throw new Error('User did not consent to sharing face');
    }
    
    // Use end-to-end encryption
    const encrypted = await encryptForTherapist(
      originalFrames,
      therapist.publicKey
    );
    
    await uploadToSecurePortal(encrypted, {
      expiresAt: Date.now() + parseDuration(options.expiresIn),
      auditLog: true
    });
  } else {
    // Share de-identified version
    await uploadToSecurePortal(deidentifiedFrames);
  }
};
```

**Requirements:**
- Explicit user consent per session
- End-to-end encryption
- Time-limited access
- Audit logs
- HIPAA BAAs with vendors

---

## 💰 Cost Implications

### De-identification (Phase 5-6)
- **Development:** ~40 hours ($4,000-8,000)
- **Testing:** ~20 hours ($2,000-4,000)
- **No ongoing costs** (client-side processing)
- **Total:** ~$6,000-12,000

### Full HIPAA Compliance (If needed later)
- **BAAs:** $0-5,000/year (depends on vendors)
- **Insurance:** $2,000-5,000/year
- **Legal:** $5,000-10,000 (one-time)
- **Audit:** $3,000-10,000/year
- **Total:** ~$10,000-30,000/year

### Recommendation
**Start with de-identification only** - Provides 80% of privacy benefits at 20% of the cost.

---

## 📚 References

### HIPAA Resources
- [HHS HIPAA De-identification Standards](https://www.hhs.gov/hipaa/for-professionals/privacy/special-topics/de-identification/index.html)
- [HIPAA Safe Harbor Method](https://www.hhs.gov/hipaa/for-professionals/privacy/special-topics/de-identification/index.html#safeharborguidance)

### Technical Resources
- [iOS Vision Framework](https://developer.apple.com/documentation/vision)
- [ML Kit Face Detection](https://developers.google.com/ml-kit/vision/face-detection)
- [expo-image-manipulator](https://docs.expo.dev/versions/latest/sdk/imagemanipulator/)

### Industry Examples
- Tempo Fitness: Uses de-identified videos
- Tonal: Blurs faces in shared videos
- Form Lift: No face required for pose detection

---

## ⚠️ Important Notes

### For MVP (Current Phase)
1. **Do NOT market as HIPAA-compliant**
2. **Do NOT partner with healthcare providers yet**
3. **Do NOT launch to general public**
4. **Include clear privacy disclosures**
5. **Test with understanding users only**

### Before Production Launch
1. **Must implement de-identification**
2. **Must update privacy policy**
3. **Must complete security audit**
4. **Must train team on privacy**

### Red Flags (Do Not Launch If...)
- ❌ Uploading faces without de-identification
- ❌ No privacy policy
- ❌ Marketing to healthcare providers
- ❌ Claiming HIPAA compliance without it
- ❌ Storing PHI without safeguards

---

## ✅ Decision Record

**Decision Date:** October 13, 2025  
**Decision:** Defer de-identification to post-MVP (Phase 5-6)  
**Rationale:** Allows faster MVP development while documenting clear path to compliance  
**Approved By:** Product Team  
**Review Date:** Before public launch (Week 9)

---

**Next Review:** Week 8 (before transitioning to Phase 5)  
**Owner:** Development Team + Legal (when available)  
**Priority:** High (Legal/Compliance requirement for production)

