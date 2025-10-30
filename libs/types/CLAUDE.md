# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working in the **types library** (`libs/types/`).

## Working Directory Context

**Current Library:** @physio-ai/types
**Purpose:** Shared TypeScript type definitions for the entire monorepo
**Status:** ✅ Active - Core Infrastructure

**Important:** This is a type-only library with no runtime code. It exports interfaces, types, and enums used by both backend and frontend.

## Quick Commands

```bash
# Build (from this directory)
npm run build

# Build (from monorepo root)
npm run build:types

# Test (from this directory)
npm test

# Lint (from this directory)
npm run lint
```

## Library Structure

```
libs/types/
├── src/
│   ├── index.ts              # Main export barrel (re-exports everything)
│   ├── lib/
│   │   ├── types.ts          # Core types (289 lines)
│   │   └── rom-types.ts      # ROM-specific types (176 lines)
├── dist/                      # Compiled output (gitignored)
│   ├── index.d.ts
│   ├── index.js
│   └── lib/
├── package.json
├── tsconfig.json              # Root config
├── tsconfig.lib.json          # Build config
└── tsconfig.spec.json         # Test config
```

## Core Type Categories

### 1. User & Authentication Types

**Location:** `src/lib/types.ts`

```typescript
// Enums
export enum UserRole {
  CLINICIAN = 'CLINICIAN',
  CLINIC_ADMIN = 'CLINIC_ADMIN',
  PATIENT = 'PATIENT'
}

// Core User type
export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  organizationId?: string;
}

// Authentication
export interface AuthPayload {
  token: string;
  refreshToken: string;
  user: User;
}

// Input types for mutations
export interface CreateUserInput {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  organizationId?: string;
}

export interface UpdateUserInput {
  name?: string;
  email?: string;
  password?: string;
  role?: UserRole;
}
```

### 2. Exercise & ROM Types

**Location:** `src/lib/types.ts`

```typescript
export interface Exercise {
  id: string;
  name: string;
  description: string;
  cameraAngles?: CameraAngle[];
  jointAngles?: JointAngleRange[];
}

export interface CameraAngle {
  angle: string;
  position: string;
  description?: string;
}

export interface JointAngleRange {
  joint: string;
  minAngle: number;
  maxAngle: number;
  targetAngle?: number;
}
```

### 3. Keyframe & Pose Detection Types

**Location:** `src/lib/types.ts`

```typescript
export interface Keypoint {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
  score?: number;
  name?: string;
}

export interface KeyframeMoment {
  id: string;
  exerciseId: string;
  sessionId?: string;
  timestamp: number;
  keypoints: Keypoint[];
  momentType: MomentType;
  metadata?: Record<string, any>;
}

export enum MomentType {
  START = 'START',
  PEAK = 'PEAK',
  END = 'END',
  ERROR = 'ERROR'
}
```

### 4. Session & Logging Types

**Location:** `src/lib/types.ts`

```typescript
export interface ExerciseSession {
  id: string;
  userId: string;
  exerciseId: string;
  startTime: Date;
  endTime?: Date;
  keyframeMoments?: KeyframeMoment[];
  repetitions?: number;
  quality?: number;
  notes?: string;
}

export interface LogSessionInput {
  exerciseId: string;
  keyframeMoments: Omit<KeyframeMoment, 'id'>[];
  repetitions?: number;
  quality?: number;
  notes?: string;
}
```

### 5. Clinical Documentation Types

**Location:** `src/lib/types.ts`

```typescript
export interface SOAPNote {
  id: string;
  patientId: string;
  clinicianId: string;
  sessionId?: string;
  subjective: string;
  objective: string;
  assessment: string;
  plan: string;
  createdAt: Date;
  updatedAt?: Date;
}

export interface ROMAnalysis {
  id: string;
  patientId: string;
  sessionId: string;
  joint: string;
  angle: number;
  quality: number;
  timestamp: Date;
  notes?: string;
}
```

### 6. Camera Calibration Types

**Location:** `src/lib/types.ts`

