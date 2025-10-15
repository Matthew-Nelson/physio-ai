# Backend HIPAA Refactoring Strategy & Implementation Plan

## Current Nx Libs Analysis

### ✅ **Existing Libraries (Well-Structured)**
- **`libs/types`**: Shared TypeScript interfaces (✅ Complete)
- **`libs/ui`**: Shared UI components with AI effects (✅ Complete)
- **`libs/utils`**: Common utilities (✅ Basic structure)
- **`libs/ml`**: ML processing utilities (✅ Basic structure)
- **`libs/auth`**: Authentication utilities (⚠️ Empty - needs implementation)

### 🎯 **Refactoring Strategy: Extract Backend Logic to Shared Libs**

## Phase 1: Foundation Refactoring (Weeks 1-2)

### **1.1 Enhance `libs/auth` - Authentication & Authorization**

**Current State**: Empty placeholder
**Target State**: Complete HIPAA-compliant auth system

```typescript
// libs/auth/src/lib/auth-service.ts
export class HIPAAAuthService {
  static async authenticateWithMFA(email: string, password: string, totpCode: string): Promise<AuthResult>
  static async createSession(user: User, organizationId: string): Promise<Session>
  static async validatePermissions(userId: string, resource: string, action: string): Promise<boolean>
  static async auditAccess(userId: string, resource: string, action: string): Promise<void>
}

// libs/auth/src/lib/rbac.ts
export class RBACService {
  static async checkPermission(userId: string, resource: string, action: string): Promise<boolean>
  static async getEffectivePermissions(userId: string): Promise<Permission[]>
  static async createRole(role: RoleDefinition): Promise<Role>
  static async assignRole(userId: string, roleId: string): Promise<void>
}

// libs/auth/src/lib/mfa.ts
export class MFAService {
  static async generateSecret(): Promise<string>
  static async verifyTOTP(secret: string, token: string): Promise<boolean>
  static async generateQRCode(userEmail: string, secret: string): Promise<string>
}
```

**Extract from Backend**:
- JWT token management
- Password hashing/validation
- Session management
- Role-based access control
- Multi-factor authentication

### **1.2 Create `libs/encryption` - Data Protection**

**New Library**: HIPAA-compliant encryption utilities

```typescript
// libs/encryption/src/lib/encryption-service.ts
export class DataEncryptionService {
  static async encryptPHI(data: any, keyId: string): Promise<EncryptedData>
  static async decryptPHI(encryptedData: EncryptedData): Promise<any>
  static async rotateEncryptionKeys(): Promise<void>
  static async generateKey(): Promise<string>
}

// libs/encryption/src/lib/key-management.ts
export class KeyManagementService {
  static async createKey(organizationId: string): Promise<EncryptionKey>
  static async rotateKey(keyId: string): Promise<string>
  static async revokeKey(keyId: string): Promise<void>
  static async getActiveKey(organizationId: string): Promise<EncryptionKey>
}
```

**Extract from Backend**:
- Data encryption/decryption logic
- Key management
- Encryption metadata handling

### **1.3 Create `libs/audit` - Compliance Logging**

**New Library**: Immutable audit logging system

```typescript
// libs/audit/src/lib/audit-service.ts
export class AuditService {
  static async logAccess(userId: string, resource: string, action: string, details: any): Promise<void>
  static async logDataModification(userId: string, resource: string, changes: any): Promise<void>
  static async logSecurityEvent(event: SecurityEvent): Promise<void>
  static async generateAuditReport(startDate: Date, endDate: Date): Promise<AuditReport>
}

// libs/audit/src/lib/compliance.ts
export class ComplianceService {
  static async checkDataRetention(): Promise<void>
  static async purgeExpiredData(): Promise<void>
  static async generateComplianceReport(): Promise<ComplianceReport>
  static async validateAccessPatterns(): Promise<ComplianceViolation[]>
}
```

**Extract from Backend**:
- Audit logging logic
- Compliance checking
- Data retention management

### **1.4 Create `libs/database` - Data Access Patterns**

**New Library**: Database access patterns and repositories

