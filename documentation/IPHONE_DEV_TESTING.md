# Testing on iPhone with Local Dev Server

**Date**: October 14, 2025  
**Goal**: Test skeleton overlay and session history on physical iPhone using local dev servers

## Option 1: Local Network Access (Recommended) ✅

### Prerequisites
- ✅ iPhone and Mac on same WiFi network
- ✅ Backend running on Mac (port 4000)
- ✅ ML service running on Mac (port 8000)

---

## Step-by-Step Setup

### 1. Find Your Mac's Local IP Address

**Method 1: System Preferences**
```bash
# Open System Preferences → Network
# Look for "Status: Connected"
# IP address shown below (e.g., 192.168.1.123)
```

**Method 2: Terminal**
```bash
# Get your local IP
ipconfig getifaddr en0  # For WiFi
# OR
ipconfig getifaddr en1  # For Ethernet

# Example output: 192.168.1.123
```

**Save this IP** - you'll need it in the next steps!

---

### 2. Update Apollo Client to Use Local IP

**File**: `apps/mobile-app/src/lib/apollo-client.ts`

```typescript
import { ApolloClient, InMemoryCache, createHttpLink } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import Constants from 'expo-constants';

// Detect if running on device or simulator
const isDevice = Constants.isDevice;
const deviceName = Constants.deviceName || '';
const isSimulator = deviceName.toLowerCase().includes('simulator');

// Get your Mac's local IP address
const LOCAL_IP = '192.168.1.123'; // ⚠️ REPLACE WITH YOUR ACTUAL IP!

// Backend URL based on environment
const getBackendUrl = () => {
  if (isDevice && !isSimulator) {
    // Real iPhone: use local network IP
    return `http://${LOCAL_IP}:4000/graphql`;
  } else {
    // Simulator: use localhost
    return 'http://localhost:4000/graphql';
  }
};

const httpLink = createHttpLink({
  uri: getBackendUrl(),
});

// ... rest of apollo client setup
```

**Quick Fix** (if you want to test immediately):
```typescript
// Temporary hardcoded for iPhone testing
const httpLink = createHttpLink({
  uri: 'http://192.168.1.123:4000/graphql', // Your Mac's IP
});
```

---

### 3. Update Backend CORS to Allow Local Network

**File**: `apps/backend/src/main.ts`

The CORS rules already allow local network IPs! Check this section:

```typescript
// Allow any http://192.168.*.* URLs (for local network testing)
if (/^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/.test(origin)) {
  return callback(null, true);
}
```

✅ **No changes needed** - your backend already accepts requests from `192.168.x.x` IPs!

---

### 4. Start All Services

**Terminal 1: Backend**
```bash
cd apps/backend
npm run dev

# Should see:
# 🚀 Server ready at http://localhost:4000/graphql
```

**Terminal 2: ML Service**
```bash
cd apps/ml-service
python -m src.main

# Should see:
# 🚀 Starting Physio AI ML Service...
# 📍 Server will be available at http://localhost:8000
```

**Terminal 3: Mobile App**
```bash
npx expo start

# Should see QR code and options:
# › Press s │ switch to development build
# › Press a │ open Android
# › Press i │ open iOS simulator
```

---

### 5. Connect iPhone to Expo

**Option A: Scan QR Code** (Easiest)
1. Open Expo Go app on iPhone
2. Tap "Scan QR Code"
3. Scan the QR code in your terminal
4. App will load on your iPhone

**Option B: Manual URL**
1. Open Expo Go
2. Tap "Enter URL manually"
3. Enter: `exp://192.168.1.123:8081` (use your Mac's IP)

---

### 6. Verify Connection

**In your iPhone app**:
1. Login
2. Check console logs (shake phone → "Show Dev Menu" → "Debug Remote JS")
3. Should see GraphQL requests going to `http://192.168.1.123:4000`

**Test skeleton overlay**:
1. Record a session (or use mock video in simulator first)
2. View session history
3. Tap on a session
4. Should see skeleton overlay on all keyframes! 🎉

---

## Troubleshooting

### Issue: "Network request failed"

**Cause**: iPhone can't reach your Mac

**Fix**:
1. Verify both devices on same WiFi
2. Check Mac's firewall settings:
   - System Preferences → Security & Privacy → Firewall
   - Click "Firewall Options"
   - Ensure "Block all incoming connections" is OFF
   - Add Node.js and Python to allowed apps

**Test connection**:
```bash
# On your Mac, check if ports are accessible
# Open another terminal and try:
curl http://localhost:4000/graphql
curl http://localhost:8000/health

# Both should respond (not "connection refused")
```

---

### Issue: "CORS error"

**Cause**: Backend rejecting requests from iPhone

**Fix**: Check backend logs for the origin being rejected

**Verify CORS rule** in `apps/backend/src/main.ts`:
```typescript
// This should already be there:
if (/^http:\/\/192\.168\.\d+\.\d+(:\d+)?$/.test(origin)) {
  return callback(null, true);
}
```

---

### Issue: ML service not reachable

**Cause**: Backend can't reach ML service on localhost

**Why**: When backend runs on your Mac and receives requests from iPhone, it tries to call ML service at `http://localhost:8000`. This works because backend and ML service are both on the same machine.

✅ **This should work** - no changes needed!

**Verify**:
```bash
# In backend terminal, you should see:
🎥 [ML-CLIENT] Calling ML service for video analysis...
✅ [ML-CLIENT] Video analysis complete!
```

---

### Issue: Slow video upload

**Cause**: Large video files over WiFi

**Solution**:
1. Use mock video in simulator first (faster iteration)
2. For iPhone testing, record shorter videos (5-10 seconds)
3. Check WiFi signal strength

---

## Development Workflow

### Recommended Flow:

1. **Develop on Simulator** (fast iteration)
   - Use mock video
   - Test skeleton overlay
   - Verify logic

2. **Test on iPhone** (real-world validation)
   - Record actual video
   - Test camera quality
   - Verify skeleton accuracy

3. **Deploy to Production** (when ready)
   - See Option 2 below

---

## Quick Reference

### Your Local Setup

```
Mac (192.168.1.123):
├─ Backend:     http://192.168.1.123:4000/graphql
├─ ML Service:  http://localhost:8000 (accessed by backend)
└─ Expo:        http://192.168.1.123:8081

iPhone (192.168.1.XXX):
└─ Expo Go app connects to Mac's Expo server
   └─ Apollo Client → Mac's Backend → Mac's ML Service
```

### Files to Update

1. ✅ `apps/mobile-app/src/lib/apollo-client.ts` - Add local IP detection
2. ✅ `apps/backend/src/main.ts` - CORS already configured
3. ✅ ML service - No changes needed

---

## Testing Checklist

- [ ] Find Mac's local IP address
- [ ] Update `apollo-client.ts` with your IP
- [ ] Start backend (`npm run dev`)
- [ ] Start ML service (`python -m src.main`)
- [ ] Start Expo (`npx expo start`)
- [ ] Open Expo Go on iPhone
- [ ] Scan QR code or enter URL
- [ ] Login to app
- [ ] Record a session (or view history)
- [ ] Tap on a session in history
- [ ] Verify skeleton overlay appears on all keyframes! 🎉

---

**Next**: Once this works, you can deploy to production (see Option 2)

