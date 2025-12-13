# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working in the **clinician-web frontend application** (`apps/clinician-web/`).

## Working Directory Context

**Current Application:** Next.js 15 Web Application (React 19 + TypeScript + TailwindCSS + Apollo Client)

**Important:** This CLAUDE.md assumes you are working from `/apps/clinician-web/`. Commands are relative to this directory unless otherwise specified.

## Quick Start Commands

```bash
# Development (from this directory)
npm run dev              # Start Next.js dev server on http://localhost:3000

# Building (from this directory)
npm run build            # Build for production

# Testing (from this directory)
npm test                 # Run Jest tests
npm test -- --watch      # Run tests in watch mode

# From monorepo root (if needed)
npm run dev:web          # Start frontend dev server
npm run build:web        # Build libs + frontend
```

## Application Architecture

### Tech Stack

- **Next.js 15**: React framework with App Router
- **React 19**: UI library
- **TypeScript**: Type safety
- **TailwindCSS**: Utility-first styling
- **Apollo Client**: GraphQL state management
- **shadcn/ui**: UI component library (via `@physio-ai/ui`)
- **MediaPipe Pose**: Client-side pose detection (WASM)
- **Three.js**: 3D skeleton visualization for ROM replay
- **Web Crypto API**: Client-side encryption (AES-256-GCM)
- **Jest + Testing Library**: Testing framework

### Directory Structure

```
apps/clinician-web/
├── src/
│   ├── app/                          # Next.js App Router pages
│   │   ├── layout.tsx                # Root layout (providers setup)
│   │   ├── page.tsx                  # Home page
│   │   ├── global.css                # Global styles + Tailwind
│   │   ├── login/
│   │   ├── onboarding/
│   │   ├── dashboard/
│   │   ├── patients/
│   │   │   ├── page.tsx              # Patients list
│   │   │   └── [id]/page.tsx         # Patient detail
│   │   ├── exercises/
│   │   ├── prescriptions/
│   │   ├── rom-analysis/
│   │   ├── patient/                  # Patient-facing routes
│   │   └── api/                      # API routes
│   ├── components/
│   │   ├── layout/
│   │   │   ├── MainLayout.tsx        # App layout (header + sidebar)
│   │   │   ├── Header.tsx
│   │   │   └── Sidebar.tsx
│   │   ├── auth/
│   │   │   └── ProtectedRoute.tsx    # Auth guard HOC
│   │   ├── patients/
│   │   │   ├── CreatePatientModal.tsx
│   │   │   └── EditPatientModal.tsx
│   │   ├── exercises/
│   │   │   ├── ExerciseLibrary.tsx
│   │   │   └── CreateExerciseModal.tsx
│   │   └── rom/
│   │       ├── ROMCaptureModal.tsx   # Live pose detection
│   │       └── ROMReplayModal.tsx    # 3D skeleton playback
│   ├── lib/
│   │   ├── apollo-client.tsx         # GraphQL client setup
│   │   ├── graphql-queries.ts        # All queries/mutations
│   │   ├── encryption/
│   │   │   └── keyframe-encryption.ts # AES-256-GCM encryption
│   │   ├── mediapipe/
│   │   │   ├── pose-landmarker.ts    # MediaPipe Tasks Vision singleton
│   │   │   └── use-pose-landmarker.ts # React hook for pose detection
│   │   └── rom/
│   │       ├── movement-config.ts    # Data-driven movement configs
│   │       └── angle-calculator.ts   # Biomechanical calculations
│   ├── contexts/
│   │   └── AuthContext.tsx           # Authentication state
│   ├── middleware.ts                 # Request middleware (IP filtering)
│   └── test-setup.ts                 # Jest test configuration
├── public/                            # Static assets
├── .next/                             # Build output (gitignored)
├── next.config.js
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
└── jest.config.ts
```

## Next.js App Router Patterns

### Routing Convention

