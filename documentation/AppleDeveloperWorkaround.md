# Apple Developer Team Workaround

## 🚨 The Issue

Free Apple IDs don't automatically have a "team" created, causing EAS builds to fail with:
```
You have no team associated with your Apple account, cannot proceed.
```

## ✅ Solutions (In Order of Preference)

### Solution 1: Create Personal Team via Xcode (Recommended)

This creates the "team" that EAS needs, even with a free account!

**Steps:**
1. Open **Xcode**
2. Go to **Xcode → Settings** (or Preferences)
3. Click **Accounts** tab
4. Click **+** → Add Apple ID
5. Sign in with `matthewnelson18@gmail.com`
6. Select your account → Click **Manage Certificates**
7. Click **+** → **Apple Development**
8. This creates a "Personal Team" with Team ID

**Then retry:**
```bash
cd apps/mobile-app
eas build --platform ios --profile development
```

Now when EAS asks for Apple credentials, it should find your team!

---

### Solution 2: Simulator Build (Testing Without Device)

Build for iOS simulator instead - no Apple team needed!

**Update `eas.json`:**
```json
{
  "build": {
    "simulator": {
      "extends": "base",
      "ios": {
        "simulator": true
      }
    }
  }
}
```

**Build:**
```bash
eas build --platform ios --profile simulator
```

**Install:**
```bash
# Download .tar.gz from EAS
# Extract and drag .app to simulator
```

**Limitations:**
- ❌ No camera access on simulator
- ✅ Can test pose detection with mock images
- ✅ Great for development before device testing

---

### Solution 3: Android Instead

Android builds don't require Apple teams!

**Build for Android:**
```bash
eas build --platform android --profile development
```

**Install on Android device or emulator:**
- Emulator has virtual camera support
- Easier provisioning than iOS

---

### Solution 4: Expo Go + Workaround

For basic testing (won't work with TensorFlow.js native modules):

```bash
npx expo start
```

Scan QR with Expo Go app.

**Limitations:**
- ❌ TensorFlow.js won't work
- ❌ Custom native modules won't work
- ✅ Can test UI/layout

---

### Solution 5: Manual Credentials Setup

Provide your own provisioning profile and certificates.

**This is complex and requires:**
1. Creating certificates in Apple Developer portal
2. Creating provisioning profiles
3. Downloading and providing to EAS

**Not recommended for beginners.**

---

## 🎯 Recommended Path for You

### Short Term: Mock Camera Development

**Use simulator build OR just test on your Mac:**

```bash
# Test in browser (limited but quick)
cd apps/mobile-app
npx expo start --web
```

Develop camera features with mock image sequences (your test images).

### Medium Term: Create Personal Team

Follow **Solution 1** above to create the personal team, then:

```bash
eas build --platform ios --profile development
```

This should work with your free Apple account once the team is created!

### Long Term: Consider Android

Android development is often easier:
- No Apple teams needed
- Emulator has camera
- Easier provisioning

---

## 📋 Action Items

**Try these in order:**

1. ✅ **Open Xcode → Settings → Accounts → Add Apple ID**
   - This creates your "Personal Team"
   
2. ✅ **Retry EAS build:**
   ```bash
   cd apps/mobile-app
   eas build --platform ios --profile development
   ```

3. ✅ **If still fails, try simulator build:**
   - Add simulator profile to `eas.json`
   - Build for simulator
   - Test with mock camera

4. ✅ **Parallel approach: Develop with mocks**
   - Build camera integration with mock images
   - Test on simulator/web
   - Device testing later

---

## 🔧 Debugging Team Issues

### Check if you have a team:

```bash
# Run this in terminal
eas credentials
```

Look for "Team ID" - if present, you have a team!

### If no team found:

The Xcode method (Solution 1) is most reliable. Once Xcode creates your personal team, EAS will see it.

---

## 💡 Why This Happens

Apple requires:
- **Development builds** → Need provisioning profile → Need team
- **Free accounts** → Don't auto-create teams → Need Xcode to create one

Once Xcode creates your "Personal Team", everything works!

---

## ✅ Next Steps

1. Try Solution 1 (Xcode account setup)
2. If successful, run: `eas build --platform ios --profile development`
3. If not, fall back to simulator build or mock development
4. We can still build the camera feature either way!

