# 🚀 Deployment Guide - Render

## Overview

This guide walks you through deploying your Physio AI backend to Render, a cloud platform that provides:
- Free PostgreSQL database
- Free web service hosting
- Automatic deployments from GitHub
- SSL certificates (HTTPS)

---

## Step 1: Create Render Account

1. Go to **https://render.com**
2. Click **"Get Started"**
3. Sign up with your GitHub account (easiest option)
4. Verify your email

**Why GitHub signup?** Render can automatically deploy when you push code to GitHub.

---

## Step 2: Create PostgreSQL Database

### 2.1: Navigate to Dashboard
- Click **"New +"** button in top right
- Select **"PostgreSQL"**

### 2.2: Configure Database
Fill in these details:

| Field | Value | Notes |
|-------|-------|-------|
| **Name** | `physio-ai-db` | Can be anything, but keep consistent |
| **Database** | `physio_ai` | Name of the database inside PostgreSQL |
| **User** | `physio_ai_user` | Database username |
| **Region** | `Oregon (US West)` | Choose closest to you |
| **PostgreSQL Version** | `17` | Match your local version |
| **Plan** | **Free** | $0/month, perfect for MVP |

### 2.3: Create Database
- Click **"Create Database"**
- Wait 2-3 minutes for provisioning
- ✅ You should see "Available" status

### 2.4: Get Connection Info
Once created, you'll see connection details:
- **Internal Database URL**: Used by your Render services
- **External Database URL**: For connecting from your computer

**Save these!** You'll need the Internal URL in the next step.

### 2.5: Run Production Schema
To set up tables in your cloud database:

```bash
# Copy the External Database URL from Render
# It looks like: postgres://user:password@host/database

# Run the production schema
psql "YOUR_EXTERNAL_DATABASE_URL_HERE" -f apps/backend/src/database/schema-production.sql
```

**Example:**
```bash
psql "postgres://physio_ai_user:abcd1234@dpg-xyz.oregon-postgres.render.com/physio_ai" -f apps/backend/src/database/schema-production.sql
```

You should see:
```
CREATE EXTENSION
CREATE TABLE
CREATE TABLE
... (all your tables)
INSERT 0 1  (exercise data)
```

---

## Step 3: Deploy Backend Web Service

### 3.1: Create New Web Service
- Click **"New +"** button
- Select **"Web Service"**

### 3.2: Connect GitHub Repository
- Click **"Connect a repository"**
- If first time: Click **"Configure account"** to give Render access to your repos
- Find and select **"physio-ai"** repository
- Click **"Connect"**

### 3.3: Configure Web Service
Fill in these details:

| Field | Value | Notes |
|-------|-------|-------|
| **Name** | `physio-ai-backend` | Your API's name |
| **Region** | `Oregon (US West)` | Same as database |
| **Branch** | `main` | Auto-deploy on push |
| **Root Directory** | *(leave empty)* | We're at repo root |
| **Runtime** | `Node` | Detected automatically |
| **Build Command** | `bash apps/backend/render-build.sh` | Our build script |
| **Start Command** | `bash apps/backend/render-start.sh` | Our start script |
| **Plan** | **Free** | $0/month |

### 3.4: Add Environment Variables
Scroll down to **"Environment Variables"** and add:

| Key | Value | Notes |
|-----|-------|-------|
| `NODE_ENV` | `production` | Tells Node this is production |
| `PORT` | `4000` | Port your app listens on |
| `DATABASE_URL` | *(from database)* | See below |
| `JWT_SECRET` | *(generate random)* | See below |

**For DATABASE_URL:**
1. Click **"Add from Database"**
2. Select your `physio-ai-db` database
3. Property: `Internal Database URL`
4. Click **"Add"**

**For JWT_SECRET:**
Generate a random secret:
```bash
openssl rand -hex 32
```
Paste the output (64 characters)

### 3.5: Deploy!
- Click **"Create Web Service"**
- Watch the build logs in real-time
- First deployment takes ~5 minutes

---

## Step 4: Verify Deployment

### 4.1: Check Build Logs
You should see:
```
Installing dependencies...
Building backend...
✅ Build complete!
```

### 4.2: Check Runtime Logs
After "Deploy succeeded", check logs for:
```
Testing database connection...
✅ Database connected: [timestamp]
🚀 Server ready at http://localhost:4000/graphql
```

### 4.3: Get Your Public URL
At the top of your service page, you'll see:
```
https://physio-ai-backend.onrender.com
```

This is your public API URL! 🎉

### 4.4: Test Your API

**Note:** Apollo Server 4+ doesn't include a built-in GraphQL Playground in production for security reasons.

#### Option 1: Use Apollo Sandbox (Recommended)
1. Go to https://studio.apollographql.com/sandbox/explorer
2. Change the endpoint URL to: `https://physio-ai-backend.onrender.com/graphql`
3. You can now run queries and mutations interactively!

#### Option 2: Use curl
```bash
curl -X POST https://physio-ai-backend.onrender.com/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ exercises { id name description } }"}'
```

### 4.5: Test Login Mutation
In the playground, try:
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

**If you get an error about user not existing:**
- Your production database doesn't have test users (by design!)
- Use the Register mutation instead:

```graphql
mutation {
  register(input: {
    email: "test@example.com"
    name: "Test User"
    role: PATIENT
  }) {
    token
    user {
      id
      name
    }
  }
}
```

---

