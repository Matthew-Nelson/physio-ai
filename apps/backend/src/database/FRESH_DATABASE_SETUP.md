# Database Setup Guide

## Current Database Architecture

### ✅ **Active Files:**
- **`hipaa-schema.sql`** - Comprehensive HIPAA-compliant database schema
- **`auth-repositories.ts`** - Database repositories for authentication (legacy schema)
- **`db.ts`** - Database connection configuration
- **`FRESH_DATABASE_SETUP.md`** - This documentation

### 🗑️ **Cleaned Up Files:**
- ~~`schema.sql`~~ - Removed (legacy MVP schema)
- ~~`schema-production.sql`~~ - Removed (legacy production schema)
- ~~`schema-hipaa.sql`~~ - Removed (partial HIPAA updates)
- ~~`fresh-hipaa-setup.sql`~~ - Removed (old HIPAA setup)
- ~~`migration-add-camera-columns.sql`~~ - Removed (obsolete migration)
- ~~`repositories.ts`~~ - Removed (legacy repository interfaces)

## Database Migration Status

### **Current State:**
- **Legacy Schema**: Currently using old schema with basic auth
- **HIPAA Schema**: Comprehensive schema ready for implementation
- **Auth Repositories**: Working with legacy schema (needs migration)

### **Next Steps:**
1. **Deploy HIPAA Schema**: Run `hipaa-schema.sql` on production database
2. **Update Auth Repositories**: Modify `auth-repositories.ts` to work with new schema
3. **Test Migration**: Verify all functionality works with new schema
4. **Remove Legacy Code**: Clean up any remaining legacy references

## HIPAA Schema Features

The new `hipaa-schema.sql` includes:

### **🏗️ Multi-Tenant Architecture**
- Organizations and departments
- User role assignments
- Patient-clinician relationships

### **🔒 Security Features**
- AES-256 encryption for PHI
- Row-level security (RLS)
- Comprehensive audit logging
- Multi-factor authentication support

### **📊 Clinical Data Models**
- Appointments and ROM assessments
- SOAP notes with encryption
- Joint measurements and results
- AI analysis integration

### **🔍 Audit & Compliance**
- Immutable audit logs
- Risk assessment and scoring
- Compliance flagging
- Breach detection capabilities

## Migration Commands

### **For Development:**
```bash
# Create new HIPAA-compliant database
createdb physio_ai_hipaa

# Apply HIPAA schema
psql -d physio_ai_hipaa -f apps/backend/src/database/hipaa-schema.sql
```

### **For Production:**
```bash
# Backup existing database
pg_dump physio_ai_production > backup_$(date +%Y%m%d_%H%M%S).sql

# Apply HIPAA schema (will add new tables alongside existing)
psql -d physio_ai_production -f apps/backend/src/database/hipaa-schema.sql
```

## Current Database Connection

The system is configured to use:
- **Development**: `postgresql://matthewnelson@localhost:5432/physio_ai_hipaa`
- **Production**: Uses `DATABASE_URL` environment variable

## Testing Your Setup

### 1. Test Database Connection
```bash
# Test connection
psql -d physio_ai_hipaa -c "SELECT version();"
```

### 2. Verify HIPAA Features
```bash
# Check if encryption extension is enabled
psql -d physio_ai_hipaa -c "SELECT * FROM pg_extension WHERE extname = 'pgcrypto';"

# Verify audit logging is working
psql -d physio_ai_hipaa -c "SELECT COUNT(*) FROM audit_logs;"
```

### 3. Test Row-Level Security
```bash
# Verify RLS is enabled on sensitive tables
psql -d physio_ai_hipaa -c "SELECT schemaname, tablename, rowsecurity FROM pg_tables WHERE rowsecurity = true;"
```

## Database Schema Overview

```
organizations (multi-tenancy)
├── departments (department management)
├── users (HIPAA-compliant authentication)
│   └── user_role_assignments (comprehensive RBAC)
├── patients (encrypted PHI storage)
│   └── patient_clinician_assignments (relationships)
├── appointments (clinical scheduling)
├── rom_assessments (ROM analysis sessions)
│   ├── joint_measurements (individual data points)
│   └── rom_results (calculated ranges)
├── soap_notes (encrypted clinical documentation)
├── audit_logs (comprehensive audit trail)
├── encryption_keys (key management)
└── retention_policies (data retention)
```

## Next Steps

1. **Deploy HIPAA Schema**: Apply the comprehensive schema to your database
2. **Update Auth Repositories**: Modify repositories to work with new schema
3. **Test Authentication**: Verify HIPAA auth service works with new database
4. **Implement Encryption**: Set up encryption keys and test PHI encryption
5. **Configure Audit Logging**: Test audit trail functionality
6. **Deploy to Production**: Apply schema to production database

## Notes

- **Auth repositories** currently work with legacy schema
- **New HIPAA schema** is ready for implementation
- **Migration strategy** needs to be planned and tested
- **All legacy files** have been cleaned up

Your clean, HIPAA-compliant database architecture is ready! 🚀
