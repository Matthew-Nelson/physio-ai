# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working in the **auth library** (`libs/auth/`).

## Working Directory Context

**Current Library:** @physio-ai/auth
**Purpose:** HIPAA-compliant authentication, MFA, RBAC, and audit logging
**Status:** ✅ Active - Core Security Infrastructure

**Important:** This library handles all authentication and authorization for the Physio AI platform. It must be secure, compliant, and well-tested.

## Quick Commands

```bash
# Build (from this directory)
npm run build

# Build (from monorepo root)
npm run build:auth

# Test (from this directory)
npm test

# Lint (from this directory)
npm run lint
```

## Library Structure

```
libs/auth/
├── src/
│   ├── index.ts                          # Main export barrel
│   ├── lib/
│   │   ├── auth-service.ts               # Core authentication (875 lines)
│   │   ├── mfa-service.ts                # Multi-factor auth (184 lines)
│   │   ├── rbac-service.ts               # Role-based access control
│   │   ├── comprehensive-rbac.ts         # Extended RBAC system
│   │   └── comprehensive-audit.ts        # Audit logging system
├── dist/                                  # Compiled output
├── package.json
├── tsconfig.json
├── tsconfig.lib.json
└── tsconfig.spec.json
```

## Core Services

### 1. HIPAAAuthService (auth-service.ts)

**Purpose:** Main authentication service with JWT token management

**Key Methods:**

```typescript
import { HIPAAAuthService } from '@physio-ai/auth';

// Initialize with dependencies
HIPAAAuthService.initialize(
  userRepository,      // UserRepository interface
  sessionRepository,   // SessionRepository interface
  auditService         // AuditService interface
);

// Authenticate user
const result = await HIPAAAuthService.authenticate(
  email: string,
  password: string,
  ipAddress?: string,
  userAgent?: string
);
// Returns: { token, refreshToken, user, session }

// Authenticate with MFA
const result = await HIPAAAuthService.authenticateWithMFA(
  email: string,
  password: string,
  totpCode: string,
  ipAddress?: string,
  userAgent?: string
);

// Register new user
const result = await HIPAAAuthService.register(
  email: string,
  password: string,
  name: string,
  role: UserRole,
  organizationId?: string,
  ipAddress?: string,
  userAgent?: string
);

// Refresh access token
const result = await HIPAAAuthService.refreshToken(
  refreshToken: string,
  ipAddress?: string,
  userAgent?: string
);

// Logout
await HIPAAAuthService.logout(
  token: string,
  ipAddress?: string,
  userAgent?: string
);

// Verify JWT token
const payload = await HIPAAAuthService.verifyToken(token: string);
// Returns: { userId, email, role, organizationId, iat, exp }

// Change password
await HIPAAAuthService.changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
  ipAddress?: string,
  userAgent?: string
);
```

**Configuration (via environment variables):**

```env
JWT_SECRET=your-secret-key-here
JWT_REFRESH_SECRET=your-refresh-secret-here
JWT_EXPIRES_IN=1h
REFRESH_TOKEN_EXPIRES_IN=7d
BCRYPT_ROUNDS=12
```

**Password Requirements:**
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

**Internal Helpers:**
- `generateToken(user, expiresIn)` - Create JWT access token
- `generateRefreshToken(user)` - Create JWT refresh token
- `validatePasswordStrength(password)` - Check password meets requirements
- `verifyTOTP(secret, token)` - Verify TOTP code for MFA

### 2. MFAService (mfa-service.ts)

**Purpose:** Multi-factor authentication with TOTP (Time-based One-Time Password)

**Key Methods:**

```typescript
import { MFAService } from '@physio-ai/auth';

const mfaService = new MFAService(userRepository);

// Generate MFA secret for user
const setup = await mfaService.generateSecret(
  userEmail: string,
  organizationName?: string
);
// Returns: { secret, qrCodeUrl, backupCodes }

// Verify TOTP code
const result = await mfaService.verifyTOTP(
  secret: string,
  token: string,
  window?: number  // Default: 1 (allow 1 step before/after)
);
// Returns: { valid: boolean, message?: string }

// Generate QR code for authenticator apps
const qrCode = await mfaService.generateQRCode(
  userEmail: string,
  secret: string,
  organizationName?: string
);
// Returns: base64 QR code image

// Verify backup code
const isValid = await mfaService.verifyBackupCode(
  backupCode: string,
  userBackupCodes: string[]
);

// Generate new backup codes
const codes = await mfaService.generateBackupCodes(count?: number);
// Returns: string[] of 8 backup codes by default

// Validate MFA secret format
const isValid = mfaService.validateSecret(secret: string);

// Get time remaining until next code
const seconds = mfaService.getTimeRemaining();

// Check if MFA is configured for user
const configured = mfaService.isConfigured(
  mfaSecret?: string,
  mfaEnabled?: boolean
);
```

