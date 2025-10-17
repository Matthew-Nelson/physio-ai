# 🔐 Authentication System - Test Examples

## Overview
The authentication system is now implemented with JWT tokens and role-based access control.

## Test Credentials (MVP)
- **Therapist**: `therapist@example.com` / `[USE_ENV_VAR]`
- **Patient**: `patient@example.com` / `[USE_ENV_VAR]`

> ⚠️ **SECURITY WARNING**: Never commit real passwords to source control!
> Use environment variables or secure credential management.

## GraphQL Queries & Mutations

### 1. Login
```graphql
mutation Login {
  login(email: "therapist@example.com", password: "[USE_ENV_VAR]") {
    token
    user {
      id
      email
      primaryRole
      name
    }
  }
}
```

### 2. Register New User
```graphql
mutation Register {
  register(input: {
    email: "newuser@example.com"
    name: "New User"
    primaryRole: PATIENT
  }) {
    token
    user {
      id
      email
      primaryRole
      name
    }
  }
}
```

### 3. Get Current User (Requires Auth)
```graphql
query Me {
  me {
    id
    email
    primaryRole
    name
    createdAt
  }
}
```

### 4. Get Sessions (Role-based Access)
```graphql
query Sessions {
  sessions {
    id
    userId
    exerciseId
    repCount
    averageFormScore
    feedback
    performedAt
  }
}
```

### 5. Log Exercise Session (Requires Auth)
```graphql
mutation LogSession {
  logSession(input: {
    exerciseId: "1"
    repCount: 10
    averageFormScore: 85.5
    jointMetrics: [
      {
        joint: "knee"
        angle: 90
        timestamp: 1000
      }
    ]
    feedback: ["Good form!", "Keep it up!"]
    duration: 120
  }) {
    id
    userId
    repCount
    averageFormScore
  }
}
```

## Using with HTTP Headers

### With Authorization Header
```bash
curl -X POST http://localhost:4000/graphql \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN_HERE" \
  -d '{"query": "query { me { id email primaryRole name } }"}'
```

## Role-Based Access Control

### Therapist Permissions
- ✅ View all sessions
- ✅ View specific user sessions
- ✅ Update any user
- ✅ Access all queries

### Patient Permissions
- ✅ View only their own sessions
- ✅ Update only their own profile
- ✅ Log their own sessions
- ❌ Cannot view other users' sessions

## Security Features

### JWT Token
- **Expiration**: 24 hours
- **Algorithm**: HS256
- **Secret**: Configurable via environment variable

### Password Security
- **Hashing**: bcrypt with salt rounds of 10
- **Storage**: Hashed passwords only (never plain text)

### Authentication Middleware
- **Automatic**: Extracts JWT from Authorization header
- **Context**: Provides user info to GraphQL resolvers
- **Optional**: Some queries work without auth (like exercises)

## Future Enhancements (Post-MVP)
- Password reset functionality
- Email verification
- OAuth providers (Google, Apple)
- Refresh token rotation
- Rate limiting
- Account lockout after failed attempts
- Two-factor authentication
- Session management
- Database integration for user storage
