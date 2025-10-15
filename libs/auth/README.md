# @physio-ai/auth

HIPAA-compliant authentication and authorization library for the PhysioAI platform.

## Overview

This library provides comprehensive authentication and authorization capabilities designed specifically for HIPAA compliance, including:

- **Multi-Factor Authentication (MFA)** with TOTP support
- **Session Management** with refresh tokens
- **Role-Based Access Control (RBAC)** with fine-grained permissions
- **Audit Logging** for all authentication events
- **Secure Password Handling** with bcrypt
- **Token-based Authentication** with proper expiration

## Features

### 🔐 Authentication
- Email/password authentication
- Multi-factor authentication (TOTP)
- Session management with refresh tokens
- Secure password validation and hashing
- Account lockout protection

### 🛡️ Authorization
- Role-based access control (RBAC)
- Resource-level permissions
- Conditional access controls
- HIPAA-compliant data isolation

### 📊 Audit & Compliance
- Comprehensive audit logging
- Security event tracking
- Access pattern monitoring
- Compliance reporting

## Installation

```bash
npm install @physio-ai/auth
```

## Quick Start

### 1. Initialize the Auth Service

```typescript
import { HIPAAAuthService } from '@physio-ai/auth';

// Initialize with your database repositories and audit service
HIPAAAuthService.initialize(
  userRepository,
  sessionRepository,
  auditService
);
```

### 2. Basic Authentication

```typescript
// Login with email and password
const result = await HIPAAAuthService.authenticate(
  'user@example.com',
  'password123',
  '192.168.1.1', // IP address
  'Mozilla/5.0...' // User agent
);

if (result) {
  console.log('Login successful:', result.user);
  console.log('Access token:', result.token);
  console.log('Refresh token:', result.refreshToken);
}
```

### 3. Multi-Factor Authentication

```typescript
import { MFAService } from '@physio-ai/auth';

// Generate MFA secret for user
const mfaSecret = await MFAService.generateSecret('user@example.com');

// Login with MFA
const result = await HIPAAAuthService.authenticateWithMFA(
  'user@example.com',
  'password123',
  '123456', // TOTP code
  '192.168.1.1',
  'Mozilla/5.0...'
);
```

### 4. Role-Based Access Control

```typescript
import { RBACService } from '@physio-ai/auth';

// Check permission
const hasAccess = await RBACService.checkPermission(
  userId,
  'PATIENT_DATA',
  'READ',
  { patientId: 'patient-123' }
);

if (hasAccess.allowed) {
  // User can access patient data
} else {
  console.log('Access denied:', hasAccess.reason);
}
```

## API Reference

### HIPAAAuthService

#### `authenticate(email, password, ipAddress?, userAgent?)`
Authenticate user with email and password.

**Parameters:**
- `email: string` - User's email address
- `password: string` - User's password
- `ipAddress?: string` - Client IP address (for audit logging)
- `userAgent?: string` - Client user agent (for audit logging)

**Returns:** `Promise<AuthResult | null>`

#### `authenticateWithMFA(email, password, totpCode, ipAddress?, userAgent?)`
Authenticate user with MFA enabled.

**Parameters:**
- `email: string` - User's email address
- `password: string` - User's password
- `totpCode: string` - 6-digit TOTP code
- `ipAddress?: string` - Client IP address
- `userAgent?: string` - Client user agent

**Returns:** `Promise<AuthResult | null>`

#### `register(email, password, name, role, organizationId?, ipAddress?, userAgent?)`
Register a new user.

**Parameters:**
- `email: string` - User's email address
- `password: string` - User's password
- `name: string` - User's full name
- `role: UserRole` - User's role ('CLINICIAN' | 'ADMIN' | 'PATIENT')
- `organizationId?: string` - Organization ID for multi-tenancy
- `ipAddress?: string` - Client IP address
- `userAgent?: string` - Client user agent

**Returns:** `Promise<AuthResult>`

#### `refreshToken(refreshToken, ipAddress?, userAgent?)`
Refresh access token using refresh token.

**Parameters:**
- `refreshToken: string` - Valid refresh token
- `ipAddress?: string` - Client IP address
- `userAgent?: string` - Client user agent

**Returns:** `Promise<AuthResult | null>`

#### `logout(token, ipAddress?, userAgent?)`
Logout user and invalidate session.

