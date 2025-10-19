# Database Migration Strategy for Simplified RBAC/HIPAA

**Date**: October 19, 2025  
**Context**: Migrating from complex enterprise RBAC to simplified MVP RBAC  
**Current State**: No meaningful production data on deployed database

---

## 🎯 **Recommendation: Fresh Start (Schema Reset)**

### **Why Start Fresh?**

✅ **Pros:**
- Clean implementation of simplified schema (5 tables vs 15+)
- No complex data transformation logic needed
- Eliminates legacy columns and over-engineered structure
- Faster to implement (hours vs days)
- Clear audit log chain starting from "GENESIS"
- Perfect for MVP launch

❌ **Cons:**
- Loses any existing test data (but you said it's not meaningful)
- Can't rollback to old schema easily (but why would you?)

### **Decision: ✅ Use Fresh Schema**

**Reasoning:**
1. You have NO production users yet
2. Current data is just mock/test data
3. Simplified schema is fundamentally different (can't easily migrate)
4. MVP launch is the perfect time for a clean slate

---

## 📋 **Migration Plan**

### **Phase 1: Create New Schema (1 hour)**

#### **Step 1: Create Fresh Migration Script**

Create: `apps/backend/migrations/001_fresh_mvp_schema.sql`

```sql
-- ============================================
-- Fresh MVP Schema for Simplified RBAC/HIPAA
-- Date: 2025-10-19
-- Description: Clean slate with 5 core tables
-- ============================================

-- Drop existing tables (if any)
DROP TABLE IF EXISTS audit_logs CASCADE;
DROP TABLE IF EXISTS rom_sessions CASCADE;
DROP TABLE IF EXISTS patients CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLE: Organizations
-- ============================================
CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  
  -- Simple type classification
  type VARCHAR(50) NOT NULL CHECK (type IN ('SOLO', 'SMALL_CLINIC', 'LARGE_CLINIC')),
  
  -- Contact info
  email VARCHAR(255),
  phone VARCHAR(20),
  
  -- HIPAA basics
  hipaa_agreed BOOLEAN DEFAULT false,
  hipaa_agreed_date TIMESTAMP,
  hipaa_agreed_by UUID,
  
  -- Audit
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_organizations_type ON organizations(type);

-- ============================================
-- TABLE: Users
-- ============================================
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(255) NOT NULL,
  
  -- ONE role field (3 roles only!)
  role VARCHAR(50) NOT NULL CHECK (role IN ('CLINICIAN', 'CLINIC_ADMIN', 'PATIENT')),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  
  -- Professional info (for clinicians only, NULL for patients)
  license_number VARCHAR(100),
  license_state VARCHAR(2),
  license_expiry DATE,
  
  -- Security (basic)
  mfa_enabled BOOLEAN DEFAULT false,
  mfa_secret VARCHAR(255),
  password_last_changed TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  last_login TIMESTAMP,
  is_active BOOLEAN DEFAULT true,
  
  -- HIPAA training (simple checkbox)
  hipaa_training_completed BOOLEAN DEFAULT false,
  hipaa_training_date DATE,
  
  -- Audit
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

CREATE INDEX idx_users_org ON users(organization_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- ============================================
-- TABLE: Patients
-- ============================================
CREATE TABLE patients (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Organization isolation
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  
  -- Basic demographics
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  date_of_birth DATE NOT NULL,
  gender VARCHAR(20),
  
  -- Contact (can be encrypted at application layer if needed)
  email VARCHAR(255),
  phone VARCHAR(20),
  
  -- Clinical
  medical_record_number VARCHAR(50),
  assigned_clinician_id UUID REFERENCES users(id),
  
  -- Simple medical history (JSON for flexibility)
  medical_history JSONB DEFAULT '{}',
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  
  -- Audit
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  created_by UUID NOT NULL REFERENCES users(id),
  updated_by UUID REFERENCES users(id)
);

CREATE INDEX idx_patients_org ON patients(organization_id);
CREATE INDEX idx_patients_clinician ON patients(assigned_clinician_id);
CREATE INDEX idx_patients_mrn ON patients(medical_record_number);
CREATE INDEX idx_patients_name ON patients(last_name, first_name);

-- ============================================
-- TABLE: ROM Sessions
-- ============================================
CREATE TABLE rom_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Organization & patient
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  patient_id UUID NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  clinician_id UUID NOT NULL REFERENCES users(id),
  
  -- Session data
  session_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  joint_type VARCHAR(50) NOT NULL,
  
  -- ROM measurements (in degrees)
  flexion_degrees DECIMAL(5,2),
  extension_degrees DECIMAL(5,2),
  abduction_degrees DECIMAL(5,2),
  adduction_degrees DECIMAL(5,2),
  internal_rotation_degrees DECIMAL(5,2),
  external_rotation_degrees DECIMAL(5,2),
  
  -- ML analysis results (JSON for flexibility)
  keypoints JSONB,
  ml_analysis JSONB,
  
  -- Clinical notes (SOAP format)
  subjective TEXT,
  objective TEXT,
  assessment TEXT,
  plan TEXT,
  
  -- Audit
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  created_by UUID NOT NULL REFERENCES users(id)
);

CREATE INDEX idx_rom_org ON rom_sessions(organization_id);
CREATE INDEX idx_rom_patient ON rom_sessions(patient_id);
CREATE INDEX idx_rom_date ON rom_sessions(session_date);
CREATE INDEX idx_rom_joint ON rom_sessions(joint_type);

-- ============================================
-- TABLE: Audit Logs (CRITICAL for HIPAA)
-- ============================================
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  
  -- Who (denormalized for audit integrity)
  user_id UUID NOT NULL REFERENCES users(id),
  user_role VARCHAR(50) NOT NULL,
  user_email VARCHAR(255) NOT NULL,
  
  -- What
  action VARCHAR(100) NOT NULL,
  resource_type VARCHAR(50) NOT NULL,
  resource_id UUID,
  
  -- Context
  organization_id UUID NOT NULL REFERENCES organizations(id),
  
  -- PHI flag (CRITICAL for HIPAA)
  contains_phi BOOLEAN DEFAULT false NOT NULL,
  
  -- Success/failure
  status VARCHAR(20) NOT NULL CHECK (status IN ('SUCCESS', 'FAILURE', 'DENIED')),
  error_message TEXT,
  
  -- Technical context
  ip_address INET,
  user_agent TEXT,
  request_id VARCHAR(100),
  
  -- Immutability (blockchain-style chain of trust)
  hash VARCHAR(64) NOT NULL,
  previous_hash VARCHAR(64),
  
  -- Simple risk assessment
  risk_level VARCHAR(20) CHECK (risk_level IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL'))
);

-- Indexes for compliance queries (MUST be able to query quickly)
CREATE INDEX idx_audit_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX idx_audit_user ON audit_logs(user_id, timestamp DESC);
CREATE INDEX idx_audit_phi ON audit_logs(contains_phi, timestamp DESC) WHERE contains_phi = true;
CREATE INDEX idx_audit_org ON audit_logs(organization_id, timestamp DESC);
CREATE INDEX idx_audit_risk ON audit_logs(risk_level, timestamp DESC) WHERE risk_level IN ('HIGH', 'CRITICAL');
CREATE INDEX idx_audit_action ON audit_logs(action, timestamp DESC);

-- Prevent deletion (immutability - HIPAA requirement)
CREATE RULE audit_logs_immutable AS ON DELETE TO audit_logs DO INSTEAD NOTHING;
CREATE RULE audit_logs_no_update AS ON UPDATE TO audit_logs DO INSTEAD NOTHING;

-- ============================================
-- Initial System Audit Log
-- ============================================
INSERT INTO audit_logs (
  user_id,
  user_role,
  user_email,
  action,
  resource_type,
  organization_id,
  contains_phi,
  status,
  hash,
  previous_hash,
  risk_level
) VALUES (
  '00000000-0000-0000-0000-000000000000',
  'SYSTEM',
  'system@physioai.com',
  'database:initialize',
  'schema',
  '00000000-0000-0000-0000-000000000000',
  false,
  'SUCCESS',
  'GENESIS',
  'GENESIS',
  'LOW'
);

-- ============================================
-- Success Message
-- ============================================
DO $$
BEGIN
  RAISE NOTICE '✅ Fresh MVP schema created successfully!';
  RAISE NOTICE '   - 5 core tables created';
  RAISE NOTICE '   - HIPAA audit logging enabled';
  RAISE NOTICE '   - Ready for mock data generation';
END $$;
```

#### **Step 2: Update Migration Runner**

Update `apps/backend/migrate-database.js`:

```javascript
const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

async function migrate() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    console.log('🗄️  Running database migration...');
    
    // Read fresh schema
    const schemaPath = path.join(__dirname, 'migrations', '001_fresh_mvp_schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    // Execute
    await pool.query(schemaSql);
    
    console.log('✅ Migration complete!');
    
    // Show table count
    const result = await pool.query(`
      SELECT COUNT(*) as table_count 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
    `);
    console.log(`📊 Tables created: ${result.rows[0].table_count}`);
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run if called directly
if (require.main === module) {
  migrate()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { migrate };
```

---

### **Phase 2: Generate MVP Mock Data (30 min)**

Create: `scripts/generate-mvp-mock-data.js`

```javascript
const { Pool } = require('pg');
const bcrypt = require('bcrypt');

async function generateMockData() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    console.log('🎭 Generating MVP mock data...\n');

    // 1. Create Demo Organization
    console.log('1/5 Creating demo organization...');
    const orgResult = await pool.query(`
      INSERT INTO organizations (name, type, email, phone, hipaa_agreed, hipaa_agreed_date)
      VALUES ($1, $2, $3, $4, $5, NOW())
      RETURNING id
    `, [
      'Pilot Physical Therapy',
      'SMALL_CLINIC',
      'admin@pilotpt.com',
      '555-0100',
      true
    ]);
    const orgId = orgResult.rows[0].id;
    console.log(`   ✅ Organization created: ${orgId}`);

    // 2. Create Demo Users
    console.log('2/5 Creating demo users...');
    const passwordHash = await bcrypt.hash('demo123', 10);

    // Clinic Admin
    const adminResult = await pool.query(`
      INSERT INTO users (
        email, password_hash, name, role, organization_id,
        hipaa_training_completed, hipaa_training_date, is_active
      ) VALUES ($1, $2, $3, $4, $5, true, NOW(), true)
      RETURNING id
    `, [
      'admin@pilotpt.com',
      passwordHash,
      'Sarah Admin',
      'CLINIC_ADMIN',
      orgId
    ]);
    const adminId = adminResult.rows[0].id;
    console.log(`   ✅ Clinic Admin: admin@pilotpt.com / demo123`);

    // Clinician
    const clinicianResult = await pool.query(`
      INSERT INTO users (
        email, password_hash, name, role, organization_id,
        license_number, license_state, license_expiry,
        hipaa_training_completed, hipaa_training_date, is_active
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, NOW(), true)
      RETURNING id
    `, [
      'drsmith@pilotpt.com',
      passwordHash,
      'Dr. John Smith',
      'CLINICIAN',
      orgId,
      'PT-12345',
      'CA',
      new Date('2026-12-31')
    ]);
    const clinicianId = clinicianResult.rows[0].id;
    console.log(`   ✅ Clinician: drsmith@pilotpt.com / demo123`);

    // Update organization hipaa_agreed_by
    await pool.query(`
      UPDATE organizations SET hipaa_agreed_by = $1 WHERE id = $2
    `, [adminId, orgId]);

    // 3. Create Demo Patients
    console.log('3/5 Creating demo patients...');
    const patientResult = await pool.query(`
      INSERT INTO patients (
        organization_id, first_name, last_name, date_of_birth, gender,
        email, phone, medical_record_number, assigned_clinician_id,
        medical_history, is_active, created_by
      ) VALUES 
        ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, true, $11),
        ($1, $12, $13, $14, $15, $16, $17, $18, $9, $19, true, $11),
        ($1, $20, $21, $22, $23, $24, $25, $26, $9, $27, true, $11)
      RETURNING id
    `, [
      orgId,
      // Patient 1
      'Jane', 'Doe', new Date('1985-05-15'), 'Female',
      'jane.doe@example.com', '555-0101', 'MRN-001', clinicianId,
      JSON.stringify({ conditions: ['Post-op ACL repair'], allergies: [] }),
      clinicianId,
      // Patient 2
      'Robert', 'Johnson', new Date('1972-08-22'), 'Male',
      'robert.j@example.com', '555-0102', 'MRN-002',
      JSON.stringify({ conditions: ['Chronic shoulder pain'], allergies: ['Penicillin'] }),
      // Patient 3
      'Maria', 'Garcia', new Date('1990-03-10'), 'Female',
      'maria.garcia@example.com', '555-0103', 'MRN-003',
      JSON.stringify({ conditions: ['Hip replacement recovery'], allergies: [] })
    ]);
    const patientIds = patientResult.rows.map(r => r.id);
    console.log(`   ✅ 3 patients created`);

    // 4. Create Demo ROM Sessions
    console.log('4/5 Creating demo ROM sessions...');
    await pool.query(`
      INSERT INTO rom_sessions (
        organization_id, patient_id, clinician_id,
        session_date, joint_type,
        flexion_degrees, extension_degrees,
        subjective, objective, assessment, plan,
        created_by
      ) VALUES 
        ($1, $2, $3, NOW() - INTERVAL '7 days', 'knee', 120.5, 5.0,
         'Patient reports decreased pain this week',
         'ROM improved from 110° to 120° flexion',
         'Progressing well post-op',
         'Continue current exercise regimen',
         $3),
        ($1, $2, $3, NOW() - INTERVAL '3 days', 'knee', 125.0, 3.0,
         'Minimal pain during exercises',
         'Further improvement in flexion ROM',
         'Ahead of typical recovery timeline',
         'Advance to resistance exercises',
         $3),
        ($1, $4, $3, NOW() - INTERVAL '5 days', 'shoulder', 150.0, 40.0,
         'Shoulder stiffness in morning',
         'Limited overhead reach',
         'Frozen shoulder symptoms improving',
         'Add mobilization techniques',
         $3)
    `, [orgId, patientIds[0], clinicianId, patientIds[1]]);
    console.log(`   ✅ 3 ROM sessions created`);

    // 5. Create Audit Logs
    console.log('5/5 Creating audit logs...');
    const auditHash = require('crypto').createHash('sha256')
      .update(JSON.stringify({ action: 'mock_data_generated', timestamp: new Date() }))
      .digest('hex');
    
    await pool.query(`
      INSERT INTO audit_logs (
        user_id, user_role, user_email, action, resource_type,
        organization_id, contains_phi, status, hash, previous_hash, risk_level
      ) VALUES ($1, $2, $3, $4, $5, $6, false, 'SUCCESS', $7, 'GENESIS', 'LOW')
    `, [
      adminId,
      'CLINIC_ADMIN',
      'admin@pilotpt.com',
      'mock_data:generate',
      'system',
      orgId,
      auditHash
    ]);
    console.log(`   ✅ Audit log created`);

    console.log('\n✅ MVP mock data generation complete!');
    console.log('\n📋 Demo Credentials:');
    console.log('   Admin:     admin@pilotpt.com / demo123');
    console.log('   Clinician: drsmith@pilotpt.com / demo123');
    console.log('\n📊 Summary:');
    console.log('   - 1 organization');
    console.log('   - 2 users (1 admin, 1 clinician)');
    console.log('   - 3 patients');
    console.log('   - 3 ROM sessions');

  } catch (error) {
    console.error('❌ Mock data generation failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

// Run if called directly
if (require.main === module) {
  generateMockData()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { generateMockData };
```

---

### **Phase 3: Execute Migration**

```bash
# 1. Backup current database (just in case)
pg_dump $DATABASE_URL > backup_pre_mvp_$(date +%Y%m%d).sql

# 2. Run fresh schema migration
cd /Users/matthewnelson/Workspace/physio-ai
node apps/backend/migrate-database.js

# 3. Generate mock data
node scripts/generate-mvp-mock-data.js
```

---

## 📊 **Alternative: Incremental Migration (NOT RECOMMENDED)**

If you had production data, you'd need to:

```sql
-- 1. Create mapping tables
CREATE TABLE role_mapping (
  old_role VARCHAR(100),
  new_role VARCHAR(50)
);

-- 2. Migrate users
INSERT INTO users_new (email, role, ...)
SELECT email, 
  CASE 
    WHEN role IN ('PHYSICAL_THERAPIST', 'OCCUPATIONAL_THERAPIST') THEN 'CLINICIAN'
    WHEN role = 'CLINIC_ADMINISTRATOR' THEN 'CLINIC_ADMIN'
    ELSE 'PATIENT'
  END as role,
  ...
FROM users_old;

-- 3. Migrate patients (complex join logic)
-- 4. Migrate ROM sessions (data transformation)
-- 5. Rebuild audit log chain (complex!)
```

**Complexity**: 2-3 days of work vs 2 hours for fresh start

---

## ✅ **Recommendation**

### **Use Fresh Schema Because:**

1. ✅ No production data to preserve
2. ✅ Simplified schema is fundamentally different
3. ✅ Clean audit log chain from day 1
4. ✅ Faster implementation (2 hours vs 2-3 days)
5. ✅ No risk of migration bugs
6. ✅ Perfect timing for MVP launch

### **When to Use Incremental Migration:**

- ❌ You have production users with real data
- ❌ You need to preserve historical records
- ❌ Compliance requires data retention
- ❌ You're adding features (not restructuring)

---

## 🚀 **Next Steps**

1. Create fresh schema migration (`001_fresh_mvp_schema.sql`)
2. Update migration runner (`migrate-database.js`)
3. Create mock data generator (`generate-mvp-mock-data.js`)
4. Test locally
5. Deploy to staging
6. Verify all works
7. Deploy to production

**Estimated Time**: 2-3 hours total

---

**Decision**: ✅ **Use fresh schema migration for MVP launch**

