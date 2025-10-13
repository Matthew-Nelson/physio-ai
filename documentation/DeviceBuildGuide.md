# Device Build Guide - Getting Your App on iPhone

## 🎯 The Complete Solution

You have **Xcode 15.2** (max iOS 17.2 SDK) but need to build **Expo SDK 53** (requires iOS 18 SDK).

**Solution: Use EAS Cloud Builds** - They have Xcode 16!

---

## 📊 Understanding Your Constraints

### Your Current Setup:
- **macOS**: Ventura or Sonoma (App Store shows Xcode as "up to date")
- **Xcode**: 15.2 (latest for your macOS)
- **Max iOS SDK**: 17.2
- **iPhone**: iOS 18.6.2
- **Expo SDK**: 53 (needs iOS 18 SDK to build)

### The Xcode Version Problem:

Apple ties Xcode to macOS:
```
macOS Ventura 13.x  → Xcode 15.2 → iOS 17.2 SDK ❌ (Too old for SDK 53)
macOS Sonoma 14.x   → Xcode 15.4 → iOS 17.5 SDK ❌ (Still too old)
macOS Sequoia 15.x  → Xcode 16.x → iOS 18.x SDK ✅ (What you need)
```

**Why it shows "up to date"**: Xcode 15.2 IS the latest for your macOS version!

---

## ✅ Step-by-Step: EAS Development Build

### Prerequisites:
1. **Apple ID** (free tier works!)
2. **EAS CLI** installed: `npm install -g eas-cli`
3. **Expo account** (free)

### Step 1: Login to EAS
```bash
eas login
```

### Step 2: Configure Your Apple Account

**Option A: Automatic (Recommended)**
```bash
cd apps/mobile-app
eas device:create
```
Follow the prompts - EAS will guide you through Apple account setup.

**Option B: Manual**
```bash
# Register your iPhone
eas device:create --apple-id your-email@example.com
```

The device registration URL will open - follow Apple's steps.

### Step 3: Build the Development Build
```bash
cd apps/mobile-app
eas build --platform ios --profile development
```

**What happens:**
1. 🌩️ Code uploaded to EAS cloud
2. 🔨 Built on **macOS Sequoia with Xcode 16** (iOS 18 SDK!)
3. 📦 Development build created
4. 📱 QR code displayed or download link provided

### Step 4: Install on Your iPhone

**Option A: QR Code (Easiest)**
1. Open Camera app on iPhone
2. Scan the QR code from terminal
3. Follow prompts to install

**Option B: Download Link**
1. Open the EAS build page link in Safari on iPhone
2. Tap "Install"
3. Go to Settings → General → VPN & Device Management → Trust

**Option C: Manual Download**
1. Download the `.ipa` file from EAS dashboard
2. Open Xcode → Window → Devices and Simulators
3. Drag `.ipa` to your iPhone

### Step 5: Run Your App
```bash
cd apps/mobile-app
npx expo start --dev-client
```

Now when you scan the QR code, it opens in **your development build** (not Expo Go)!

---

## 🔄 Development Workflow

### After Initial Build:

```bash
# 1. Make code changes in VSCode
# 2. Start dev server
npx expo start --dev-client

# 3. Open on iPhone (one of):
#    - Scan QR code with Camera app
#    - Press 'i' in terminal (if USB connected)
#    - Open the development build app manually

# 4. Reload to see changes:
#    - Shake device → Reload
#    - Press 'r' in terminal
```

**You only need to rebuild when:**
- ❌ Changing native dependencies (adding new packages)
- ❌ Modifying `app.json` config
- ✅ **NOT** for JavaScript/TypeScript changes (use hot reload!)

---

## 🐛 Common Issues & Solutions

### Issue 1: "No team associated with your Apple account"

**Cause**: Free Apple ID not properly registered

**Solution**:
```bash
# Use automatic provisioning
eas build --platform ios --profile development --clear-provisioning
```

