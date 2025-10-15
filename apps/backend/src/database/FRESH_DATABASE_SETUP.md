# Fresh HIPAA Database Setup

This guide helps you create a brand new HIPAA-compliant database for local development and testing.

## Quick Start

### Option 1: Automated Setup (Recommended)

```bash
# Run the automated setup script
./scripts/setup-hipaa-db.sh

# Or with custom options
./scripts/setup-hipaa-db.sh -n my_hipaa_db -u myuser
```

### Option 2: Manual Setup

```bash
# 1. Create a new database
createdb physio_ai_hipaa

# 2. Run the setup script
psql -d physio_ai_hipaa -f apps/backend/src/database/fresh-hipaa-setup.sql
```

## What You Get

### 🏗️ **Complete HIPAA-Compliant Schema**
- **Organizations**: Multi-tenancy support
- **Users**: Enhanced authentication with MFA support
- **Sessions**: Secure session management with refresh tokens
- **Audit Logs**: Immutable audit trail for all actions
- **Security Events**: Comprehensive security monitoring
- **RBAC**: Role-based access control with fine-grained permissions
- **Exercises**: Your existing exercise functionality
- **Data Retention**: Automated cleanup policies

### 👥 **Test Users Ready to Use**
- **Clinician**: `clinician@physioai.dev` / `password`
- **Admin**: `admin@physioai.dev` / `password`
- **Patient**: `patient@physioai.dev` / `password`

### 🔐 **HIPAA Security Features**
- Strong password requirements
- Account lockout after failed attempts
- Session management with expiration
- Comprehensive audit logging
- Role-based access control
- Data encryption support

## Environment Setup

After creating your database, update your environment variables:

```bash
# Add to your .env file
DATABASE_URL="postgresql://postgres@localhost:5432/physio_ai_hipaa"
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
JWT_REFRESH_SECRET="your-super-secret-refresh-key-change-in-production"
JWT_EXPIRES_IN="1h"
REFRESH_TOKEN_EXPIRES_IN="7d"
BCRYPT_ROUNDS="12"
```

## Testing Your Setup

### 1. Test Authentication

```graphql
# Test basic authentication
mutation {
  authenticate(email: "clinician@physioai.dev", password: "password") {
    user { id email role name organizationId mfaEnabled }
    token
    refreshToken
    expiresIn
  }
}
```

### 2. Test Role-Based Access

```graphql
# Test user info (should show organization and role)
query {
  me {
    id
    email
    role
    name
    organizationId
    mfaEnabled
    lastLogin
  }
}
```

### 3. Check Audit Logs

```sql
-- View recent authentication events
SELECT * FROM audit_logs 
WHERE action = 'LOGIN_SUCCESS' 
ORDER BY timestamp DESC 
LIMIT 10;

-- View security events
SELECT * FROM security_events 
ORDER BY timestamp DESC 
LIMIT 10;
```

## Advantages of Fresh Database Approach

### ✅ **Clean Development Environment**
- No legacy data to worry about
- Perfect for testing new HIPAA features
- Easy to reset if needed
- No migration complexity

### ✅ **Faster Development**
- Instant setup
- No risk of breaking existing data
- Can iterate quickly on schema changes
- Easy to test different scenarios

### ✅ **Future Migration Strategy**
- Use this as your "migration test environment"
- Validate migration scripts before production
- Test HIPAA features thoroughly
- When ready, apply migration to production

## Database Schema Overview

```
organizations (multi-tenancy)
├── users (HIPAA-compliant authentication)
│   ├── user_sessions (session management)
│   └── user_role_assignments (RBAC)
├── roles (system roles)
│   └── permissions (fine-grained access)
├── audit_logs (immutable audit trail)
├── security_events (security monitoring)
├── exercises (existing functionality)
│   ├── exercise_angles
│   └── exercise_sessions
│       └── joint_metrics
├── encryption_keys (data protection)
└── data_retention_policies (compliance)
```

## Next Steps

1. **Start Your Backend**: `nx run backend:serve`
2. **Test Authentication**: Use the GraphQL playground
3. **Explore HIPAA Features**: Check audit logs and security events
4. **Enable MFA**: Test multi-factor authentication
5. **Configure RBAC**: Customize roles and permissions

## Troubleshooting

### Database Connection Issues
```bash
# Check if PostgreSQL is running
pg_ctl status

# Check if database exists
psql -l | grep physio_ai_hipaa
```

### Permission Issues
```bash
# Make sure you have database creation privileges
psql -c "CREATE DATABASE test_db;" && psql -c "DROP DATABASE test_db;"
```

### Script Not Found
```bash
# Make sure you're in the project root
cd /Users/matthewnelson/Workspace/physio-ai
./scripts/setup-hipaa-db.sh
```

## Cleanup

If you need to start over:

```bash
# Drop the database
dropdb physio_ai_hipaa

# Recreate it
./scripts/setup-hipaa-db.sh
```

Your fresh HIPAA-compliant database is ready for development! 🚀
