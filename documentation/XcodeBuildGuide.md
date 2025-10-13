# Xcode Manual Build & Deploy Guide

## ✅ Prerequisites Complete
- ✅ macOS Sequoia installed
- ✅ Xcode 16.0.1 installed
- ✅ iPhone 13 Pro updated to iOS 18.7
- ✅ iOS simulator updated to iOS 18.6
- ✅ Native iOS project generated with `npx expo prebuild`

---

## 📱 Step-by-Step Build & Deploy Instructions

### Step 1: Open the Project in Xcode

1. Open **Xcode 16.0.1**
2. Click **File → Open**
3. Navigate to: `/Users/matthewnelson/Workspace/physio-ai/apps/mobile-app/ios/`
4. Select **`PhysioAI.xcworkspace`** (NOT the `.xcodeproj` file!)
5. Click **Open**

> ⚠️ **Important**: Always open the `.xcworkspace` file, not the `.xcodeproj` file, because we're using CocoaPods.

---

### Step 2: Select Your iPhone as the Build Target

1. At the top of Xcode, find the **scheme/device selector** (next to the Play/Stop buttons)
2. Click the device dropdown (it might say "Any iOS Device" or show a simulator)
3. Plug in your **iPhone 13 Pro** via USB cable
4. Wait a moment for Xcode to detect it
5. Select your **iPhone 13 Pro** from the list under "iOS Device"

The device should appear as: **"Matthew's iPhone 13 Pro (iOS 18.7)"** (or similar)

---

### Step 3: Configure Signing & Capabilities

1. In the left sidebar (Project Navigator), click on the **PhysioAI** project (the blue icon at the top)
2. Select the **PhysioAI** target (under TARGETS)
3. Click the **Signing & Capabilities** tab
4. Under **Team**, select your Apple ID/Personal Team:
   - If you see your team, select it
   - If not, click **Add Account** and sign in with `matthewnelson18@gmail.com`
   - After signing in, select your Personal Team

5. Verify these settings:
   - ✅ **Automatically manage signing** is checked
   - ✅ **Team** is set to your Personal Team
   - ✅ **Bundle Identifier**: `com.matthewnelson18.physioaimobileapp`
   - ✅ **Provisioning Profile**: Should say "Xcode Managed Profile"

> 💡 If you see a yellow warning about "Signing requires a development team", that means you need to select your team in the dropdown.

---

### Step 4: Verify Deployment Target

1. Still on the **PhysioAI** target
2. Click the **General** tab
3. Under **Deployment Info**, verify:
   - ✅ **iOS 18.0** (or higher) is selected as the minimum deployment target
   - ✅ **iPhone** is checked under Device Orientation

---

### Step 5: Verify Camera Permissions

1. Still on the **PhysioAI** target
2. Click the **Info** tab
3. Expand the **Custom iOS Target Properties** section
4. Verify these entries exist:
   - ✅ **Privacy - Camera Usage Description**: "This app needs camera access to analyze your exercise form in real-time."
   - ✅ **Privacy - Photo Library Usage Description**: "This app needs photo library access to save exercise session images."

> These should have been added automatically by our `app.json` configuration.

---

### Step 6: Trust Your iPhone (First Time Only)

If this is the first time building to your iPhone:

1. When you first connect your iPhone, Xcode may show: **"iPhone is not trusted"**
2. On your **iPhone**:
   - Unlock it
   - A popup should appear: **"Trust This Computer?"**
   - Tap **Trust**
   - Enter your iPhone passcode if prompted
3. Back in **Xcode**, the trust status should update automatically

---

### Step 7: Build the App

1. Click the **▶️ Play button** at the top left of Xcode (or press `⌘ + R`)
2. Xcode will:
   - Compile the app (this may take 3-5 minutes on first build)
   - Install it on your iPhone
   - Launch the app automatically

**What to expect during build:**
- You'll see progress in the top center: "Building PhysioAI (1 of 200)"
- Build logs will appear in the bottom panel
- The entire process takes **3-10 minutes** on the first build
- Subsequent builds are much faster (~30 seconds)

---

### Step 8: Trust the Developer Certificate (First Time Only)

After the app installs on your iPhone, you may see an error: **"Untrusted Developer"**