- **Pages:** `src/app/[route]/page.tsx`
- **Layouts:** `src/app/[route]/layout.tsx`
- **Dynamic routes:** `src/app/patients/[id]/page.tsx`
- **Route groups:** `src/app/(auth)/login/page.tsx` (not used yet)

### Page Component Pattern

```typescript
'use client';  // All pages are client components

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { MainLayout } from '@/components/layout/MainLayout';

export default function MyPage() {
  return (
    <ProtectedRoute>
      <MainLayout currentPath="/my-page">
        {/* Page content */}
      </MainLayout>
    </ProtectedRoute>
  );
}
```

### Import Alias

Use `@/` for all local imports:
```typescript
import { Component } from '@/components/...';
import { util } from '@/lib/...';
import { useAuth } from '@/contexts/AuthContext';
```

## State Management

### Authentication (AuthContext)

**Location:** `src/contexts/AuthContext.tsx`

**Usage:**
```typescript
import { useAuth } from '@/contexts/AuthContext';

function MyComponent() {
  const { user, isAuthenticated, login, logout } = useAuth();

  // user: { id, email, name, role, organizationId } | null
  // isAuthenticated: boolean
  // login(email, password): Promise<void>
  // logout(): void
}
```

**Storage:** JWT tokens in localStorage
- `token`: Access token (short-lived)
- `refreshToken`: Refresh token (long-lived)
- Auto-validates on app load

### GraphQL State (Apollo Client)

**Location:** `src/lib/apollo-client.tsx`

**Client Configuration:**
- HTTP link to backend GraphQL API
- Auth link: Auto-adds JWT to requests
- InMemoryCache for query results
- Fetch policy: `network-only` (always fresh data)

**Usage Pattern:**
```typescript
import { useQuery, useMutation } from '@apollo/client';
import { GET_PATIENTS, CREATE_PATIENT_MUTATION } from '@/lib/graphql-queries';

function MyComponent() {
  // Reading data
  const { data, loading, error } = useQuery(GET_PATIENTS);

  // Writing data
  const [createPatient, { loading: mutationLoading }] = useMutation(
    CREATE_PATIENT_MUTATION,
    {
      refetchQueries: [{ query: GET_PATIENTS }],  // Auto-refresh
      onCompleted: () => { /* success */ }
    }
  );

  // Call mutation
  await createPatient({ variables: { input: { ... } } });
}
```

### Local UI State

- Component-level: `useState()` for modals, forms, filters
- No global state management (Redux/Zustand)
- Form state: Direct component state (not centralized)

## GraphQL Integration

### Query Organization (graphql-queries.ts)

**All GraphQL operations centralized in:** `src/lib/graphql-queries.ts`

**Categories:**
- Authentication: `AUTHENTICATE_MUTATION`, `LOGOUT_MUTATION`, `ME_QUERY`
- Users: `GET_USERS`, `CREATE_USER_MUTATION`
- Patients: `GET_PATIENTS`, `GET_PATIENT`, `CREATE_PATIENT_MUTATION`
- Exercises: `GET_EXERCISES`, `CREATE_EXERCISE_MUTATION`
- Prescriptions: `GET_EXERCISE_PRESCRIPTIONS`, `CREATE_EXERCISE_PRESCRIPTION_MUTATION`
- ROM: `GET_ROM_SESSIONS`, `CREATE_ROM_SESSION_MUTATION`, `CREATE_ROM_KEYFRAMES_MUTATION`

**Pattern:**
```typescript
export const GET_PATIENTS = gql`
  query GetPatients {
    patients {
      id
      firstName
      lastName
      dateOfBirth
      assignedClinician { id name }
    }
  }
`;

export const CREATE_PATIENT_MUTATION = gql`
  mutation CreatePatient($input: CreatePatientInput!) {
    createPatient(input: $input) {
      id
      firstName
      lastName
    }
  }
`;
```

### Refetch Pattern

**Important:** Use `refetchQueries` to update lists after mutations

```typescript
const [createPatient] = useMutation(CREATE_PATIENT_MUTATION, {
  refetchQueries: [{ query: GET_PATIENTS }],  // Auto-refresh patient list
});
```

