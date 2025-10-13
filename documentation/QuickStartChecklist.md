# 📱 Quick Start: Build & Deploy to iPhone 13 Pro

## ✅ Pre-Build Checklist (DONE)

- ✅ macOS Sequoia installed
- ✅ Xcode 16.0.1 installed
- ✅ iPhone 13 Pro updated to iOS 18.7
- ✅ iOS simulator updated to iOS 18.6
- ✅ `app.json` configured for iOS 18
- ✅ Camera permissions added to config
- ✅ Native iOS project generated (`npx expo prebuild`)
- ✅ CocoaPods dependencies installed
- ✅ Metro bundler started in background

---

## 🚀 What You Need to Do NOW

### 1. Open Xcode
```bash
# Option 1: From terminal
open /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app/ios/PhysioAI.xcworkspace

# Option 2: In Xcode
File → Open → Navigate to ios/PhysioAI.xcworkspace
```

⚠️ **Important**: Open `.xcworkspace`, NOT `.xcodeproj`!

---

### 2. Select Your iPhone
- Top of Xcode: Click device dropdown
- Plug in your iPhone 13 Pro via USB
- Select it from the list

---

### 3. Configure Signing
- Left sidebar → Click **PhysioAI** (blue icon)
- Select **PhysioAI** target
- **Signing & Capabilities** tab
- Select your **Team** (Personal Team)
- ✅ Verify "Automatically manage signing" is checked

---

### 4. Build & Run
- Click **▶️ Play button** (or press `⌘ + R`)
- Wait 3-10 minutes for first build
- App will install on your iPhone automatically

---

### 5. Trust Developer (First Time Only)
On your iPhone after install:
1. Settings → General → VPN & Device Management
2. Tap your Apple ID
3. Tap "Trust"

---

### 6. Launch & Test
- Open Physio AI on your iPhone
- Log in
- Start an exercise
- **Allow camera access** when prompted
- ✅ Camera feed should appear with pose detection!

---

## 🔍 Expected Results

**What you should see:**
1. Login screen appears ✅
2. Can log in successfully ✅
3. Home screen shows exercises ✅
4. Exercise screen loads ✅
5. Camera permission prompt appears ✅
6. Live camera feed displays ✅
7. Skeleton overlay on your body ✅
8. Real-time form feedback ✅

---

## 🐛 Quick Troubleshooting

| Issue | Solution |
|-------|----------|
| "No team" error | Select your Personal Team in Signing & Capabilities |
| Build fails | Product → Clean Build Folder (`⌘ + Shift + K`), then rebuild |
| "Untrusted Developer" | Settings → General → Device Management → Trust |
| Camera black screen | Force quit app, reopen, allow camera permission |
| App crashes | Check Xcode console for errors, ensure backend is running |

---

## 📚 Full Details

See **`XcodeBuildGuide.md`** for:
- Detailed screenshots and explanations
- Comprehensive troubleshooting
- What to do after code changes
- Command reference

---

## 🎯 Your Next Steps

1. **Follow steps 1-6 above** to build and deploy
2. **Test the camera** on your physical iPhone
3. **Verify pose detection** works with real squats
4. **Report back** with results or any errors

**Let's get this working! 🚀**