```typescript
export interface CameraCalibration {
  cameraId: string;
  focalLength: { x: number; y: number };
  principalPoint: { x: number; y: number };
  distortionCoefficients?: number[];
  resolution: { width: number; height: number };
}

export interface StereoCameraSetup {
  leftCamera: CameraInfo;
  rightCamera: CameraInfo;
  baseline: number;
  rotationMatrix?: number[][];
  translationVector?: number[];
}

export interface CameraInfo {
  id: string;
  calibration: CameraCalibration;
  position?: { x: number; y: number; z: number };
  orientation?: { pitch: number; yaw: number; roll: number };
}
```

### 7. API Response Types

**Location:** `src/lib/types.ts`

```typescript
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, any>;
  statusCode?: number;
}

export class PhysioAIError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'PhysioAIError';
  }
}
```

### 8. GraphQL Context Types

**Location:** `src/lib/types.ts`

```typescript
export interface GraphQLContext {
  user?: User;
  token?: string;
}

export type GraphQLResolver<TArgs = any, TReturn = any> = (
  parent: any,
  args: TArgs,
  context: GraphQLContext,
  info: any
) => Promise<TReturn> | TReturn;
```

## ROM-Specific Types (Advanced)

**Location:** `src/lib/rom-types.ts`

### 1. ROM Measurement Types

```typescript
export interface ROMMeasurement {
  id: string;
  sessionId: string;
  patientId: string;
  clinicianId: string;
  joint: string;
  movementType: string;
  angleValues: JointAngleMeasurement[];
  timestamp: Date;
  qualityScore: number;
  notes?: string;
}

export interface JointAngleMeasurement {
  angle: number;
  timestamp: number;
  confidence: number;
  landmarkPositions?: Pose3D;
  qualityFlags?: string[];
}
```

### 2. 3D Pose Types

```typescript
export interface Pose3D {
  keypoints: Keypoint3D[];
  timestamp: number;
  confidence: number;
}

export interface Keypoint3D {
  name: string;
  position: { x: number; y: number; z: number };
  visibility: number;
  confidence: number;
}

export interface StereoKeypoints {
  leftView: Pose3D;
  rightView: Pose3D;
  reconstructed3D?: Pose3D;
  triangulationQuality?: number;
}
```

### 3. Camera Mathematics Types

```typescript
export interface CameraMatrix {
  fx: number;  // Focal length x
  fy: number;  // Focal length y
  cx: number;  // Principal point x
  cy: number;  // Principal point y
  k1?: number; // Radial distortion
  k2?: number;
  p1?: number; // Tangential distortion
  p2?: number;
}

export interface StereoCalibration {
  leftCamera: CameraMatrix;
  rightCamera: CameraMatrix;
  rotationMatrix: number[][];  // 3x3 rotation
  translationVector: number[]; // 3x1 translation
  essentialMatrix?: number[][];
  fundamentalMatrix?: number[][];
  reprojectionError?: number;
}

export interface TriangulationResult {
  point3D: { x: number; y: number; z: number };
  reprojectionError: number;
  confidence: number;
  usedCameras: string[];
}
```

### 4. Movement Analysis Types

```typescript
export interface MovementAnalysis {
  movementType: string;
  peakAngle: number;
  rangeOfMotion: number;
  velocity: number[];
  acceleration: number[];
  keyMoments: KeyMoment[];
  qualityScore: number;
  deviations?: string[];
}

export interface KeyMoment {
  type: 'start' | 'peak' | 'end' | 'compensation';
  timestamp: number;
  angle: number;
  description?: string;
  keypoints?: Pose3D;
}
```

### 5. Clinical Assessment Types

```typescript
export interface ClinicalAssessment {
  patientId: string;
  date: Date;
  findings: ClinicalFinding[];
  interpretation: string;
  recommendations: string[];
  followUpDate?: Date;
}

export interface ClinicalFinding {
  joint: string;
  measurement: ROMMeasurement;
  normalRange: { min: number; max: number };
  actualValue: number;
  deviation: number;
  severity: 'normal' | 'mild' | 'moderate' | 'severe';
  notes?: string;
}
```

### 6. Exercise Protocol Types