```typescript
// libs/database/src/lib/repositories.ts
export class UserRepository {
  static async findByEmail(email: string): Promise<User | null>
  static async create(user: CreateUserInput): Promise<User>
  static async update(id: string, updates: UpdateUserInput): Promise<User>
  static async delete(id: string): Promise<void>
}

export class SessionRepository {
  static async create(session: CreateSessionInput): Promise<Session>
  static async findByUserId(userId: string): Promise<Session[]>
  static async findByOrganizationId(orgId: string): Promise<Session[]>
  static async update(id: string, updates: UpdateSessionInput): Promise<Session>
}

// libs/database/src/lib/query-builder.ts
export class HIPAAQueryBuilder {
  static buildSecureQuery(table: string, filters: any, userId: string): string
  static addTenantIsolation(query: string, organizationId: string): string
  static addAuditFields(query: string): string
}
```

**Extract from Backend**:
- Database connection management
- Repository patterns
- Query building utilities
- Data access patterns

### **1.5 Create `libs/validation` - Input Sanitization**

**New Library**: Input validation and sanitization

```typescript
// libs/validation/src/lib/input-validation.ts
export class InputValidator {
  static validateEmail(email: string): ValidationResult
  static validatePassword(password: string): ValidationResult
  static validatePHI(data: any): ValidationResult
  static sanitizeInput(input: any): any
}

// libs/validation/src/lib/hipaa-validation.ts
export class HIPAAValidator {
  static validateDataMinimization(data: any): ValidationResult
  static validateRetentionPolicy(data: any): ValidationResult
  static validateAccessControls(data: any): ValidationResult
}
```

**Extract from Backend**:
- Input validation logic
- Data sanitization
- HIPAA-specific validation rules

### **1.6 Create `libs/security` - HIPAA Compliance Utilities**

**New Library**: Security and compliance utilities

```typescript
// libs/security/src/lib/security-service.ts
export class SecurityService {
  static async generateSecureToken(): Promise<string>
  static async validateCSRFToken(token: string): Promise<boolean>
  static async checkRateLimit(userId: string, action: string): Promise<boolean>
  static async detectAnomalousAccess(userId: string): Promise<boolean>
}

// libs/security/src/lib/hipaa-compliance.ts
export class HIPAAComplianceService {
  static async validateBAARequirements(): Promise<ComplianceResult>
  static async checkDataEncryption(data: any): Promise<boolean>
  static async validateAccessLogging(): Promise<boolean>
  static async generateComplianceReport(): Promise<ComplianceReport>
}
```

**Extract from Backend**:
- Security utilities
- HIPAA compliance checks
- Rate limiting logic
- Anomaly detection

## Phase 2: Data Protection Refactoring (Weeks 3-4)

### **2.1 Enhance `libs/ml` - Client-Side Processing**

**Current State**: Basic structure
**Target State**: Complete client-side ML processing

```typescript
// libs/ml/src/lib/pose-detection.ts
export class ClientSidePoseDetection {
  static async initializeMediaPipe(): Promise<void>
  static async detectPose(videoFrame: ImageData): Promise<PoseKeypoints>
  static async processVideoStream(stream: MediaStream): Promise<PoseKeypoints[]>
  static async calculateROMMeasurements(keypoints: PoseKeypoints[]): Promise<ROMMeasurement[]>
}

// libs/ml/src/lib/triangulation.ts
export class TriangulationService {
  static async calibrateCameras(camera1: Camera, camera2: Camera): Promise<CalibrationData>
  static async triangulate3DPoints(keypoints1: Keypoint[], keypoints2: Keypoint[]): Promise<Keypoint3D[]>
  static async calculateJointAngles(keypoints3D: Keypoint3D[]): Promise<JointAngle[]>
}
```

**Extract from Backend**:
- MediaPipe integration
- 3D triangulation algorithms
- ROM calculation logic
- Camera calibration

### **2.2 Enhance `libs/types` - HIPAA Data Models**

**Current State**: Basic types
**Target State**: Complete HIPAA-compliant data models

