# iOS Development & Deployment Workflow

**Last Updated**: October 13, 2025  
**Target Device**: iPhone 13 Pro (iOS 18.7)  
**Development Machine**: macOS Sequoia with Xcode 16.0.1

---

## 📋 Table of Contents

1. [What to Commit to Git](#what-to-commit-to-git)
2. [What to Ignore](#what-to-ignore)
3. [Build & Deploy Commands](#build--deploy-commands)
4. [Device Connection Requirements](#device-connection-requirements)
5. [Troubleshooting](#troubleshooting)

---

## 1. What to Commit to Git

### ✅ Always Commit These Files

#### Application Code
```
apps/mobile-app/src/          # All source code
apps/mobile-app/assets/        # Images, fonts, test data
apps/mobile-app/app.json       # Expo configuration
apps/mobile-app/package.json   # Dependencies
apps/mobile-app/tsconfig.json  # TypeScript config
apps/mobile-app/babel.config.json
apps/mobile-app/metro.config.js
apps/mobile-app/jest.config.ts
```

#### iOS Configuration (Generated, but commit for consistency)
```
apps/mobile-app/ios/Podfile    # CocoaPods dependencies
apps/mobile-app/ios/.gitignore # iOS-specific ignores
```

#### Backend Code
```
apps/backend/src/              # All backend source
apps/backend/package.json
apps/backend/tsconfig.json
apps/backend/schema.ts
```

#### Documentation
```
documentation/                 # All .md files
README.md
```

#### Root Configuration
```
nx.json                        # Nx workspace config
package.json                   # Root dependencies
tsconfig.base.json
.gitignore                     # Root gitignore
```

---

## 2. What to Ignore

### ❌ Never Commit These (Already in .gitignore)

#### Generated iOS Files
```
apps/mobile-app/ios/Pods/                    # CocoaPods dependencies
apps/mobile-app/ios/build/                   # Xcode build artifacts
apps/mobile-app/ios/DerivedData/             # Xcode derived data
apps/mobile-app/ios/*.xcworkspace/xcuserdata/  # User-specific Xcode settings
apps/mobile-app/ios/*.xcodeproj/xcuserdata/
apps/mobile-app/ios/Podfile.lock             # Lock file (regenerated)
```

#### Node Modules
```
node_modules/                  # All node_modules
apps/*/node_modules/
```

#### Build Outputs
```
dist/                          # Build outputs
apps/*/dist/
.expo/                         # Expo cache
```

#### Environment & Secrets
```
.env                           # Environment variables
.env.local
*.log                          # Log files
```

#### IDE & OS Files
```
.DS_Store                      # macOS
.vscode/                       # VS Code settings (optional)
.idea/                         # IntelliJ/WebStorm
```

---

## 3. Build & Deploy Commands

### 🚀 Quick Reference

```bash
# Full clean rebuild and deploy to iPhone
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app && \
npx expo prebuild --platform ios --clean && \
npx expo run:ios --device --configuration Release
```

---

### Step-by-Step Commands

#### Step 1: Navigate to Project
```bash
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app
```

#### Step 2: Clean & Regenerate iOS Project (Only when needed)
```bash
# Run this when:
# - app.json changes
# - package.json dependencies change
# - Native modules added/removed
# - Build issues occur

npx expo prebuild --platform ios --clean
```

**What this does:**
- Deletes `ios/` directory
- Regenerates native iOS project from `app.json`
- Installs CocoaPods dependencies
- Takes ~30-60 seconds

---

#### Step 3: Build & Deploy to iPhone

**Option A: Release Build (Recommended)**
```bash
npx expo run:ios --device --configuration Release
```

**What this does:**
- Compiles app in Release mode (optimized)
- Installs on connected iPhone
- Launches app automatically
- Takes ~5-10 minutes first time, ~2-3 minutes after

**Option B: Debug Build (For development with Metro)**
```bash
npx expo run:ios --device --configuration Debug
```

**What this does:**
- Compiles app in Debug mode
- Requires Metro bundler running
- Enables hot reload
- Useful for rapid iteration

---

### 🔄 Common Workflows

#### Workflow 1: Code Changes Only (JavaScript/TypeScript)
```bash
# If you only changed JS/TS files (no native code):
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app
npx expo run:ios --device --configuration Release
```

**Time**: ~2-3 minutes  
**When**: Most common - UI changes, logic updates, etc.

---

#### Workflow 2: Configuration Changes
```bash
# If you changed app.json, added dependencies, or modified native config:
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app
npx expo prebuild --platform ios --clean
npx expo run:ios --device --configuration Release
```

**Time**: ~5-10 minutes  
**When**: app.json changes, new native modules, build issues

---

#### Workflow 3: Nuclear Option (Clean Everything)
```bash
# If nothing else works:
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app

# Clean everything
rm -rf ios/
rm -rf node_modules/
rm -rf .expo/
rm -rf ~/Library/Developer/Xcode/DerivedData/PhysioAI-*

# Reinstall
npm install

# Rebuild
npx expo prebuild --platform ios --clean
npx expo run:ios --device --configuration Release
```

**Time**: ~10-15 minutes  
**When**: Mysterious build failures, corruption, last resort

---

## 4. Device Connection Requirements

### 📱 During Build & Deploy

**Device MUST be connected via USB:**
- ✅ Connected during `npx expo run:ios --device`
- ✅ Connected during Xcode build
- ✅ Connected during app installation

**Why:**
- Xcode needs to install the app
- Signing certificates are verified
- Debug symbols are transferred

---

### 📱 After Deployment

**Device can be UNPLUGGED:**
- ✅ Release builds run independently
- ✅ No connection to Mac needed
- ✅ App works on cellular/WiFi
- ✅ Can take iPhone anywhere

**However:**
- ❌ Can't see console logs without connection
- ❌ Can't use hot reload (Debug builds)
- ❌ Can't debug with Xcode

---

### 📱 Viewing Logs After Unplugging

**Option 1: Xcode Console (Requires connection)**
```bash
# Reconnect iPhone via USB
# In Xcode: Window → Devices and Simulators (⌘ + Shift + 2)
# Select iPhone → Open Console
# Filter by: [PHYSIO]
```

**Option 2: Wireless Debugging (Advanced)**
```bash
# In Xcode: Window → Devices and Simulators
# Select iPhone → Check "Connect via network"
# Can now debug wirelessly (same WiFi required)
```

---

## 5. Troubleshooting

### ❌ "No device found"

**Problem**: iPhone not detected by Xcode

**Solution:**
```bash
# 1. Check USB connection
# 2. Unlock iPhone
# 3. Trust computer (popup on iPhone)
# 4. Check Xcode: Window → Devices and Simulators
# 5. If not visible, unplug/replug
```

---

### ❌ "Signing requires a development team"

**Problem**: No Apple Developer team selected

**Solution:**
```bash
# 1. Open Xcode
# 2. Open ios/PhysioAI.xcworkspace
# 3. Select PhysioAI target
# 4. Signing & Capabilities tab
# 5. Select your Personal Team
```

---

### ❌ "Untrusted Developer"

**Problem**: App installed but won't launch

**Solution:**
```bash
# On iPhone:
# Settings → General → VPN & Device Management
# Tap your email → Trust
```

---

### ❌ Build fails with CocoaPods errors

**Problem**: Pod dependencies out of sync

**Solution:**
```bash
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app/ios
rm -rf Pods/
rm Podfile.lock
pod install
```

---

### ❌ App crashes on launch

**Problem**: Various causes

**Solution:**
```bash
# 1. Check Xcode Console for crash logs
# 2. Filter by: [PHYSIO] to see app logs
# 3. Look for [PHYSIO][ERR] for errors
# 4. Check crash report: Window → Organizer → Crashes
```

---

## 📝 Quick Command Reference

```bash
# Navigate to project
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app

# Clean rebuild (when config changes)
npx expo prebuild --platform ios --clean

# Build & deploy Release (most common)
npx expo run:ios --device --configuration Release

# Build & deploy Debug (for development)
npx expo run:ios --device --configuration Debug

# Clean CocoaPods
cd ios && rm -rf Pods/ && pod install && cd ..

# View available devices
xcrun xctrace list devices

# Check Xcode version
xcodebuild -version
```

---

## 🎯 Best Practices

### 1. Commit Frequently
```bash
# After successful build/test:
git add .
git commit -m "feat: add batch analysis architecture"
git push
```

### 2. Use Release Builds for Testing
- Faster runtime performance
- Matches production behavior
- Better battery life

### 3. Keep Dependencies Updated
```bash
# Check for updates
npm outdated

# Update carefully (test after)
npm update
```

### 4. Document Changes
- Update this file when workflow changes
- Add notes to commit messages
- Keep CHANGELOG.md updated

---

## 🔐 Security Notes

### Never Commit:
- ❌ `.env` files with secrets
- ❌ API keys or tokens
- ❌ Signing certificates (`.p12`, `.mobileprovision`)
- ❌ `Podfile.lock` (regenerated)
- ❌ `node_modules/`

### Always Keep Private:
- Apple Developer account credentials
- Backend API keys
- Database passwords
- AWS credentials

---

## 📚 Additional Resources

- [Expo Documentation](https://docs.expo.dev)
- [React Native Debugging](https://reactnative.dev/docs/debugging)
- [Xcode User Guide](https://developer.apple.com/documentation/xcode)
- [CocoaPods Guide](https://guides.cocoapods.org)

---

**Last Updated**: October 13, 2025  
**Maintainer**: Development Team

