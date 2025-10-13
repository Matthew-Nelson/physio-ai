# Building a Release (Standalone) App in Xcode

## Problem
When you build from Xcode in **Debug** mode, it creates an Expo Dev Client that requires Metro bundler. This is what you're seeing now - the "start a local development server" screen.

## Solution
Build in **Release** mode to create a standalone app with your JavaScript bundle embedded.

---

## Steps to Build in Release Mode

### 1. Change Build Scheme to Release

1. In Xcode, at the top next to the device selector, click on **"PhysioAI"** (the scheme)
2. Select **"Edit Scheme..."**
3. In the left sidebar, select **"Run"**
4. Change **"Build Configuration"** from **"Debug"** to **"Release"**
5. Click **"Close"**

### 2. Clean Build Folder

1. In Xcode menu: **Product → Clean Build Folder** (or press `⌘ + Shift + K`)
2. Wait for cleaning to complete

### 3. Build & Run

1. Click the **▶️ Play button** (or press `⌘ + R`)
2. Wait for the build to complete (may take 5-10 minutes for first release build)
3. The app will install and launch on your iPhone

### 4. Verify It's Standalone

When the app launches, you should see:
- ✅ Your actual Physio AI login screen (not Expo Dev Client)
- ✅ No "start development server" message
- ✅ App works without any connection to your Mac
- ✅ Faster startup time

---

## Important Notes

### Release vs Debug Builds

| Mode | What It Is | Pros | Cons |
|------|-----------|------|------|
| **Debug** | Expo Dev Client shell | Fast rebuilds, hot reload | Needs Metro, slower runtime |
| **Release** | Standalone app | Fast runtime, no Metro needed | Slower builds, no hot reload |

### When to Use Each

- **Debug**: When actively developing and making frequent code changes
- **Release**: When testing the final app experience, performance, or camera features

### Switching Back to Debug

To go back to Debug mode for development:
1. Edit Scheme → Run → Build Configuration → **Debug**
2. Clean Build Folder
3. Rebuild

---

## Alternative: Use Metro with Debug Build

If you want to keep using Debug mode (for faster development):

### 1. Find Your Mac's Local IP

```bash
# Run this in terminal
ifconfig | grep "inet " | grep -v 127.0.0.1
```

Look for your local IP (usually starts with `192.168.x.x` or `10.0.x.x`)

### 2. Connect Your iPhone to Metro

**Option A: Expo Dev Client Auto-Detection**
- Make sure iPhone and Mac are on same WiFi
- The app should auto-detect Metro
- Tap the connection when it appears

**Option B: Manual Entry**
- In Expo Dev Client, tap "Enter URL manually"
- Enter: `http://YOUR_MAC_IP:8081`
- Tap Connect

### 3. Development Workflow

With this setup:
- ✅ Make code changes on your Mac
- ✅ Shake iPhone → "Reload" to see changes
- ✅ Fast iteration during development

---

## Recommended Approach for You

Since you want to **test the camera on a real device**, I recommend:

1. **Build in Release mode** (follow steps above)
2. This gives you the real app experience
3. Camera will work properly
4. You can test all features end-to-end

For day-to-day development on the simulator, you can use Debug mode.

---

## Troubleshooting Release Builds

### Build Fails with "Bundle React Native code and images"

**Solution:**
```bash
# Make sure Metro is running in a terminal
cd /Users/matthewnelson/Workspace/physio-ai/apps/mobile-app
npx expo export:embed
```

Then rebuild in Xcode.

### App Crashes on Launch (Release)

**Solution:**
- Check Xcode console for errors
- Common cause: Network issues connecting to backend
- Verify `apollo-client.ts` has correct production URL

### "Code Signing Error" in Release

**Solution:**
- Go to Signing & Capabilities
- Make sure your Team is selected
- Try toggling "Automatically manage signing" off and on

---

## Next Steps

1. **Switch to Release mode** in Xcode
2. **Clean and rebuild**
3. **Test the full app** on your iPhone
4. **Report back** with results!

🚀 **You're almost there!**

