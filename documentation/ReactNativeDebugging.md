# React Native & Expo Debugging Guide

Coming from web development, React Native debugging is different but equally powerful. Here's your complete guide.

## 🔍 Available Debugging Tools

### 1. **React Developer Tools (Inspector)**
The equivalent of Chrome DevTools "Inspect Element"!

**How to access:**
- **On Device/Simulator**: Shake your device (or press `Cmd+D` on iOS simulator / `Cmd+M` on Android)
- Select **"Toggle Element Inspector"** or **"Show Inspector"**
- Tap any element on screen to see its hierarchy and styles
- View component tree, props, and state

**Pro Tip**: You can also press `Cmd+Shift+D` to toggle the performance monitor.

### 2. **Console Logging** (What you're currently using)
Your logs appear in the Metro bundler terminal.

```typescript
console.log('📍 Debug point reached');
console.log('📦 Data:', { someVar });
console.warn('⚠️  Warning message'); // Shows yellow box on device
console.error('❌ Error message');   // Shows red box on device
```

**Current terminal location:** Your Expo dev server terminal

### 3. **React DevTools (Standalone)**
Install the standalone React DevTools for advanced component inspection:

```bash
npm install -g react-devtools
```

Then run while your app is running:
```bash
npx react-devtools
```

It automatically connects to your running Expo app.

### 4. **Chrome DevTools (Remote Debugging)**
Full Chrome debugger with breakpoints!

**Steps:**
1. Open Dev Menu (Shake device / `Cmd+D`)
2. Select **"Debug Remote JS"**
3. Opens `http://localhost:8081/debugger-ui` in Chrome
4. Open Chrome DevTools (F12)
5. Use **Sources** tab to set breakpoints
6. Use **Console** tab for better console output

**⚠️ Note**: Performance will be slower when remote debugging is active.

### 5. **Flipper (Facebook's Debugging Platform)**
Advanced debugging tool with network inspector, layout inspector, and more.

**Install:** https://fbflipper.com/
- Network requests inspector
- Layout inspector (like Chrome's Elements tab)
- Redux DevTools integration
- Database inspector

### 6. **Expo Dev Tools**
Built into Expo!

**Access:** When you run `npx expo start`, it shows:
```
› Press a │ open Android
› Press i │ open iOS simulator
› Press w │ open web

› Press j │ open debugger
› Press r │ reload app
› Press m │ toggle menu
```

Press `j` to open the debugger in browser.

## 🐛 Debugging Your Current SkeletonOverlay Issue

### Quick Diagnostic Steps:

1. **Check Terminal Logs**
   I've added emoji-prefixed logs:
   - 📐 = Image dimensions
   - 🖼️ = Image load status
   - 🎯 = Overlay render attempt
   - 🦴 = SkeletonOverlay component
   - 🔍 = Keypoint analysis
   - ✏️ = SVG render

2. **Use Element Inspector**
   - Shake device → "Toggle Element Inspector"
   - Tap on the image area
   - Look for the `<View>` containing the overlay
   - Check if it has width/height
   - Check if SVG is rendered but invisible

3. **Enable Remote Debugging**
   - Shake device → "Debug Remote JS"
   - Open Chrome DevTools
   - Set breakpoint in SkeletonOverlay.tsx
   - Inspect variables

### Common Issues & Solutions:

#### Issue: Overlay exists but not visible
**Cause:** Keypoint coordinates might be outside image bounds
**Solution:** Check console logs for keypoint positions vs image dimensions

#### Issue: SVG not rendering
**Cause:** `react-native-svg` not installed/linked properly
**Fix:**
```bash
npx expo install react-native-svg
npx expo prebuild --clean
```

#### Issue: Absolute positioning not working
**Cause:** Parent container needs `position: 'relative'`
**Check:** Verify imageContainer has `position: 'relative'` in styles

## 📱 Device-Specific Debugging

### iOS Simulator
- **System Logs**: `Cmd+/` or `Debug → Open System Log`
- **Slow Animations**: `Debug → Slow Animations`
- **Screenshot**: `Cmd+S`

### Physical Device
- **Xcode Console**: Connect device, open Xcode → Window → Devices and Simulators → View Device Logs
- **Safari Web Inspector**: For debugging web views

## 🎨 Visual Debugging Tricks

### Add Borders to Everything
```typescript
// Temporarily add to any View
style={{ borderWidth: 2, borderColor: 'red' }}
```

### Create Debug Overlay Component
```typescript
const DebugBorder = ({ children, color = 'red' }: any) => (
  <View style={{ borderWidth: 2, borderColor: color }}>
    {children}
  </View>
);
```

### Log Component Renders
```typescript
useEffect(() => {
  console.log('Component mounted/updated');
}, [dependencies]);
```

## 🚀 Performance Debugging

### React DevTools Profiler
1. Open React DevTools
2. Go to "Profiler" tab
3. Click record
4. Interact with app
5. Stop recording
6. Analyze render times

### Expo Performance Monitor
- Shake device → "Show Perf Monitor"
- Shows FPS, JS thread, UI thread

## 📚 Recommended Tools Installation

```bash
# Essential debugging tools
npm install -g react-devtools
npm install -g expo-cli

# For advanced debugging (optional)
npm install --save-dev reactotron-react-native
```

## 🔗 Quick Reference

| Task | Command/Action |
|------|----------------|
| Open dev menu | Shake device / `Cmd+D` (iOS) / `Cmd+M` (Android) |
| Reload app | Press `r` in terminal OR shake → "Reload" |
| Element inspector | Shake → "Toggle Element Inspector" |
| Remote debugging | Shake → "Debug Remote JS" |
| Clear cache | `npx expo start --clear` |
| View logs | Check Metro bundler terminal |
| Performance | Shake → "Show Perf Monitor" |

## 🎯 Next Steps for Your Issue

1. Run a test and check the new console logs
2. Look for the 🦴 and 🔍 emoji logs
3. Verify:
   - Are keypoints detected? (check `validKeypoints` count)
   - Are coordinates reasonable? (should be within image bounds)
   - Are dimensions correct? (check 📐 log)
4. Share the relevant logs and I'll help debug further!

---

**Pro Tip**: Keep the Remote Debugger open while developing complex features. It's the closest to Chrome DevTools you'll get! 🎉

