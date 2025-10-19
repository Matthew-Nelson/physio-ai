# GraphQL Schema Migration Guide

**Date**: October 19, 2025  
**From**: Complex enterprise schema (16 roles, 15+ tables)  
**To**: Simplified MVP schema (3 roles, 10 tables)

---

## 🎯 **What Changed**

### **1. User Roles: 16 → 3**

**Before:**
```graphql
enum UserRole {
  SYSTEM_ADMIN
  COMPLIANCE_OFFICER
  AUDITOR
  ORGANIZATION_ADMIN
  CLINIC_DIRECTOR
  QUALITY_MANAGER
  PHYSICAL_THERAPIST
  PHYSICAL_THERAPIST_ASSISTANT
  OCCUPATIONAL_THERAPIST
  PHYSICIAN
  STUDENT_CLINICIAN
  HIPAA_OFFICER
  EXTERNAL_AUDITOR
  LEGAL_COUNSEL
  PATIENT
  PATIENT_GUARDIAN
}
```

**After:**
```graphql
enum UserRole {
  CLINICIAN      # Replaces: PHYSICAL_THERAPIST, OCCUPATIONAL_THERAPIST, PHYSICIAN
  CLINIC_ADMIN   # Replaces: ORGANIZATION_ADMIN, CLINIC_DIRECTOR
  PATIENT        # Same
}
```

---

### **2. ROM Assessment: 3 Tables → 1 Table**

**Before (3 separate types):**
- `ROMAssessment` (parent)
- `JointMeasurement` (child)
- `ROMResult` (child)
- `SOAPNote` (separate)

**After (1 unified type):**
```graphql
type ROMSession {
  id: ID!
  # All ROM measurements directly on the session
  flexionDegrees: Float
  extensionDegrees: Float
  # SOAP notes embedded
  subjective: String
  objective: String
  assessment: String
  plan: String
}
```

---

### **3. Exercise Prescription: NEW**

**Added 3 new types:**
```graphql
type Exercise {
  name: String!
  bodyPart: String!
  instructions: String!
  # ... exercise library
}

type ExercisePrescription {
  patientId: ID!
  exerciseId: ID!
  sets: Int!
  reps: Int
  frequency: String!
  # ... what's prescribed to patient
}

type ExerciseLog {
  prescriptionId: ID!
  completedAt: String!
  painLevel: Int
  # ... patient compliance tracking
}
```

---

### **4. Feature Gating: REMOVED**

**Deleted:**
- ❌ `PlatformFeatures` type
- ❌ `userFeatures` query
- ❌ `canAccessFeature` query
- ❌ `updateOrganizationFeatures` mutation
- ❌ All onboarding types

**Reason**: Feature gating disabled for MVP. Will re-add in Phase 2 with subscription tiers.

---

### **5. Patient Portal: NEW**

**Added patient-specific queries:**
```graphql
type Query {
  myPatientProfile: Patient           # Patient sees their own record
  myExercisePrescriptions: [ExercisePrescription!]!  # Their exercises
  myAppointments: [Appointment!]!     # Their appointments
}
```

---

## 📋 **Next Steps: Implement Resolvers**

### **Priority 1: Authentication (Already Working)**
- ✅ `authenticate`
- ✅ `me`
- ✅ `logout`