**Parameters:**
- `token: string` - Access token
- `ipAddress?: string` - Client IP address
- `userAgent?: string` - Client user agent

**Returns:** `Promise<void>`

### MFAService

#### `generateSecret(userEmail, organizationName?)`
Generate MFA secret and QR code for user setup.

**Parameters:**
- `userEmail: string` - User's email address
- `organizationName?: string` - Organization name (default: 'PhysioAI')

**Returns:** `Promise<MFASecret>`

#### `verifyTOTP(secret, token, window?)`
Verify TOTP code against secret.

**Parameters:**
- `secret: string` - User's MFA secret
- `token: string` - 6-digit TOTP code
- `window?: number` - Time window tolerance (default: 1)

**Returns:** `Promise<boolean>`

### RBACService

#### `checkPermission(userId, resource, action, context?)`
Check if user has permission for specific resource and action.

**Parameters:**
- `userId: string` - User ID
- `resource: Resource` - Resource type
- `action: Action` - Action type
- `context?: any` - Additional context for condition evaluation

**Returns:** `Promise<AccessCheckResult>`

#### `getEffectivePermissions(userId)`
Get all effective permissions for a user.

**Parameters:**
- `userId: string` - User ID

**Returns:** `Promise<Permission[]>`

## Data Types

### User
```typescript
interface User {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  organizationId?: string;
  mfaEnabled: boolean;
  lastLogin?: Date;
  createdAt: string;
  updatedAt?: string;
}
```

### AuthResult
```typescript
interface AuthResult {
  user: User;
  token: string;
  refreshToken: string;
  expiresIn: number;
}
```

### Permission
```typescript
interface Permission {
  resource: Resource;
  actions: Action[];
  conditions?: AccessCondition[];
}
```

### AccessCondition
```typescript
interface AccessCondition {
  field: string;
  operator: 'EQUALS' | 'NOT_EQUALS' | 'IN' | 'NOT_IN' | 'CONTAINS' | 'NOT_CONTAINS';
  value: any;
}
```

## Default Roles

The library includes three default HIPAA-compliant roles:

### CLINICIAN
- Full access to patient data within organization
- Can read, write, and export clinical notes
- Access to ROM measurements and exercise sessions
- Organization-scoped access

### ADMIN
- Full system access
- Can manage users and organizations
- Access to audit logs and billing
- No access restrictions

### PATIENT
- Read-only access to own data
- Can view own ROM measurements and exercise sessions
- Patient-scoped access only

## Security Features

### Password Security
- Minimum 8 characters
- Requires uppercase, lowercase, number, and special character
- bcrypt hashing with configurable salt rounds
- Password strength validation

### Token Security
- JWT tokens with configurable expiration
- Refresh token rotation
- Secure token generation
- Token validation and verification

### Session Management
- Session tracking with IP and user agent
- Automatic session expiration
- Session invalidation on logout
- Concurrent session limits

### Audit Logging
- All authentication events logged
- Security event tracking
- Access pattern monitoring
- Immutable audit trail

## HIPAA Compliance

This library is designed with HIPAA compliance in mind:

- **Data Minimization**: Only necessary data is stored and transmitted
- **Access Controls**: Fine-grained permissions with conditions
- **Audit Logging**: Complete audit trail for all access
- **Encryption**: Secure token handling and password storage
- **Multi-Tenancy**: Organization-level data isolation
- **Session Management**: Proper session lifecycle management

## Environment Variables

Configure the following environment variables:

```bash
# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-super-secret-refresh-key
JWT_EXPIRES_IN=1h
REFRESH_TOKEN_EXPIRES_IN=7d

# Password Security
BCRYPT_ROUNDS=12
```

## Error Handling

All methods include comprehensive error handling:

```typescript
try {
  const result = await HIPAAAuthService.authenticate(email, password);
  if (!result) {
    // Authentication failed
  }
} catch (error) {
  // Handle authentication error
  console.error('Authentication error:', error.message);
}
```

## Contributing

When contributing to this library:

1. Maintain HIPAA compliance standards
2. Add comprehensive tests for new features
3. Update documentation for API changes
4. Follow security best practices
5. Include audit logging for all security events

## License

This library is part of the PhysioAI platform and is subject to the project's license terms.