## Step 5: Update Mobile App

Now update your mobile app to use the cloud API:

### 5.1: Update Apollo Client URL
Edit `apps/mobile-app/src/lib/apollo-client.ts`:

```typescript
const httpLink = createHttpLink({
  uri: 'https://physio-ai-backend.onrender.com/graphql',
  // uri: 'http://localhost:4000/graphql', // Use this for local development
});
```

### 5.2: Update Backend Main CORS
Edit `apps/backend/src/main.ts` to allow your Expo app:

```typescript
cors<cors.CorsRequest>({
  origin: [
    'https://physio-ai-backend.onrender.com',
    'https://studio.apollographql.com',
    'http://localhost:3000',
    'http://localhost:19006',
    // Add your Expo URLs
    /^exp:\/\/.*/, // Allow all Expo URLs
  ]
}),
```

### 5.3: Test Mobile App
1. Start your mobile app: `nx start mobile-app`
2. Try logging in
3. It should connect to your cloud API! ☁️

---

## Step 6: Automatic Deployments

Every time you push to GitHub, Render automatically deploys:

```bash
# Make some changes
git add .
git commit -m "feat: add new feature"
git push origin main

# Render automatically:
# 1. Detects the push
# 2. Runs build script
# 3. Deploys new version
# 4. Shows in logs
```

---

## Common Issues & Solutions

### Issue: Build fails with "command not found"
**Solution:** Check your build script paths are correct:
```bash
# In render-build.sh, use relative paths
npx nx build backend  # Not: cd apps/backend && npm run build
```

### Issue: Database connection fails
**Problem:** Wrong DATABASE_URL

**Check:**
1. Go to your database in Render dashboard
2. Copy "Internal Database URL" (not External)
3. Update environment variable in web service
4. Redeploy

### Issue: GraphQL playground doesn't load
**Problem:** CORS not configured

**Solution:** Check your CORS origins include Render URL

### Issue: Cold starts (15-20 second delay)
**Explanation:** Free tier services "sleep" after 15 min of inactivity

**Solutions:**
- Upgrade to paid plan ($7/month for 24/7)
- Use a ping service (like cron-job.org) to keep it awake
- Accept it for MVP (totally normal)

### Issue: "Web service failed to bind to $PORT"
**Problem:** Your app isn't listening on Render's PORT

**Solution:** Update `apps/backend/src/main.ts`:
```typescript
const PORT = process.env.PORT || 4000;
httpServer.listen({ port: PORT }, resolve)
```

---

## Monitoring & Maintenance

### View Logs
- Go to your web service dashboard
- Click **"Logs"** tab
- See real-time output
- Filter by error, warning, info

### View Metrics
- Click **"Metrics"** tab
- See CPU usage, memory, response times
- Free tier: basic metrics

### Manual Redeploy
- Click **"Manual Deploy"** button
- Select branch
- Deploy specific commit

### Rollback
- Click **"Deploys"** tab
- Find previous successful deploy
- Click **"Redeploy"**

---

## Environment Management

### Development
```
DATABASE_URL=postgresql://matthewnelson@localhost:5432/physio_ai_dev
JWT_SECRET=dev-secret-not-secure
NODE_ENV=development
```

### Production (Render)
```
DATABASE_URL=[from Render database]
JWT_SECRET=[generated random string]
NODE_ENV=production
PORT=4000
```

---

## Cost Breakdown

### Free Tier Limits
- **Database:** 1GB storage, shared CPU
- **Web Service:** 512MB RAM, shared CPU, sleeps after 15min
- **Bandwidth:** 100GB/month
- **Build minutes:** 500/month

**For MVP:** Completely free! ✅

### When to Upgrade
- More than 100 users
- Need 24/7 uptime (no sleeping)
- Need more storage
- Want faster response times

**Paid plans:** Starting at $7/month for database, $7/month for web service

---

## Security Checklist

- ✅ Use strong JWT_SECRET (random 64 characters)
- ✅ Use production schema (no test users)
- ✅ Enable HTTPS (Render does this automatically)
- ✅ Don't commit .env files
- ✅ Use environment variables for secrets
- ✅ Limit CORS origins (don't use '*')

---

## Next Steps

1. **Custom Domain** (optional)
   - Buy domain (e.g., api.physio-ai.com)
   - Add in Render settings
   - Update DNS records

2. **Monitoring** (optional)
   - Add Sentry for error tracking
   - Add LogRocket for session replay

3. **CI/CD** (optional)
   - Add GitHub Actions for tests
   - Only deploy if tests pass

---

## Quick Reference

### Your URLs
- **Backend API:** https://physio-ai-backend.onrender.com/graphql
- **Database:** (in Render dashboard)
- **GitHub:** https://github.com/Matthew-Nelson/physio-ai

### Important Files
- `render.yaml` - Render configuration
- `apps/backend/render-build.sh` - Build script
- `apps/backend/render-start.sh` - Start script
- `apps/backend/src/database/schema-production.sql` - Production schema

### Useful Commands
```bash
# Test production database locally
psql "[external_database_url]" -f apps/backend/src/database/schema-production.sql

# Generate JWT secret
openssl rand -hex 32

# View database contents
psql "[external_database_url]" -c "SELECT * FROM users;"

# Deploy new version
git push origin main
```

---

**Status:** Ready to deploy! 🚀
**Estimated Time:** 15-20 minutes
**Cost:** $0 (Free tier)