Or manually in Xcode:
1. Open Xcode
2. Settings → Accounts
3. Add your Apple ID
4. Create a personal team (automatic)

### Issue 2: "Development build not installed"

**Error**:
```
No development build (com.matthewnelson18.physioaimobileapp) 
for this project is installed.
```

**Cause**: You ran `expo start --dev-client` but haven't built/installed the dev build yet.

**Solution**: Complete Step 3 & 4 above to build and install first!

### Issue 3: Build fails with provisioning errors

**Solution**: Clear and regenerate
```bash
eas credentials --platform ios --clear
eas build --platform ios --profile development
```

### Issue 4: "Update your Xcode"

If EAS asks you to update Xcode but you can't (macOS limitation):

**This is OK!** EAS builds in the cloud with Xcode 16. Ignore this warning - it's about local builds which we're not doing.

---

## 📱 What is a Development Build?

### Expo Go vs Development Build

**Expo Go (What you used before):**
- ❌ Generic app with preset native modules
- ❌ Doesn't include custom modules (TensorFlow.js won't work)
- ✅ Quick testing for basic apps
- ✅ No build needed

**Development Build (What you need now):**
- ✅ **Custom app** with YOUR native modules
- ✅ Includes TensorFlow.js, Camera, etc.
- ✅ Your app's bundle identifier
- ✅ Hot reload still works!
- ❌ Requires building once (EAS or local)

Think of it as: **"Expo Go, but customized for your specific app"**

---

## 🎯 Recommended Workflow for Camera Development

### Phase 1: Development Build Setup (One-Time)
```bash
# 1. Build development build with EAS
cd apps/mobile-app
eas build --platform ios --profile development

# 2. Install on iPhone (via QR code)
# 3. Keep the app installed
```

### Phase 2: Camera Feature Development
```bash
# 1. Start dev server
npx expo start --dev-client

# 2. Open on iPhone (scans QR or opens app)
# 3. Develop camera features
# 4. Use shake → Reload to see changes
# 5. No rebuild needed!
```

### When to Rebuild:
- Only if adding NEW native packages
- Or changing native config
- **Not needed** for camera code changes!

---

## 💰 Cost Considerations

### EAS Build Tiers:
- **Free Tier**: 30 builds/month (plenty for development!)
- **Paid Tier**: $29/month (unlimited builds)

For this project: **Free tier is sufficient** ✅

### Apple Developer:
- **Free**: Works for development builds, testing on your device
- **$99/year**: Only needed for App Store distribution (not now)

---

## 🚀 Quick Start Commands

```bash
# First time setup
cd apps/mobile-app
eas login
eas build --platform ios --profile development

# Daily development
npx expo start --dev-client
# Scan QR on iPhone, shake to reload

# If you add a package
npm install <package>
eas build --platform ios --profile development
```

---

## 🔍 Debugging Build Issues

### Check Build Logs:
1. Go to https://expo.dev
2. Click on your project
3. View build logs in real-time

### Common Log Patterns:

**Success:**
```
✅ Build successful
📱 Install on your device
```

**Provisioning Issues:**
```
❌ No profiles found
```
→ Run with `--clear-provisioning`

**Native Module Issues:**
```
❌ Pod install failed
```
→ Check package compatibility with SDK 53

---

## ✅ Success Checklist

- [ ] Xcode 15.2 installed (confirmed)
- [ ] iPhone iOS 18.6.2 (confirmed)
- [ ] EAS CLI installed: `npm install -g eas-cli`
- [ ] Logged into EAS: `eas login`
- [ ] Apple ID ready (free tier OK)
- [ ] Run: `eas build --platform ios --profile development`
- [ ] Install via QR code on iPhone
- [ ] Run: `npx expo start --dev-client`
- [ ] Test camera features!

---

## 🎉 Next Steps

Once you have the development build working:
1. Camera integration will work (real camera access!)
2. TensorFlow.js will work (native modules included!)
3. Hot reload for quick iteration
4. Only rebuild when adding packages

**Let's get your first successful build! 🚀**

