# 📱 Physio AI Mobile App - Structure Guide

## Overview

The mobile app is now structured with a complete authentication flow, navigation system, and essential screens for the MVP.

---

## 📁 Directory Structure

```
apps/mobile-app/src/
├── app/
│   └── App.tsx              # Main app entry with providers
├── lib/
│   ├── apollo-client.ts     # GraphQL client with auth headers
│   ├── auth-context.tsx     # Authentication context & hooks
│   └── queries.ts           # GraphQL queries & mutations
└── screens/
    ├── index.ts             # Screen exports
    ├── LoginScreen.tsx      # Authentication screen
    ├── HomeScreen.tsx       # Dashboard with exercises & stats
    ├── ExerciseDetailScreen.tsx  # Exercise instructions
    ├── ExerciseSessionScreen.tsx # Exercise performance (placeholder)
    └── ProfileScreen.tsx    # User profile & settings
```

---

## 🔐 Authentication Strategy

### Auth Context (`lib/auth-context.tsx`)
- **Persistent Storage**: Uses AsyncStorage for token & user data
- **Automatic Rehydration**: Loads auth state on app start
- **Token Management**: JWT tokens stored securely
- **Clean Logout**: Clears storage and Apollo cache

### Auth Flow
1. User logs in → Token stored in AsyncStorage
2. Apollo client reads token → Adds to Authorization header
3. All GraphQL requests authenticated automatically
4. Logout → Clear storage & cache → Return to login

### Usage Example
```typescript
const { user, isAuthenticated, login, logout } = useAuth();

// Login
await login('patient@example.com', 'password');

// Access user data
console.log(user.name, user.role);

// Logout
await logout();
```

---

## 📱 Screen Architecture

### 1. LoginScreen
- **Purpose**: User authentication
- **Features**:
  - Email/password input
  - Quick login buttons (MVP only)
  - Error handling
  - Loading states
- **Test Credentials**:
  - Patient: `patient@example.com` / `password`
  - Therapist: `therapist@example.com` / `password`

### 2. HomeScreen
- **Purpose**: Main dashboard after login
- **Features**:
  - User greeting & profile access
  - Stats card (sessions, avg score, total reps)
  - Available exercises list
  - Recent sessions history
  - Empty states for new users
- **Role-Based Display**: Same for both therapists and patients (MVP)

### 3. ExerciseDetailScreen
- **Purpose**: Exercise instructions & preparation
- **Features**:
  - Exercise description
  - Step-by-step instructions
  - Form guidelines (ideal angles)
  - Tips for pose detection
  - Start exercise button

### 4. ExerciseSessionScreen
- **Purpose**: Live exercise performance
- **Current State**: Placeholder with manual controls
- **MVP Features**:
  - Manual rep counter
  - Start/pause controls
  - Finish and log session
- **Week 2-3 Implementation**:
  - Camera integration
  - MediaPipe pose detection
  - Real-time feedback
  - Automatic rep counting

### 5. ProfileScreen
- **Purpose**: User settings & account info
- **Features**:
  - User details display
  - Account information
  - Settings menu (placeholders)
  - Logout functionality

---

## 🧭 Navigation System

### Simple State-Based Navigation (MVP)
```typescript
type Screen = 
  | { type: 'home' }
  | { type: 'exercise-detail'; exerciseId: string }
  | { type: 'exercise-session'; exerciseId: string }
  | { type: 'profile' }
  | { type: 'sessions' };
```

**Why Not React Navigation?**
- Simplified for MVP speed
- No extra dependencies
- Easy to upgrade later
- Sufficient for 5 screens

**Future Enhancement**: Migrate to React Navigation for:
- Deep linking
- Tab navigation
- Stack navigation with gestures
- Better state persistence

---

## 🔌 Apollo Client Integration

### Configuration (`lib/apollo-client.ts`)
```typescript
- HTTP Link: Connects to GraphQL API
- Auth Link: Adds JWT token to headers
- Cache: InMemoryCache with type policies
- Error Handling: Network + GraphQL errors
```