## Component Patterns

### Modal Components

**Standard Pattern:**
```typescript
interface ModalProps {
  open: boolean;
  onClose: () => void;
  // entity-specific props (e.g., patientId for edit)
}

export function MyModal({ open, onClose }: ModalProps) {
  const [formData, setFormData] = useState({});
  const [mutation, { loading }] = useMutation(MUTATION, {
    refetchQueries: [{ query: LIST_QUERY }],
    onCompleted: () => {
      onClose();
      setFormData({});  // Reset form
    }
  });

  const handleSubmit = async () => {
    await mutation({ variables: { input: formData } });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      {/* Form content */}
    </Dialog>
  );
}
```

**Modal Locations:**
- `components/patients/CreatePatientModal.tsx`
- `components/patients/EditPatientModal.tsx`
- `components/exercises/CreateExerciseModal.tsx`
- `components/rom/ROMCaptureModal.tsx`
- `components/rom/ROMReplayModal.tsx`

### Protected Route Pattern

**All authenticated pages must use:**
```typescript
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

export default function Page() {
  return (
    <ProtectedRoute>
      {/* Page content */}
    </ProtectedRoute>
  );
}
```

**How it works:**
- Checks `isAuthenticated` from AuthContext
- Redirects to `/login` if not authenticated
- Shows loading state during check

### Layout Pattern

**Standard authenticated page layout:**
```typescript
import { MainLayout } from '@/components/layout/MainLayout';

<MainLayout currentPath="/patients">
  {/* Page content */}
</MainLayout>
```

**MainLayout includes:**
- Header (top navigation with user menu)
- Sidebar (left navigation with active state)
- Content area (responsive with padding)

## Special Features

### MediaPipe Pose Detection (ROM Capture)

**Architecture:** MediaPipe Tasks Vision API (upgraded from legacy @mediapipe/pose)

**Files:**
- `src/lib/mediapipe/pose-landmarker.ts` - Singleton PoseLandmarker with lazy initialization
- `src/lib/mediapipe/use-pose-landmarker.ts` - React hook with lifecycle management
- `src/lib/rom/capture-readiness.ts` - Position validation and ready signal detection

**Hook API:**
```typescript
import { usePoseLandmarker } from '@/lib/mediapipe/use-pose-landmarker';

function ROMCapture() {
  const {
    isInitialized,
    isRunning,
    currentFrame,
    error,
    initialize,
    startCamera,
    stopCamera,
    detectFrame,
    cleanup,
  } = usePoseLandmarker();

  // 1. Initialize MediaPipe (loads WASM + model)
  useEffect(() => {
    initialize();
  }, [initialize]);

  // 2. Start camera when initialized
  useEffect(() => {
    if (isInitialized && videoRef.current) {
      startCamera(videoRef.current);
    }
  }, [isInitialized, startCamera]);

  // 3. Access current frame (updates on each detection)
  // currentFrame: { landmarks, timestamp, confidence }

  // 4. Cleanup on unmount
  useEffect(() => () => cleanup(), [cleanup]);
}
```

**Key Concepts:**
- Uses @mediapipe/tasks-vision (Tasks Vision API)
- Loads WASM from CDN (jsdelivr.net)
- Synchronous detection (no callback-based API)
- Detects 33 landmarks (nose, shoulders, elbows, wrists, hips, knees, ankles, etc.)
- Runs entirely client-side (no video transmission)
- Returns confidence scores for each landmark
- Used in `CaptureScreenV2.tsx` with 5-phase capture workflow

### Client-Side Encryption (HIPAA Compliance)

**Location:** `src/lib/encryption/keyframe-encryption.ts`

**API:**
```typescript
import { encryptKeyframes, decryptKeyframes } from '@/lib/encryption/keyframe-encryption';

// Encrypt before sending to backend
const encryptedPayload = await encryptKeyframes(
  poseFrames,           // Array of pose frames
  organizationId,       // For key derivation
  patientId
);

// Decrypt for replay/analysis
const { frames, metadata } = await decryptKeyframes(
  encryptedPayload,
  organizationId
);
```