**TOTP Configuration:**
- Algorithm: SHA-1
- Digits: 6
- Step: 30 seconds
- Window: 1 (accepts codes from ±30 seconds)

**Backup Codes:**
- 8 codes by default
- 16 characters each
- One-time use
- Stored hashed (bcrypt)

### 3. RBACService (rbac-service.ts)

**Purpose:** Basic role-based access control

**Key Methods:**

```typescript
import { RBACService } from '@physio-ai/auth';

const rbacService = new RBACService();

// Check if user has permission
const hasPermission = await rbacService.checkPermission(
  userId: string,
  resource: string,
  action: string,
  context?: any
);

// Get all effective permissions for user
const permissions = await rbacService.getEffectivePermissions(userId: string);

// Create new role
await rbacService.createRole(role: any);

// Assign role to user
await rbacService.assignRole(userId: string, roleId: string);
```

### 4. ComprehensiveRBACService (comprehensive-rbac.ts)

**Purpose:** Extended RBAC with 14 role types and 22 permissions

**Role Types:**
```typescript
enum RoleType {
  SYSTEM_ADMIN = 'SYSTEM_ADMIN',
  COMPLIANCE_OFFICER = 'COMPLIANCE_OFFICER',
  AUDITOR = 'AUDITOR',
  ORGANIZATION_ADMIN = 'ORGANIZATION_ADMIN',
  CLINIC_DIRECTOR = 'CLINIC_DIRECTOR',
  QUALITY_MANAGER = 'QUALITY_MANAGER',
  PHYSICAL_THERAPIST = 'PHYSICAL_THERAPIST',
  PHYSICAL_THERAPIST_ASSISTANT = 'PHYSICAL_THERAPIST_ASSISTANT',
  OCCUPATIONAL_THERAPIST = 'OCCUPATIONAL_THERAPIST',
  PHYSICIAN = 'PHYSICIAN',
  STUDENT_CLINICIAN = 'STUDENT_CLINICIAN',
  HIPAA_OFFICER = 'HIPAA_OFFICER',
  EXTERNAL_AUDITOR = 'EXTERNAL_AUDITOR',
  LEGAL_COUNSEL = 'LEGAL_COUNSEL',
  PATIENT = 'PATIENT',
  PATIENT_GUARDIAN = 'PATIENT_GUARDIAN'
}
```

**Permissions:**
```typescript
enum Permission {
  SYSTEM_MANAGEMENT = 'SYSTEM_MANAGEMENT',
  USER_MANAGEMENT = 'USER_MANAGEMENT',
  PATIENT_CARE = 'PATIENT_CARE',
  ROM_ASSESSMENTS = 'ROM_ASSESSMENTS',
  SOAP_NOTES = 'SOAP_NOTES',
  AUDIT_ACCESS = 'AUDIT_ACCESS',
  COMPLIANCE_MANAGEMENT = 'COMPLIANCE_MANAGEMENT',
  QUALITY_REVIEW = 'QUALITY_REVIEW',
  CLINICAL_SUPERVISION = 'CLINICAL_SUPERVISION',
  HIPAA_COMPLIANCE = 'HIPAA_COMPLIANCE',
  LEGAL_REVIEW = 'LEGAL_REVIEW',
  VIEW_OWN_DATA = 'VIEW_OWN_DATA',
  MANAGE_CONSENT = 'MANAGE_CONSENT',
  // ... more permissions
}
```

**Resource Types:**
```typescript
enum ResourceType {
  PATIENT = 'PATIENT',
  ROM_ASSESSMENT = 'ROM_ASSESSMENT',
  SOAP_NOTE = 'SOAP_NOTE',
  APPOINTMENT = 'APPOINTMENT',
  AUDIT_LOG = 'AUDIT_LOG',
  USER = 'USER',
  ORGANIZATION = 'ORGANIZATION',
  DEPARTMENT = 'DEPARTMENT',
  COMPLIANCE_REPORT = 'COMPLIANCE_REPORT'
}
```

**Actions:**
```typescript
enum Action {
  CREATE = 'CREATE',
  READ = 'READ',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  EXPORT = 'EXPORT',
  AUDIT = 'AUDIT'
}
```