### **Priority 2: Patients (2-3 hours)**
```typescript
// apps/backend/src/resolvers/patient-resolvers.ts

export const patientResolvers = {
  Query: {
    patient: async (_: any, { id }: { id: string }, context: AuthContext) => {
      // Verify permission (clinician or patient viewing own record)
      if (context.user.role === 'PATIENT') {
        // Find patient record by user_id
        const result = await query('SELECT * FROM patients WHERE user_id = $1', [context.user.id]);
        if (!result.rows[0] || result.rows[0].id !== id) {
          throw new Error('Unauthorized');
        }
      }
      
      const result = await query('SELECT * FROM patients WHERE id = $1', [id]);
      return result.rows[0];
    },
    
    patients: async (_: any, { organizationId }: any, context: AuthContext) => {
      // Only clinicians/admins can list patients
      if (context.user.role === 'PATIENT') {
        throw new Error('Unauthorized');
      }
      
      const orgId = organizationId || context.user.organizationId;
      const result = await query(
        'SELECT * FROM patients WHERE organization_id = $1 AND is_active = true',
        [orgId]
      );
      return result.rows;
    },
    
    myPatientProfile: async (_: any, __: any, context: AuthContext) => {
      if (context.user.role !== 'PATIENT') {
        throw new Error('Only patients can access this');
      }
      
      const result = await query('SELECT * FROM patients WHERE user_id = $1', [context.user.id]);
      return result.rows[0];
    }
  },
  
  Mutation: {
    createPatient: async (_: any, { input }: any, context: AuthContext) => {
      // Only clinicians/admins can create patients
      if (context.user.role === 'PATIENT') {
        throw new Error('Unauthorized');
      }
      
      const result = await query(
        `INSERT INTO patients (
          organization_id, first_name, last_name, date_of_birth, gender,
          email, phone, medical_record_number, assigned_clinician_id,
          medical_history, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *`,
        [
          context.user.organizationId,
          input.firstName,
          input.lastName,
          input.dateOfBirth,
          input.gender,
          input.email,
          input.phone,
          input.medicalRecordNumber,
          input.assignedClinicianId,
          input.medicalHistory || {},
          context.user.id
        ]
      );
      
      return result.rows[0];
    }
  }
};
```

### **Priority 3: ROM Sessions (3-4 hours)**
```typescript
// apps/backend/src/resolvers/rom-resolvers.ts

export const romResolvers = {
  Query: {
    romSessions: async (_: any, { patientId, clinicianId }: any, context: AuthContext) => {
      let whereClause = 'WHERE organization_id = $1';
      const params: any[] = [context.user.organizationId];
      
      if (patientId) {
        whereClause += ' AND patient_id = $2';
        params.push(patientId);
      }
      
      if (clinicianId) {
        const paramIdx = params.length + 1;
        whereClause += ` AND clinician_id = $${paramIdx}`;
        params.push(clinicianId);
      }
      
      const result = await query(
        `SELECT * FROM rom_sessions ${whereClause} ORDER BY session_date DESC`,
        params
      );
      return result.rows;
    }
  },
  
  Mutation: {
    createROMSession: async (_: any, { input }: any, context: AuthContext) => {
      const result = await query(
        `INSERT INTO rom_sessions (
          organization_id, patient_id, clinician_id, session_date, joint_type,
          flexion_degrees, extension_degrees, abduction_degrees, adduction_degrees,
          keypoints, ml_analysis, subjective, objective, assessment, plan, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
        RETURNING *`,
        [
          context.user.organizationId,
          input.patientId,
          context.user.id,
          input.sessionDate || new Date(),
          input.jointType,
          input.flexionDegrees,
          input.extensionDegrees,
          input.abductionDegrees,
          input.adductionDegrees,
          input.keypoints || null,
          input.mlAnalysis || null,
          input.subjective,
          input.objective,
          input.assessment,
          input.plan,
          context.user.id
        ]
      );
      
      return result.rows[0];
    }
  }
};
```

### **Priority 4: Exercise Prescriptions (4-5 hours)**
```typescript
// apps/backend/src/resolvers/exercise-resolvers.ts

export const exerciseResolvers = {
  Query: {
    exercises: async (_: any, { bodyPart, tags }: any, context: AuthContext) => {
      let whereClause = 'WHERE (organization_id = $1 OR is_public = true)';
      const params: any[] = [context.user.organizationId];
      
      if (bodyPart) {
        whereClause += ' AND body_part = $2';
        params.push(bodyPart);
      }
      
      const result = await query(
        `SELECT * FROM exercises ${whereClause} ORDER BY name`,
        params
      );
      return result.rows;
    },
    
    myExercisePrescriptions: async (_: any, __: any, context: AuthContext) => {
      if (context.user.role !== 'PATIENT') {
        throw new Error('Only patients can access this');
      }
      
      // Get patient record linked to this user
      const patientResult = await query(
        'SELECT id FROM patients WHERE user_id = $1',
        [context.user.id]
      );
      const patientId = patientResult.rows[0]?.id;
      
      if (!patientId) {
        return [];
      }
      
      const result = await query(
        `SELECT * FROM exercise_prescriptions 
         WHERE patient_id = $1 AND is_active = true
         ORDER BY created_at DESC`,
        [patientId]
      );
      return result.rows;
    }
  },
  
  Mutation: {
    createExercisePrescription: async (_: any, { input }: any, context: AuthContext) => {
      const result = await query(
        `INSERT INTO exercise_prescriptions (
          patient_id, exercise_id, clinician_id, sets, reps, duration_seconds,
          frequency, start_date, end_date, special_instructions, precautions,
          created_by, organization_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        RETURNING *`,
        [
          input.patientId,
          input.exerciseId,
          context.user.id,
          input.sets,
          input.reps,
          input.durationSeconds,
          input.frequency,
          input.startDate || new Date(),
          input.endDate,
          input.specialInstructions,
          input.precautions,
          context.user.id,
          context.user.organizationId
        ]
      );
      
      return result.rows[0];
    },
    
    logExerciseCompletion: async (_: any, { input }: any, context: AuthContext) => {
      if (context.user.role !== 'PATIENT') {
        throw new Error('Only patients can log exercises');
      }
      
      // Get patient record
      const patientResult = await query(
        'SELECT id FROM patients WHERE user_id = $1',
        [context.user.id]
      );
      const patientId = patientResult.rows[0]?.id;
      
      const result = await query(
        `INSERT INTO exercise_logs (
          prescription_id, patient_id, completed_at, scheduled_date,
          sets_completed, reps_completed, duration_seconds,
          pain_level, difficulty_level, notes, logged_by, organization_id
        ) VALUES ($1, $2, NOW(), $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *`,
        [
          input.prescriptionId,
          patientId,
          input.scheduledDate,
          input.setsCompleted,
          input.repsCompleted,
          input.durationSeconds,
          input.painLevel,
          input.difficultyLevel,
          input.notes,
          context.user.id,
          context.user.organizationId
        ]
      );
      
      return result.rows[0];
    }
  }
};
```

### **Priority 5: Appointments (2-3 hours)**
```typescript
// apps/backend/src/resolvers/appointment-resolvers.ts

export const appointmentResolvers = {
  Query: {
    appointments: async (_: any, { patientId, clinicianId, status }: any, context: AuthContext) => {
      let whereClause = 'WHERE organization_id = $1';
      const params: any[] = [context.user.organizationId];
      
      if (patientId) {
        whereClause += ' AND patient_id = $2';
        params.push(patientId);
      }
      
      if (clinicianId) {
        const idx = params.length + 1;
        whereClause += ` AND clinician_id = $${idx}`;
        params.push(clinicianId);
      }
      
      if (status) {
        const idx = params.length + 1;
        whereClause += ` AND status = $${idx}`;
        params.push(status);
      }
      
      const result = await query(
        `SELECT * FROM appointments ${whereClause} ORDER BY scheduled_start`,
        params
      );
      return result.rows;
    }
  },
  
  Mutation: {
    createAppointment: async (_: any, { input }: any, context: AuthContext) => {
      const result = await query(
        `INSERT INTO appointments (
          patient_id, clinician_id, organization_id,
          scheduled_start, scheduled_end, appointment_type, notes, created_by
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *`,
        [
          input.patientId,
          context.user.id,
          context.user.organizationId,
          input.scheduledStart,
          input.scheduledEnd,
          input.appointmentType,
          input.notes,
          context.user.id
        ]
      );
      
      return result.rows[0];
    }
  }
};
```

---

## 🔄 **How to Switch Schemas**

### **Step 1: Backup Old Schema**
```bash
# Already done - old schema is in apps/backend/src/schema.ts
mv apps/backend/src/schema.ts apps/backend/src/schema-old.ts
```

### **Step 2: Use New MVP Schema**
```bash
mv apps/backend/src/schema-mvp.ts apps/backend/src/schema.ts
```

### **Step 3: Update Imports**
```typescript
// apps/backend/src/main.ts or wherever schema is imported
import { typeDefs } from './schema';  // Now uses MVP schema
```

### **Step 4: Implement Resolvers**
Create these files in order:
1. `apps/backend/src/resolvers/patient-resolvers.ts`
2. `apps/backend/src/resolvers/rom-resolvers.ts`
3. `apps/backend/src/resolvers/exercise-resolvers.ts`
4. `apps/backend/src/resolvers/appointment-resolvers.ts`

### **Step 5: Register Resolvers**
```typescript
// apps/backend/src/resolvers/index.ts

import { patientResolvers } from './patient-resolvers';
import { romResolvers } from './rom-resolvers';
import { exerciseResolvers } from './exercise-resolvers';
import { appointmentResolvers } from './appointment-resolvers';

export const resolvers = {
  Query: {
    ...patientResolvers.Query,
    ...romResolvers.Query,
    ...exerciseResolvers.Query,
    ...appointmentResolvers.Query,
  },
  Mutation: {
    ...patientResolvers.Mutation,
    ...romResolvers.Mutation,
    ...exerciseResolvers.Mutation,
    ...appointmentResolvers.Mutation,
  }
};
```

---

## ✅ **Testing Checklist**

After implementing resolvers:

### **Authentication**
- [ ] Login as admin
- [ ] Login as clinician
- [ ] Login as patient
- [ ] `me` query returns correct user

### **Patients (Clinician)**
- [ ] Create patient
- [ ] List all patients
- [ ] View single patient
- [ ] Update patient

### **Patients (Patient Portal)**
- [ ] `myPatientProfile` returns linked record
- [ ] Cannot access other patients' data

### **ROM Sessions**
- [ ] Create ROM session
- [ ] View ROM sessions for patient
- [ ] SOAP notes save correctly

### **Exercise Prescriptions**
- [ ] List exercises
- [ ] Create prescription
- [ ] Patient sees their prescriptions
- [ ] Patient logs exercise completion

### **Appointments**
- [ ] Create appointment
- [ ] List appointments
- [ ] Cancel appointment

---

## 📊 **Estimated Implementation Time**

| Component | Time | Priority |
|-----------|------|----------|
| Patient resolvers | 2-3 hours | 🔴 HIGH |
| ROM resolvers | 3-4 hours | 🔴 HIGH |
| Exercise resolvers | 4-5 hours | 🔴 HIGH |
| Appointment resolvers | 2-3 hours | 🟡 MEDIUM |
| Audit log queries | 2-3 hours | 🟢 LOW (Phase 2) |

**Total**: ~13-18 hours for MVP resolvers

---

## 🚀 **You're Ready!**

Your GraphQL schema now perfectly matches your simplified MVP database. Once resolvers are implemented, you'll have a complete API for:
- ✅ Patient management
- ✅ ROM assessment
- ✅ Exercise prescription
- ✅ Appointment scheduling
- ✅ Patient portal
- ✅ HIPAA audit logging

**Next step**: Implement resolvers in priority order! 💪