### Auth Header Injection
```typescript
const authLink = setContext(async (_, { headers }) => {
  const token = await AsyncStorage.getItem('@physio_ai:auth_token');
  return {
    headers: {
      ...headers,
      authorization: token ? `Bearer ${token}` : '',
    },
  };
});
```

### Usage in Components
```typescript
import { useQuery, useMutation } from '@apollo/client';
import { GET_EXERCISES, LOG_SESSION } from '../lib/queries';

// Query
const { data, loading, error } = useQuery(GET_EXERCISES);

// Mutation
const [logSession] = useMutation(LOG_SESSION);
await logSession({ variables: { input: { ... } } });
```

---

## 📦 GraphQL Operations

### Queries
- `GET_ME`: Current user info
- `GET_EXERCISES`: Available exercises
- `GET_SESSIONS`: User's session history
- `GET_SESSION`: Single session details

### Mutations
- `LOGIN`: Authenticate user
- `REGISTER`: Create new user
- `LOG_SESSION`: Save exercise session

---

## 🎨 Design System

### Color Palette
- **Primary**: `#143055` (Dark blue)
- **Accent**: `#007AFF` (iOS blue)
- **Success**: `#34c759` (Green)
- **Warning**: `#ff9500` (Orange)
- **Error**: `#ff3b30` (Red)
- **Background**: `#f5f5f5` (Light gray)

### Typography
- **Title**: 32px, bold
- **Heading**: 24px, semibold
- **Body**: 16px, regular
- **Caption**: 14px, regular

### Spacing
- **XS**: 4px
- **SM**: 8px
- **MD**: 16px
- **LG**: 24px
- **XL**: 32px

---

## 🚀 Next Steps (Week 2-3)

### Camera & Pose Detection
1. **Install Dependencies**:
   ```bash
   npx expo install expo-camera
   npm install @tensorflow/tfjs @tensorflow/tfjs-react-native @tensorflow-models/pose-detection
   ```

2. **Implement Components**:
   - `CameraView`: Camera feed component
   - `PoseDetector`: MediaPipe integration
   - `SkeletonOverlay`: Visual skeleton display
   - `FormEvaluator`: Heuristic rules engine

3. **Update ExerciseSessionScreen**:
   - Replace placeholder with live camera
   - Add real-time pose detection
   - Implement form feedback
   - Auto rep counting

### State Management (Optional)
- Consider Redux or Zustand if state complexity grows
- Current Context API sufficient for MVP

### Offline Support
- Implement offline queue for session logging
- Cache exercise data locally
- Sync when connection restored

---

## 🧪 Testing Strategy

### Unit Tests
```typescript
// Test auth context
test('login stores token', async () => {
  const { result } = renderHook(() => useAuth());
  await act(() => result.current.login('test@example.com', 'password'));
  expect(result.current.isAuthenticated).toBe(true);
});
```

### Integration Tests
- Login flow end-to-end
- Exercise session creation
- Navigation between screens

### E2E Tests (Future)
- Detox or Maestro for full app testing

---

## 📝 Code Quality

### ESLint
- Enforce TypeScript strict mode
- React hooks rules
- Accessibility rules

### TypeScript
- Strict type checking enabled
- No implicit any
- Interface for all props

### Performance
- Memoize expensive computations
- Lazy load screens if needed
- Optimize FlatList rendering

---

## 🔧 Configuration

### Environment Variables
Create `.env` file:
```
GRAPHQL_API_URL=http://localhost:4000/graphql
```

### Metro Config
Already configured for SVG and custom extensions

---

## 📚 Resources

- [Expo Documentation](https://docs.expo.dev/)
- [React Native Docs](https://reactnative.dev/)
- [Apollo Client React](https://www.apollographql.com/docs/react/)
- [MediaPipe Pose](https://developers.google.com/mediapipe/solutions/vision/pose_landmarker)

---

**Status**: ✅ MVP Structure Complete
**Next**: Week 2 - Pose Detection Implementation
