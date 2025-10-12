# 🗄️ PostgreSQL Database Setup Guide

## What We Just Did

### ✅ Database Created
- **Database Name**: `physio_ai_dev`
- **Location**: Local PostgreSQL on your Mac
- **Version**: PostgreSQL 17

### ✅ Tables Created
1. **users** - Stores therapists and patients
2. **exercises** - Available exercises
3. **exercise_angles** - Ideal form angles for each exercise
4. **exercise_sessions** - Records of completed exercises
5. **joint_metrics** - Pose data captured during sessions

### ✅ Sample Data Loaded
- 2 test users (therapist and patient)
- 1 exercise (Squat)
- Form guidelines for squat

---

## Understanding the Database Structure

### How Data is Organized

Think of the database like filing cabinets:

```
📦 Database (physio_ai_dev)
├── 📁 users (who uses the app)
│   ├── 👨‍⚕️ Dr. Sarah Johnson (therapist@example.com)
│   └── 👤 John Doe (patient@example.com)
│
├── 📁 exercises (what exercises exist)
│   └── 🏋️ Squat
│       ├── Description
│       └── Instructions (5 steps)
│
├── 📁 exercise_angles (ideal form for each exercise)
│   ├── Knee: 80°-100°
│   └── Hip: 70°-110°
│
├── 📁 exercise_sessions (records of workouts)
│   └── (empty - will be filled as users exercise)
│
└── 📁 joint_metrics (detailed pose data)
    └── (empty - will be filled as users exercise)
```

### Relationships Between Tables

```
users
  ↓ has many
exercise_sessions
  ↓ has many
joint_metrics

exercises
  ↓ has many
exercise_angles
  ↓ references
exercise_sessions
```

---

## Local Development Setup

### Connection String
```
postgresql://matthewnelson@localhost:5432/physio_ai_dev
```

**Breaking it down:**
- `postgresql://` - Protocol (talking to PostgreSQL)
- `matthewnelson` - Your Mac username
- `@localhost` - Database is on your machine
- `:5432` - Default PostgreSQL port
- `/physio_ai_dev` - Database name

### Environment Variable
Create `.env` file in `apps/backend/`:
```bash
DATABASE_URL=postgresql://matthewnelson@localhost:5432/physio_ai_dev
JWT_SECRET=your-super-secret-jwt-key-change-in-production
NODE_ENV=development
```

---

## How the Code Uses the Database

### 1. Connection Pool (`apps/backend/src/database/db.ts`)
```typescript
// Opens 20 connections and keeps them ready
const pool = new Pool({ connectionString: DATABASE_URL });

// When you need data:
const result = await pool.query('SELECT * FROM users');
```

**Why a Pool?**
- Opening a connection is slow (~100ms)
- Pool keeps connections open and ready
- Like having 20 phone lines instead of 1

### 2. Repositories (`apps/backend/src/database/repositories.ts`)
```typescript
// Instead of writing SQL everywhere:
const user = await UserRepository.findByEmail('patient@example.com');

// The repository handles the SQL:
// SELECT * FROM users WHERE email = 'patient@example.com'
```

**Benefits:**
- Cleaner code
- Reusable queries
- Type safety
- Easier to test

### 3. Auth Service (Updated)
```typescript
// OLD (in-memory):
const users = [...]; // Lost on restart

// NEW (database):
const user = await UserRepository.findByEmail(email); // Persists forever
```

---

## Database Operations You Can Do

### View All Users
```bash
psql -d physio_ai_dev -c "SELECT id, email, name, role FROM users;"
```

### View All Sessions
```bash
psql -d physio_ai_dev -c "SELECT * FROM exercise_sessions;"
```

### Count Sessions Per User
```bash
psql -d physio_ai_dev -c "
  SELECT u.name, COUNT(s.id) as session_count 
  FROM users u 
  LEFT JOIN exercise_sessions s ON u.id = s.user_id 
  GROUP BY u.name;
"
```

### Delete All Sessions (for testing)
```bash
psql -d physio_ai_dev -c "DELETE FROM exercise_sessions;"
```

### Reset Database to Fresh State
```bash
psql -d physio_ai_dev -f apps/backend/src/database/schema.sql
```

---

## Testing Your Database

### 1. Start the Backend
```bash
nx serve backend
```

**You should see:**
```
Testing database connection...
✅ Database connected: 2025-10-11T12:34:56.789Z
🚀 Server ready at http://localhost:4000/graphql
```

### 2. Test Login (Uses Database)
Open GraphQL Playground: http://localhost:4000/graphql

```graphql
mutation {
  login(email: "patient@example.com", password: "password") {
    token
    user {
      id
      name
      role
    }
  }
}
```

**This query:**
1. Queries database for user
2. Verifies password
3. Returns JWT token

### 3. Test Session Logging
```graphql
mutation {
  logSession(input: {
    exerciseId: "550e8400-e29b-41d4-a716-446655440003"
    repCount: 10
    averageFormScore: 85.5
    jointMetrics: []
    feedback: ["Good form!"]
  }) {
    id
    repCount
    averageFormScore
  }
}
```

**This creates a real database record!**

---

## Common Issues & Solutions

### Issue: "Connection refused"
**Problem:** PostgreSQL not running

**Solution:**
```bash
# Check if PostgreSQL is running
pg_isready

# If not running, start it (Postgres.app):
# Open Postgres.app and click "Start"
```

### Issue: "Database does not exist"
**Problem:** Database not created

**Solution:**
```bash
createdb physio_ai_dev
psql -d physio_ai_dev -f apps/backend/src/database/schema.sql
```

### Issue: "Password authentication failed"
**Problem:** PostgreSQL password required

**Solution:** Update connection string in `.env`:
```
DATABASE_URL=postgresql://username:password@localhost:5432/physio_ai_dev
```

---

## Data Persistence

### What Persists:
- ✅ Users
- ✅ Exercises
- ✅ Sessions
- ✅ Joint metrics

### What Doesn't Persist:
- ❌ JWT tokens (stored in mobile app)
- ❌ Apollo cache
- ❌ Server memory

### When Data is Lost:
- Never (unless you delete it or drop the database)

### Backup Your Data:
```bash
# Backup
pg_dump physio_ai_dev > backup.sql

# Restore
psql -d physio_ai_dev < backup.sql
```

---

## Next Steps: Production Database

For production deployment, we'll use **Supabase** (free PostgreSQL hosting):
- Same PostgreSQL, just hosted in the cloud
- Change connection string, everything else works
- Includes backups, monitoring, and scaling

**Coming up next!**

---

**Status:** ✅ Local Database Complete
**Next:** Deploy to cloud platform