**Encryption Details:**
- Algorithm: AES-256-GCM
- Key derivation: From organization ID (MVP approach - should use KMS later)
- Uses Web Crypto API (browser native)
- Payload includes: encrypted data, IV, salt, version
- Frontend encrypts → Backend stores encrypted → Frontend decrypts for replay

**Security Flow:**
1. Browser captures pose keyframes (no video)
2. Client encrypts keyframes with AES-256-GCM
3. Client sends encrypted payload to backend
4. Backend stores encrypted (never decrypts)
5. Client fetches encrypted payload for replay
6. Client decrypts with organization key

### ROM Movement Configuration (Data-Driven)

**Location:** `src/lib/rom/movement-config.ts`

**Pattern:** Each movement type has complete configuration

```typescript
export const MOVEMENT_CONFIGS: Record<MovementType, MovementConfig> = {
  'shoulder-flexion': {
    id: 'shoulder-flexion',
    name: 'Shoulder Flexion',
    joint: 'shoulder',
    plane: 'sagittal',
    side: 'right',

    // How to calculate angle
    calculationType: 'three-point',
    landmarks: {
      point1: LANDMARK_INDICES.RIGHT_HIP,
      vertex: LANDMARK_INDICES.RIGHT_SHOULDER,
      point2: LANDMARK_INDICES.RIGHT_WRIST
    },

    // Detection thresholds
    startingPose: { minAngle: 170, maxAngle: 190, stabilityFrames: 10 },
    completion: { minAngle: 150, stabilityFrames: 15 },

    // Clinical reference ranges
    clinicalRanges: {
      normal: { min: 150, max: 180 },
      functional: { min: 120, max: 149 },
      limited: { min: 90, max: 119 },
      severe: { min: 0, max: 89 }
    },

    // User instructions
    instructions: {
      setup: ['Stand sideways to camera', 'Keep arm straight'],
      movement: 'Raise your arm forward as high as comfortable',
      cameraPlacement: 'Position camera to your right side',
      commonMistakes: ['Bending elbow', 'Rotating torso']
    }
  }
};
```

**Usage in Components:**
```typescript
import { getMovementConfig } from '@/lib/rom/movement-config';

const config = getMovementConfig('shoulder-flexion');
const isStartingPose = angle >= config.startingPose.minAngle;
const isComplete = angle >= config.completion.minAngle;
```

**Supported Movements:**
- Shoulder: flexion, abduction, external rotation, internal rotation
- Elbow: flexion
- Knee: flexion, extension
- Hip: flexion, abduction

**Adding New Movement:**
1. Add new `MovementType` to type definition
2. Add complete config object to `MOVEMENT_CONFIGS`
3. No code changes needed - UI reads from config

### Angle Calculation (Biomechanics)

**Location:** `src/lib/rom/angle-calculator.ts`

**Standard Formula:**
```typescript
// 3-point angle (e.g., hip-shoulder-wrist for shoulder flexion)
const angle = Math.acos(
  (v1 · v2) / (|v1| * |v2|)
) * 180 / Math.PI;
```

**Joint-Specific Functions:**
- `calculateKneeAngle(landmarks, side)`
- `calculateShoulderAngle(landmarks, side, movement)`
- `calculateElbowAngle(landmarks, side)`

**Usage:**
```typescript
import { calculateKneeAngle } from '@/lib/rom/angle-calculator';

const angle = calculateKneeAngle(frame.landmarks, 'right');
```

## Styling

### TailwindCSS

**Configuration:** `tailwind.config.js`
- Extends shadcn/ui color system
- Custom animations for AI-themed effects
- Responsive breakpoints: sm, md, lg, xl, 2xl

**Global Styles:** `src/app/global.css`
- Tailwind base, components, utilities
- Custom utility classes (scrollbar-thin, app-container)
- AI-themed animations (ai-glow, ai-pulse, ai-neural, ai-matrix)