```typescript
// libs/types/src/lib/hipaa-types.ts
export interface EncryptedData {
  data: string;
  iv: string;
  keyId: string;
  algorithm: 'AES-256-GCM';
  timestamp: Date;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  resource: string;
  resourceId: string;
  timestamp: Date;
  ipAddress: string;
  userAgent: string;
  success: boolean;
  details: Record<string, any>;
  hash: string;
}

export interface Organization {
  id: string;
  name: string;
  hipaaCompliant: boolean;
  encryptionKeyId: string;
  createdAt: Date;
  updatedAt: Date;
}
```

## Phase 3: Monitoring Refactoring (Weeks 5-6)

### **3.1 Create `libs/monitoring` - Observability**

**New Library**: Monitoring and observability

```typescript
// libs/monitoring/src/lib/metrics.ts
export class MetricsService {
  static async recordAccess(userId: string, resource: string): Promise<void>
  static async recordPerformance(operation: string, duration: number): Promise<void>
  static async recordError(error: Error, context: any): Promise<void>
  static async generateMetricsReport(): Promise<MetricsReport>
}

// libs/monitoring/src/lib/alerting.ts
export class AlertingService {
  static async createAlert(condition: AlertCondition): Promise<Alert>
  static async checkAlerts(): Promise<Alert[]>
  static async sendNotification(alert: Alert): Promise<void>
}
```

## Implementation Order & Dependencies

### **Week 1: Core Infrastructure**
1. **`libs/auth`** - Authentication & authorization
2. **`libs/encryption`** - Data protection
3. **`libs/validation`** - Input sanitization

### **Week 2: Data & Security**
1. **`libs/database`** - Data access patterns
2. **`libs/security`** - HIPAA compliance utilities
3. **`libs/audit`** - Compliance logging

### **Week 3: Advanced Features**
1. **`libs/ml`** - Client-side processing
2. **`libs/monitoring`** - Observability
3. **Enhanced `libs/types`** - HIPAA data models

## Backend Refactoring Strategy

### **Current Backend Structure**
```
apps/backend/
├── src/
│   ├── auth.ts          → Move to libs/auth
│   ├── database/        → Move to libs/database
│   ├── schema.ts        → Keep (GraphQL specific)
│   └── main.ts          → Keep (server setup)
```

### **Target Backend Structure**
```
apps/backend/
├── src/
│   ├── resolvers/       → GraphQL resolvers only
│   ├── middleware/      → Express middleware
│   ├── config/          → Configuration
│   └── main.ts          → Server setup
```

### **Refactored Backend Dependencies**
```typescript
// apps/backend/src/resolvers/user-resolver.ts
import { UserRepository } from '@physio-ai/database';
import { HIPAAAuthService } from '@physio-ai/auth';
import { AuditService } from '@physio-ai/audit';
import { DataEncryptionService } from '@physio-ai/encryption';

export const userResolvers = {
  Query: {
    me: async (parent, args, context) => {
      // Use shared libraries instead of local logic
      const user = await UserRepository.findById(context.user.id);
      await AuditService.logAccess(context.user.id, 'USER', 'READ');
      return user;
    }
  }
};
```

## Benefits of This Refactoring

### **1. Code Reusability**
- Shared logic across frontend and backend
- Consistent validation and security patterns
- Reusable ML processing components

### **2. HIPAA Compliance**
- Centralized security utilities
- Consistent audit logging
- Standardized encryption patterns

### **3. Maintainability**
- Single source of truth for business logic
- Easier testing and debugging
- Clear separation of concerns

### **4. Scalability**
- Easy to add new services
- Consistent patterns across microservices
- Shared type definitions

## Next Steps

1. **Start with `libs/auth`** - Most critical for HIPAA compliance
2. **Create `libs/encryption`** - Essential for data protection
3. **Build `libs/audit`** - Required for compliance logging
4. **Refactor backend** - Extract logic to shared libraries
5. **Test integration** - Ensure all services work together

This refactoring will transform your backend from a monolithic structure to a clean, HIPAA-compliant microservices architecture with shared, reusable components.