**Role Definitions:**
```typescript
const ROLE_DEFINITIONS: Record<RoleType, RoleDefinition> = {
  PHYSICAL_THERAPIST: {
    name: 'Physical Therapist',
    permissions: [
      Permission.PATIENT_CARE,
      Permission.ROM_ASSESSMENTS,
      Permission.SOAP_NOTES,
      // ...
    ],
    scopes: [ScopeType.ORGANIZATION],
    restrictions: []
  },
  // ... 13 more role definitions
};
```

### 5. ComprehensiveAuditService (comprehensive-audit.ts)

**Purpose:** HIPAA-compliant audit logging with risk assessment

**Audit Actions:**
```typescript
enum AuditAction {
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  LOGIN_FAILED = 'LOGIN_FAILED',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
  MFA_ENABLED = 'MFA_ENABLED',
  MFA_DISABLED = 'MFA_DISABLED',
  PATIENT_CREATED = 'PATIENT_CREATED',
  PATIENT_ACCESSED = 'PATIENT_ACCESSED',
  PATIENT_UPDATED = 'PATIENT_UPDATED',
  PATIENT_DELETED = 'PATIENT_DELETED',
  ROM_ASSESSMENT_CREATED = 'ROM_ASSESSMENT_CREATED',
  ROM_ASSESSMENT_ACCESSED = 'ROM_ASSESSMENT_ACCESSED',
  ROM_ASSESSMENT_UPDATED = 'ROM_ASSESSMENT_UPDATED',
  SOAP_NOTE_CREATED = 'SOAP_NOTE_CREATED',
  SOAP_NOTE_ACCESSED = 'SOAP_NOTE_ACCESSED',
  SOAP_NOTE_UPDATED = 'SOAP_NOTE_UPDATED',
  DATA_EXPORTED = 'DATA_EXPORTED',
  CONSENT_UPDATED = 'CONSENT_UPDATED',
  HIPAA_VIOLATION_DETECTED = 'HIPAA_VIOLATION_DETECTED',
  SUSPICIOUS_ACTIVITY = 'SUSPICIOUS_ACTIVITY',
  // ... more actions
}
```

**Risk Levels:**
```typescript
enum RiskLevel {
  LOW = 'LOW',           // Normal operations
  MEDIUM = 'MEDIUM',     // Elevated operations
  HIGH = 'HIGH',         // Sensitive operations
  CRITICAL = 'CRITICAL'  // Security incidents
}
```

**Audit Log Entry:**
```typescript
interface AuditLogEntry {
  id: string;
  timestamp: Date;
  action: AuditAction;
  userId: string;
  userEmail: string;
  userRole: string;
  organizationId: string;
  resourceType: ResourceType;
  resourceId: string;
  ipAddress: string;
  userAgent: string;
  status: 'SUCCESS' | 'FAILURE';
  errorMessage?: string;
  containsPHI: boolean;
  riskLevel: RiskLevel;
  complianceFlags?: ComplianceFlag[];
  metadata?: Record<string, any>;
}
```

## Interfaces & Types

### UserRepository Interface

```typescript
interface UserRepository {
  findByEmail(email: string): Promise<DbUser | null>;
  findById(id: string): Promise<DbUser | null>;
  create(userData: CreateUserData): Promise<DbUser>;
  update(id: string, updates: Partial<DbUser>): Promise<DbUser>;
  delete(id: string): Promise<void>;
}
```

### SessionRepository Interface

```typescript
interface SessionRepository {
  create(session: SessionData): Promise<Session>;
  findById(id: string): Promise<Session | null>;
  findByToken(token: string): Promise<Session | null>;
  delete(id: string): Promise<void>;
  deleteByUserId(userId: string): Promise<void>;
}
```

### AuditService Interface

```typescript
interface AuditService {
  logAccess(entry: AuditLogEntry): Promise<void>;
  query(filters: AuditQuery): Promise<AuditLogEntry[]>;
  generateReport(timeRange: TimeRange): Promise<AuditReport>;
}
```

### DbUser Type

```typescript
interface DbUser {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  role: UserRole;
  organization_id?: string;
  mfa_enabled: boolean;
  mfa_secret?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}
```

### AuthResult Type

```typescript
interface AuthResult {
  token: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: UserRole;
    organizationId?: string;
  };
  session: Session;
}
```

## Usage in Backend

### Initialize Services

```typescript
// apps/backend/src/auth.ts
import {
  HIPAAAuthService,
  MFAService,
  RBACService,
  createHIPAAAuthMiddleware,
  createHIPAAGraphQLContext
} from '@physio-ai/auth';
import { userRepository, sessionRepository, auditService } from './database/auth-repositories';

// Initialize auth service
HIPAAAuthService.initialize(userRepository, sessionRepository, auditService);

// Create MFA service
const mfaService = new MFAService(userRepository);

// Create RBAC service
const rbacService = new RBACService();

// Export for use in resolvers
export { HIPAAAuthService, mfaService, rbacService };
```