```typescript
export interface ExerciseProtocol {
  id: string;
  name: string;
  joint: string;
  movementType: string;
  requiredViews: string[];
  measurementPoints: MeasurementPoint[];
  normalRanges: { min: number; max: number };
  instructions: string[];
}

export interface MeasurementPoint {
  name: string;
  landmarkTriple: [string, string, string];  // [point1, vertex, point2]
  expectedAngle?: number;
  toleranceRange?: number;
}
```

## Usage Examples

### Backend Usage

```typescript
import { User, UserRole, AuthPayload, GraphQLContext } from '@physio-ai/types';

// Type a resolver
const getUser: GraphQLResolver<{ id: string }, User> = async (
  _parent,
  { id },
  context: GraphQLContext
) => {
  // Implementation
};

// Type a database result
const dbUser: User = {
  id: '123',
  email: 'user@example.com',
  name: 'John Doe',
  role: UserRole.CLINICIAN,
  organizationId: 'org-456'
};
```

### Frontend Usage

```typescript
import { User, Exercise, ROMMeasurement } from '@physio-ai/types';

// Type component props
interface PatientCardProps {
  user: User;
  exercises: Exercise[];
}

// Type state
const [romData, setRomData] = useState<ROMMeasurement | null>(null);
```

## Adding New Types

1. **Determine category** - Core types vs ROM-specific

2. **Add to appropriate file:**
   - General types → `src/lib/types.ts`
   - ROM/3D/camera types → `src/lib/rom-types.ts`

3. **Export from index.ts:**
   ```typescript
   // src/index.ts
   export * from './lib/types.js';
   export * from './lib/rom-types.js';
   ```

4. **Rebuild library:**
   ```bash
   npm run build
   ```

5. **Rebuild consuming libraries:**
   ```bash
   # From root
   npm run build:auth  # If auth uses new types
   ```

6. **Rebuild apps:**
   ```bash
   npm run build:backend
   npm run build:web
   ```

## Type Design Principles

1. **Use interfaces for object shapes** - More flexible than types
2. **Use enums for fixed sets** - Better than string unions for roles, statuses
3. **Mark optional fields with ?** - Be explicit about optionality
4. **Use generic types for reusable patterns** - ApiResponse<T>, PaginatedResponse<T>
5. **Separate Input types from Entity types** - CreateUserInput vs User
6. **Include metadata fields** - createdAt, updatedAt, id on entities
7. **Use descriptive names** - Avoid abbreviations unless common (ROM, SOAP)

## Build Configuration

### TypeScript Config (tsconfig.lib.json)

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist",
    "declaration": true,
    "declarationMap": true
  },
  "include": ["src/**/*.ts"],
  "exclude": ["**/*.spec.ts", "**/*.test.ts"]
}
```

**Key settings:**
- No JSX (type-only library)
- Generates .d.ts declaration files
- Generates .d.ts.map source maps
- Module: nodenext (ESM)

## Common Issues

### "Cannot find module '@physio-ai/types'"

**Solution:**
```bash
# Rebuild types library
cd libs/types && npm run build

# Or from root
npm run build:types
```

### Type changes not reflected

**Solution:**
```bash
# Clean build
rm -rf dist
npm run build

# Rebuild consuming code
cd ../../apps/backend && npm run build
```

### Circular dependencies

**Solution:**
- Keep types library pure (no imports from other libs)
- Types should only reference other types within this library
- Never import from @physio-ai/auth, @physio-ai/utils, etc.

## Testing

Types library doesn't have runtime tests (no executable code).

To verify types work:
1. Build successfully: `npm run build`
2. Check apps compile: `npm run build:backend`, `npm run build:web`
3. IDE should show proper type hints

## Notes for AI Assistants

1. **This is a type-only library** - No runtime code, only interfaces/types/enums
2. **No dependencies allowed** - Types should be self-contained
3. **Rebuild after changes** - Changes require compilation to .d.ts files
4. **Used everywhere** - Both backend and frontend depend on this
5. **Keep organized** - Core types in types.ts, ROM in rom-types.ts
6. **Document complex types** - Add JSDoc comments for non-obvious types
7. **Version carefully** - Breaking changes affect entire monorepo
8. **Export everything** - All types should be exported from index.ts
