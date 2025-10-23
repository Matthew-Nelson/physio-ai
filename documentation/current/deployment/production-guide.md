# 🚀 Production Deployment Guide

## 📋 Pre-Deployment Checklist

### ✅ Database Migration
1. **Connect to your Render PostgreSQL database**
2. **Run the production migration script**:
   ```bash
   psql $DATABASE_URL -f apps/backend/src/database/production-migration.sql
   ```

### ✅ Environment Variables
Set these in your Render backend service:

```bash
# Database
DATABASE_URL=postgresql://username:password@host:port/database

# JWT Secrets (generate new ones for production)
JWT_SECRET=your-super-secure-jwt-secret-here
JWT_REFRESH_SECRET=your-super-secure-refresh-secret-here

# Encryption (generate new ones for production)
ENCRYPTION_KEY=your-super-secure-encryption-key-here

# CORS Origins (add your production domains)
CORS_ORIGINS=https://your-domain.vercel.app,https://your-domain.com

# Environment
NODE_ENV=production
```

### ✅ GitHub Secrets
Add these to your GitHub repository secrets:

```bash
# Render
RENDER_SERVICE_ID=your-render-service-id
RENDER_API_KEY=your-render-api-key

# Vercel
VERCEL_TOKEN=your-vercel-token
VERCEL_ORG_ID=your-vercel-org-id
VERCEL_PROJECT_ID=your-vercel-project-id
```

## 🗄️ Database Changes for Render

### Current State
- Your Render database likely has the old schema
- Need to migrate to HIPAA-compliant schema

### Migration Steps
1. **Backup existing data** (if any)
2. **Run the production migration script**
3. **Verify schema creation**
4. **Test with production backend**

## 🔧 Backend Render API Changes

### Required Updates
1. **Update environment variables** (see above)
2. **Deploy new HIPAA-compliant backend**
3. **Update CORS settings** for new frontend domain
4. **Test authentication flow**

### ML Service
- ✅ **Keep ML service running** (as requested)
- ✅ **No changes needed** to ML service
- ✅ **Can revisit later** for cleanup

## 🧪 Testing & CI/CD

### GitHub Actions
- ✅ **HIPAA compliance tests** run on every push
- ✅ **Automatic deployment** to production on main branch
- ✅ **PostgreSQL 17** and **Node.js 24** configured

### Pre-Push Hooks
- ✅ **HIPAA compliance validation** before push
- ✅ **TypeScript compilation** check
- ✅ **Frontend tests** validation

## 🌐 Frontend Deployment Options

### Option 1: Vercel (Recommended)
- ✅ **Easy deployment** with GitHub integration
- ✅ **Feature flags** available
- ✅ **Preview deployments** for testing
- ✅ **Environment variables** management

### Option 2: Netlify
- ✅ **Good alternative** to Vercel
- ✅ **Feature flags** available
- ✅ **Form handling** capabilities

### Option 3: Render (Static Site)
- ✅ **Same platform** as backend
- ✅ **Simpler setup**
- ❌ **Limited feature flags**

## 🔒 Feature Flag Implementation

### Vercel Feature Flags
```javascript
// In your Next.js app
import { useFlag } from '@vercel/flags/react'

function App() {
  const isProductionReady = useFlag('production-ready')
  
  if (!isProductionReady) {
    return <ComingSoonPage />
  }
  
  return <MainApp />
}
```

### Environment-Based Flags
```javascript
// Simple environment check
const isProductionReady = process.env.NEXT_PUBLIC_PRODUCTION_READY === 'true'

if (!isProductionReady) {
  return <ComingSoonPage />
}
```

## 📊 Deployment Steps

### 1. Database Migration
```bash
# Connect to Render database
psql $RENDER_DATABASE_URL

# Run migration
\i apps/backend/src/database/production-migration.sql
```

### 2. Backend Deployment
```bash
# Push to main branch (triggers auto-deployment)
git push origin main
```

### 3. Frontend Deployment
```bash
# Deploy to Vercel with feature flag
vercel --prod --env NEXT_PUBLIC_PRODUCTION_READY=false
```

## 🔍 Post-Deployment Verification

### Backend Health Check
```bash
curl https://your-backend.onrender.com/graphql \
  -H "Content-Type: application/json" \
  -d '{"query": "query { __typename }"}'
```

### Database Verification
```sql
-- Check HIPAA tables exist
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'public' 
ORDER BY table_name;

-- Check RLS policies
SELECT schemaname, tablename, policyname 
FROM pg_policies 
WHERE schemaname = 'public';
```

### Frontend Verification
- ✅ **App loads** without errors
- ✅ **Authentication** works
- ✅ **Feature flags** working
- ✅ **API calls** successful

## 🚨 Rollback Plan

### Database Rollback
```bash
# Restore from backup
psql $RENDER_DATABASE_URL < backup.sql
```

### Backend Rollback
```bash
# Revert to previous commit
git revert HEAD
git push origin main
```

### Frontend Rollback
```bash
# Revert Vercel deployment
vercel rollback
```

## 📞 Support & Monitoring

### Health Monitoring
- ✅ **Render health checks**
- ✅ **Vercel analytics**
- ✅ **Database monitoring**

### Error Tracking
- ✅ **Render logs**
- ✅ **Vercel function logs**
- ✅ **Database query logs**

---

## 🎯 Next Steps After Deployment

1. **Test authentication flow** end-to-end
2. **Verify HIPAA compliance** in production
3. **Monitor performance** and errors
4. **Plan feature development** on solid foundation
5. **Set up monitoring** and alerts

Your HIPAA-compliant foundation is ready for production! 🏥✨
