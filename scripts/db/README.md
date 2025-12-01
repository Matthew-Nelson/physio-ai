# Database Management Scripts

This directory contains scripts for managing your local development database.

## Quick Start

### First-Time Setup

```bash
# 1. Ensure PostgreSQL is running
# 2. Create database
createdb physio_ai

# 3. Set up environment variable (add to your shell profile)
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/physio_ai"

# 4. Run migrations
npm run db:migrate

# 5. Seed with test data
npm run db:seed
```

### Daily Development

```bash
# Reset database to clean state with fresh test data
npm run db:reset

# Just seed data (without running migrations)
npm run db:seed

# Just run migrations (without seeding)
npm run db:migrate
```

## What Gets Seeded

The seed script (`seed-dev-data.ts`) creates realistic test data:

### Organizations (2)
- **Metro Physical Therapy** (Small Clinic)
- **Sports Rehab & Wellness Center** (Large Clinic)

### Users (10 total)
- **4 Admins** (2 per organization)
- **6 Clinicians** (3 per organization)

**Default Password**: `Test123!` (for all users)

**Login Credentials**:
```
Metro PT:
  Admin:      admin@metro-pt.com
  Clinician:  dr.smith@metro-pt.com

Sports Rehab:
  Admin:      admin@sports-rehab.com
  Clinician:  dr.williams@sports-rehab.com
```

### Locations (4)
- 2 clinic locations per organization

### Patients (~33 total)
- 18 patients for Metro PT
- 15 patients for Sports Rehab
- Diverse demographics (age, gender, race, ethnicity, language)
- Realistic addresses, contacts, insurance info
- Unique medical record numbers (MRN-XXXXXXXXXX)

### Clinical Data
- **~50 Cases** - Episodes of care with diagnosis codes, treatment types, insurance authorizations
- **~150 Encounters** - Clinical visits with SOAP notes (subjective, objective, assessment, plan)
- **~100 Appointments** - Scheduled appointments (past and future)
- **~50 Medications** - Current medication lists with RxNorm codes, dosages, routes
- **~30 Allergies** - Allergy intolerances with SNOMED codes, criticality, reactions
- **12 Exercises** - Exercise library (knee, back, shoulder, core exercises)
- **~40 Exercise Prescriptions** - Treatment plans with prescribed exercises (sets, reps, frequency)

## Customization

Edit `seed-dev-data.ts` to customize:

```typescript
// Line ~670: Number of patients per organization
for (let i = 0; i < 18; i++) {  // Change this number
  // ...
}

// Line ~450: Number of encounters per case
const numEncounters = randomInt(2, 4);  // Change min/max

// Line ~500: Probability of creating exercise prescription
if (caseData.status === 'ACTIVE' && randomBool(0.8)) {  // 80% chance
  // ...
}
```

## Database Connection

The script uses the `DATABASE_URL` environment variable. You can set this:

**Option 1: Environment variable** (recommended)
```bash
export DATABASE_URL="postgresql://user:password@localhost:5432/physio_ai"
```

**Option 2: Create `.env` file in project root**
```bash
echo 'DATABASE_URL="postgresql://user:password@localhost:5432/physio_ai"' > .env
```

**Option 3: Edit `seed-dev-data.ts` directly** (not recommended)
```typescript
const pool = new Pool({
  connectionString: 'postgresql://your-user:your-password@localhost:5432/physio_ai',
  max: 10,
});
```

## Troubleshooting

### "relation does not exist" errors

You need to run migrations first:
```bash
npm run db:migrate
```

### "permission denied" or "peer authentication failed"

Check your PostgreSQL configuration (`pg_hba.conf`) and ensure your user has permissions.

```bash
# Option 1: Use postgres superuser
export DATABASE_URL="postgresql://postgres:postgres@localhost:5432/physio_ai"

# Option 2: Create dedicated user
createuser -s physio_ai_dev
export DATABASE_URL="postgresql://physio_ai_dev@localhost:5432/physio_ai"
```

### Seed script hangs or is slow

Check that:
1. PostgreSQL is running: `pg_isready`
2. Database exists: `psql -l | grep physio_ai`
3. Connection string is correct: `echo $DATABASE_URL`

### "Cannot find module" errors

Make sure you've installed dependencies:
```bash
npm install
```

## Architecture Notes

The seed script:
- Uses `@faker-js/faker` for realistic fake data
- Follows the same domain structure as the backend (`organizations → users → patients → cases → encounters`)
- Respects foreign key constraints (creates data in dependency order)
- Uses `bcrypt` for password hashing (same as production)
- Generates HIPAA-compliant data (no real PHI)

## Next Steps

After seeding, you can:

1. **Start the backend**: `npm run dev:backend`
2. **Open Apollo Sandbox**: http://localhost:4000/graphql
3. **Login via GraphQL**:
   ```graphql
   mutation {
     authenticate(email: "admin@metro-pt.com", password: "Test123!") {
       token
       user {
         id
         email
         role
       }
     }
   }
   ```
4. **Query patients**:
   ```graphql
   query {
     patients {
       id
       firstName
       lastName
       medicalRecordNumber
     }
   }
   ```

## Future Enhancements

Planned additions:
- Database snapshot/restore scripts (save/restore known-good states)
- E2E test database seeding (separate from dev seeding)
- Demo database seeding (curated perfect scenarios for sales demos)
- Anonymized production data import (for realistic staging testing)

See the root-level discussion in the main CLAUDE.md about database seeding strategies.