1. On your **iPhone**:
   - Go to **Settings**
   - Scroll down and tap **General**
   - Tap **VPN & Device Management** (or **Device Management**)
   - Under **DEVELOPER APP**, tap your Apple ID email
   - Tap **Trust "matthewnelson18@gmail.com"**
   - Tap **Trust** in the confirmation dialog

2. Return to the home screen and tap the **Physio AI** app icon
3. The app should now launch successfully! 🎉

---

### Step 9: Verify the App is Running

Once the app launches on your iPhone:

1. ✅ You should see the **login screen**
2. ✅ Log in with your test credentials
3. ✅ Navigate to an exercise
4. ✅ The app should ask for **Camera Permission** when you start an exercise
5. ✅ Tap **Allow** to grant camera access
6. ✅ The camera feed should appear with real-time pose detection!

---

## 🐛 Troubleshooting

### Build Fails with "No Provisioning Profile"

**Solution:**
- Make sure you selected your **Team** in Signing & Capabilities
- Try toggling **Automatically manage signing** off and back on
- Clean the build folder: **Product → Clean Build Folder** (`⌘ + Shift + K`)

---

### Build Fails with Swift Compilation Errors

**Solution:**
- Make sure you're using **Xcode 16.0.1** (not an older version)
- Make sure **iOS Deployment Target** is set to **18.0** or higher
- Try cleaning: **Product → Clean Build Folder** (`⌘ + Shift + K`)
- Rebuild: **Product → Build** (`⌘ + B`)

---

### "iPhone is Busy: Preparing debugger support for iPhone"

**Solution:**
- Wait a few minutes for Xcode to finish preparing the device
- This happens on the first connection or after an iOS update
- Progress is shown in Xcode's top bar

---

### App Installs but Crashes Immediately

**Solution:**
- Check the **Console logs** in Xcode's bottom panel for error messages
- Common causes:
  - Backend server not running (start it with `nx serve backend`)
  - Network issues (make sure iPhone is on the same WiFi as your Mac)
  - Camera permissions not granted

---

### "Untrusted Developer" - Can't Find Device Management

**Solution:**
- On your iPhone, go to **Settings → General**
- Scroll all the way down
- It might be called **Profiles & Device Management** or **Device Management**
- If you don't see it, try searching for "device" in Settings

---

### Camera Not Working / Black Screen

**Solution:**
- Make sure you tapped **Allow** when prompted for camera permission
- If you denied it, go to: **iPhone Settings → Physio AI → Camera** and enable it
- Try force-quitting the app and reopening it

---

## 🔄 Rebuilding After Code Changes

When you make changes to your React Native code:

1. **JavaScript/TypeScript changes:**
   - Just save the file
   - The app will hot-reload automatically (no rebuild needed!)
   - Or shake your iPhone and tap **Reload**

2. **Native code changes** (iOS, dependencies, app.json):
   - Run `npx expo prebuild --platform ios --clean` again
   - Rebuild in Xcode (click ▶️)

---

## 📝 Quick Reference Commands

```bash
# Generate native iOS project
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app
npx expo prebuild --platform ios --clean

# Install CocoaPods dependencies
cd ios
pod install

# Open in Xcode
open PhysioAI.xcworkspace

# Start Metro bundler (do this in a separate terminal)
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app
npx expo start --clear

# Start backend server (do this in another terminal)
cd /Users/matthewnelson/Workspace/physio-ai
nx serve backend
```

---

## ✅ Success Checklist

- [ ] Opened `PhysioAI.xcworkspace` (not `.xcodeproj`)
- [ ] Selected iPhone 13 Pro as build target
- [ ] Configured signing with Personal Team
- [ ] Verified deployment target is iOS 18.0+
- [ ] Trusted your Mac on iPhone
- [ ] Built and installed app successfully
- [ ] Trusted developer certificate on iPhone
- [ ] App launches without crashing
- [ ] Logged in successfully
- [ ] Granted camera permission
- [ ] Camera feed appears during exercise

---

## 🎯 Next Steps

Once you verify the app works on your iPhone:

1. Test the **real camera** functionality during exercise sessions
2. Verify **pose detection** works with the live camera feed
3. Test **form feedback** with actual squats
4. Verify **session logging** saves data correctly
5. Report any issues or bugs you encounter

**Great work getting this far! 🎉**