**Color System:**
- Uses CSS variables (HSL format)
- Semantic colors: primary, secondary, destructive, muted, accent
- Dark mode support (via CSS variables)

### Component Library

**Shared UI:** `@physio-ai/ui` (shadcn/ui based)

**Common components:**
```typescript
import {
  Button,
  Card,
  Dialog,
  Input,
  Label,
  Select,
  Textarea,
  // ... 21 total components
} from '@physio-ai/ui';
```

### Responsive Design

- Mobile-first approach
- Sidebar hidden on mobile: `hidden md:flex`
- Grid layouts adapt: `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3`
- Header responsive: hamburger menu on mobile

## Testing

### Running Tests

```bash
# From this directory (apps/clinician-web/)
npm test                    # All tests (2 tests)
npm test -- --watch         # Watch mode
npm test -- --coverage      # With coverage
npm test CreatePatientModal # Specific test

# From monorepo root
npm test -w @physio-ai/clinician-web  # Run frontend tests only
```

**Test Suite:** 2 tests (basic setup verification)
- Test environment properly configured
- React elements can be created
- **Note:** Comprehensive component tests coming in future iterations

### Test Configuration (jest.config.ts)

- **Test environment:** jsdom (browser simulation)
- **Transform:** ts-jest for TypeScript
- **Setup file:** `src/test-setup.ts` (mocks Next.js APIs)
- **Module mapping:** Resolves `@/*` and workspace packages

### Test Setup Mocks (test-setup.ts)

**Mocked APIs:**
- `next/navigation`: useRouter, useSearchParams, usePathname
- `next/image`: Mocked to `<img>` tag
- `window.matchMedia`: For responsive design
- `window.localStorage`: Memory-backed mock
- `global.fetch`: Jest mock function

### Writing Tests

```typescript
import { render, screen, fireEvent } from '@testing-library/react';
import { CreatePatientModal } from './CreatePatientModal';

describe('CreatePatientModal', () => {
  it('should render form fields', () => {
    render(<CreatePatientModal open={true} onClose={jest.fn()} />);
    expect(screen.getByLabelText('First Name')).toBeInTheDocument();
  });

  it('should submit form data', async () => {
    const onClose = jest.fn();
    render(<CreatePatientModal open={true} onClose={onClose} />);

    fireEvent.change(screen.getByLabelText('First Name'), {
      target: { value: 'John' }
    });

    fireEvent.click(screen.getByText('Create Patient'));

    // Assert mutation called
    // Assert onClose called
  });
});
```

## Build & Deployment

### Next.js Configuration (next.config.js)

**Key Settings:**
```javascript
{
  transpilePackages: [         // Workspace packages to transpile
    '@physio-ai/ui',
    '@physio-ai/types',
    '@physio-ai/utils',
    '@physio-ai/auth',
    '@physio-ai/ml'
  ],
  typescript: {
    ignoreBuildErrors: true    // MVP: strict mode disabled
  },
  eslint: {
    ignoreDuringBuilds: true   // MVP: linting disabled during build
  }
}
```

### Building for Production

```bash
npm run build  # Builds to .next/ directory
```

**Build Process:**
1. Validates workspace dependencies are built
2. Compiles TypeScript
3. Bundles with Next.js compiler (SWC)
4. Generates static assets
5. Optimizes for production

### Vercel Deployment

**Build command:** `npm run build:web`
**Output directory:** `apps/clinician-web/.next`
**Deploys automatically from:** `main` branch

## Environment Variables

**Required `.env.local`:**
```env
NEXT_PUBLIC_API_URL=http://localhost:4000/graphql
```

**Optional:**
```env
NODE_ENV=development
ALLOWED_IPS=127.0.0.1,localhost  # For middleware IP filtering
```

**Important:**
- `NEXT_PUBLIC_*` variables are embedded in client bundle
- All other variables only available in server components/API routes

## Common Development Workflows

### Adding a New Page