### Create Middleware

```typescript
import { createHIPAAAuthMiddleware } from '@physio-ai/auth';

const authMiddleware = createHIPAAAuthMiddleware({
  secret: process.env.JWT_SECRET,
  publicPaths: ['/health', '/login']
});

app.use(authMiddleware);
```

### Create GraphQL Context

```typescript
import { createHIPAAGraphQLContext } from '@physio-ai/auth';

const server = new ApolloServer({
  typeDefs,
  resolvers,
  context: createHIPAAGraphQLContext({
    authService: HIPAAAuthService,
    mfaService,
    rbacService
  })
});
```

### Use in Resolvers

```typescript
import { HIPAAAuthService } from '@physio-ai/auth';

const resolvers = {
  Mutation: {
    authenticate: async (_: any, { email, password }: any, context: any) => {
      const result = await HIPAAAuthService.authenticate(
        email,
        password,
        context.ipAddress,
        context.userAgent
      );
      return result;
    },

    logout: async (_: any, { token }: any, context: any) => {
      await HIPAAAuthService.logout(token, context.ipAddress, context.userAgent);
      return { success: true };
    }
  },

  Query: {
    me: async (_: any, __: any, context: any) => {
      if (!context.user) {
        throw new Error('Not authenticated');
      }
      return context.user;
    }
  }
};
```

## Security Best Practices

1. **Never store plaintext passwords** - Always use bcrypt hashing
2. **Use strong JWT secrets** - Minimum 32 characters, random
3. **Rotate secrets regularly** - Update JWT_SECRET periodically
4. **Validate all inputs** - Check email format, password strength
5. **Rate limit authentication** - Prevent brute force attacks
6. **Log all security events** - Authentication, MFA, password changes
7. **Use HTTPS only** - Never transmit tokens over HTTP
8. **Set short token expiration** - 1 hour for access tokens
9. **Implement token refresh** - Use refresh tokens for long sessions
10. **Audit PHI access** - Log all patient data access with HIPAA compliance

## Testing

### Example Tests

```typescript
import { HIPAAAuthService } from '../auth-service';

describe('HIPAAAuthService', () => {
  beforeAll(() => {
    HIPAAAuthService.initialize(mockUserRepo, mockSessionRepo, mockAuditService);
  });

  it('should authenticate valid credentials', async () => {
    const result = await HIPAAAuthService.authenticate('user@example.com', 'Password123!');
    expect(result.token).toBeDefined();
    expect(result.user.email).toBe('user@example.com');
  });

  it('should reject invalid credentials', async () => {
    await expect(
      HIPAAAuthService.authenticate('user@example.com', 'wrong')
    ).rejects.toThrow('Invalid credentials');
  });

  it('should verify JWT token', async () => {
    const result = await HIPAAAuthService.authenticate('user@example.com', 'Password123!');
    const payload = await HIPAAAuthService.verifyToken(result.token);
    expect(payload.email).toBe('user@example.com');
  });
});
```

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
- No JSX (server-side only)
- Node.js environment
- ESM module system

### Dependencies

```json
{
  "dependencies": {
    "jsonwebtoken": "^9.0.2",
    "bcryptjs": "^2.4.3",
    "tslib": "^2.3.0"
  }
}
```

## Common Issues

### "JWT_SECRET not defined"

**Solution:**
```bash
# Add to .env
JWT_SECRET=your-very-long-secret-key-here
JWT_REFRESH_SECRET=another-very-long-secret-key
```

### "User repository not initialized"

**Solution:**
```typescript
// Call initialize before using the service
HIPAAAuthService.initialize(userRepo, sessionRepo, auditService);
```

### Token verification fails

**Solution:**
- Check JWT_SECRET matches between token creation and verification
- Ensure token hasn't expired
- Verify token format is correct (Bearer prefix removed)

## Notes for AI Assistants

1. **Always initialize before use** - HIPAAAuthService requires initialization
2. **Security is critical** - This library handles authentication for healthcare data
3. **HIPAA compliance required** - All PHI access must be audited
4. **Use static methods** - HIPAAAuthService uses static pattern after initialization
5. **MFA is instance-based** - MFAService requires instantiation
6. **Dependencies are injected** - Repositories passed to initialize()
7. **Environment variables required** - JWT secrets must be configured
8. **Password validation is strict** - 8+ chars with uppercase, lowercase, number, special
9. **Tokens expire** - 1 hour for access, 7 days for refresh (configurable)
10. **Audit everything** - Log all auth events for compliance