1. Create page file:
```typescript
// src/app/my-page/page.tsx
'use client';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { MainLayout } from '@/components/layout/MainLayout';

export default function MyPage() {
  return (
    <ProtectedRoute>
      <MainLayout currentPath="/my-page">
        <h1>My Page</h1>
      </MainLayout>
    </ProtectedRoute>
  );
}
```

2. Add navigation item to Sidebar:
```typescript
// src/components/layout/Sidebar.tsx
const navItems = [
  // ...
  { path: '/my-page', label: 'My Page', icon: Icon }
];
```

### Adding a GraphQL Query

1. Define in `graphql-queries.ts`:
```typescript
export const GET_MY_DATA = gql`
  query GetMyData {
    myData { id name }
  }
`;
```

2. Use in component:
```typescript
import { useQuery } from '@apollo/client';
import { GET_MY_DATA } from '@/lib/graphql-queries';

const { data, loading, error } = useQuery(GET_MY_DATA);
```

### Creating a Modal Component

1. Create component:
```typescript
// src/components/my-feature/MyModal.tsx
'use client';

import { Dialog } from '@physio-ai/ui';
import { useMutation } from '@apollo/client';

export function MyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [mutation] = useMutation(MY_MUTATION, {
    refetchQueries: [{ query: MY_LIST_QUERY }],
    onCompleted: onClose
  });

  return (
    <Dialog open={open} onOpenChange={onClose}>
      {/* Content */}
    </Dialog>
  );
}
```

2. Use in page:
```typescript
const [modalOpen, setModalOpen] = useState(false);

<Button onClick={() => setModalOpen(true)}>Open Modal</Button>
<MyModal open={modalOpen} onClose={() => setModalOpen(false)} />
```

## Key Conventions & Gotchas

1. **All pages use `'use client'`** - App Router pages are client components
2. **Always wrap authenticated pages in `ProtectedRoute`** - Security requirement
3. **Use `MainLayout` for consistent header/sidebar** - Standard app structure
4. **Import with `@/` alias** - Never use relative imports like `../../../`
5. **GraphQL queries centralized** - All in `graphql-queries.ts`, not inline
6. **Use `refetchQueries` for list updates** - Auto-refresh after mutations
7. **Modal state in parent component** - Modal doesn't manage own open/close
8. **Encryption happens client-side** - Backend never sees unencrypted ROM data
9. **Movement config is data-driven** - Don't hardcode thresholds in components
10. **Build libs before building frontend** - Workspace dependencies must be compiled

## File Locations Reference

| Purpose | Location |
|---------|----------|
| Pages | `src/app/*/page.tsx` |
| Layouts | `src/components/layout/` |
| Auth | `src/contexts/AuthContext.tsx` |
| GraphQL | `src/lib/apollo-client.tsx`, `src/lib/graphql-queries.ts` |
| Encryption | `src/lib/encryption/keyframe-encryption.ts` |
| MediaPipe | `src/lib/mediapipe/pose-landmarker.ts`, `src/lib/mediapipe/use-pose-landmarker.ts` |
| ROM Config | `src/lib/rom/movement-config.ts` |
| Modals | `src/components/*/` (organized by feature) |
| Global CSS | `src/app/global.css` |
| Tests | `src/**/*.test.tsx` |

## Notes for AI Assistants

1. **Movement config is the source of truth** - Don't duplicate thresholds
2. **Encryption is client-side** - Backend stores encrypted, frontend encrypts/decrypts
3. **MediaPipe loads from CDN** - Not bundled with app
4. **Apollo Client auto-manages cache** - Use `refetchQueries` for manual refresh
5. **JWT in localStorage** - Not cookies, not sessionStorage
6. **All pages need auth check** - Use `ProtectedRoute` wrapper
7. **Workspace dependencies must be built** - Run `npm run build:libs` from root
8. **Tailwind classes preferred** - Minimize custom CSS
9. **shadcn/ui via workspace** - Import from `@physio-ai/ui`, not directly
10. **Next.js 15 App Router** - Not pages directory, not Next.js 13
