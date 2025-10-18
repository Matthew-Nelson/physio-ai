# Render Deployment Checklist

## 🎯 Pre-Deployment

### 1. Verify Configuration Files
- [x] `render.yaml` updated with NX environment variables
- [x] `apps/backend/render-build.sh` has enhanced error handling
- [x] `apps/backend/render-start.sh` verified and working

### 2. Understand Configuration Management

**Your Setup:** Using `render.yaml` (Infrastructure as Code)

**What this means:**
- ✅ Build/Start commands managed by yaml
- ✅ Environment variables can be in yaml OR UI (they merge)
- ⚠️ Manual UI changes to build commands will be overridden on deploy

### 3. Pre-Deployment Actions

```bash
# 1. Review your changes
git status
git diff apps/backend/render-build.sh
git diff render.yaml

# 2. Commit the fixes
git add apps/backend/render-build.sh render.yaml RENDER_BUILD_FIX.md
git commit -m "Fix: Resolve Render build hanging with NX Cloud configuration

- Disable NX Cloud distributed execution to prevent hanging
- Add comprehensive error handling and logging to build script
- Configure NX environment variables in render.yaml
- Keep local cache enabled (required for project graph)

This fixes the issue where builds would hang after 'Building backend...'"

# 3. Push to trigger deployment
git push origin main
```

---

## 🚀 Deployment Steps

### Step 1: Commit and Push (if not done)
```bash
git push origin main
```

### Step 2: Monitor Render Dashboard

1. **Go to:** https://dashboard.render.com
2. **Select:** physio-ai-backend service
3. **Watch:** Deploy logs in real-time

### Step 3: Verify render.yaml Sync

**Check if Render detected the yaml:**
- In service settings, you should see: "Configured via render.yaml"
- Your ML service should appear (if it's new)

### Step 4: Check Environment Variables

**Verify these are set** (either in yaml or UI):
- [x] `DATABASE_URL` (from database connection)
- [x] `NODE_ENV` = `production`
- [ ] `NX_CLOUD_NO_TIMEOUTS` = `true` ⚠️ **CRITICAL**
- [ ] `NX_DAEMON` = `false` ⚠️ **CRITICAL**
- [ ] `NX_CLOUD_DISTRIBUTED_EXECUTION` = `false` ⚠️ **CRITICAL**

**If not showing in UI:**
The yaml will inject them at build time - this is fine!

---

## 📊 Expected Build Output

### ✅ Success Indicators

Look for these in the build logs:

```
============================================
🚀 Physio AI Backend Build Script
============================================
Current directory: /opt/render/project/src
Node version: v22.16.0

📦 Installing dependencies...
added 2498 packages in 8s

🔨 Building backend with NX...
   This will build: @physio-ai/auth, @physio-ai/types, @physio-ai/utils, @physio-ai/ml, @physio-ai/backend

> nx run @physio-ai/auth:build
> tsc --build tsconfig.lib.json

> nx run @physio-ai/types:build
> tsc --build tsconfig.lib.json

> nx run @physio-ai/utils:build
> tsc --build tsconfig.lib.json

> nx run @physio-ai/ml:build
> tsc --build tsconfig.lib.json

> nx run @physio-ai/backend:build:production
webpack 5.x compiled successfully

✅ NX build completed!

🔍 Verifying build output...
✅ Build successful! Found: dist/apps/backend/main.js
-rw-r--r-- 1 render render 32.8K dist/apps/backend/main.js

📦 Generated package.json:
{
  "name": "@physio-ai/backend",
  "version": "0.0.1",
  "dependencies": { ... }
}

🗄️  Running database migrations...
✅ Connected to database

============================================
✅ Build complete!
============================================
```

### ❌ Failure Indicators

**OLD PROBLEM (should not happen now):**
```
Building backend (Nx will handle dependencies automatically)...
[HANGS - no output for 5+ minutes]
```

**IF YOU SEE THIS:**
1. Check that environment variables are set
2. Verify render.yaml was detected
3. Try manual deploy with environment tab open

---

## 🔧 Troubleshooting

### Issue 1: Build Still Hangs

**Symptoms:**
- Build stops after "Building backend..."
- No output for 5+ minutes
- Eventually times out

**Solutions:**
1. ✅ **Add env vars manually in UI** (as backup):
   - Environment → Add Variable
   - `NX_CLOUD_NO_TIMEOUTS` = `true`
   - `NX_DAEMON` = `false`
   - `NX_CLOUD_DISTRIBUTED_EXECUTION` = `false`

2. ✅ **Verify render.yaml is being used:**
   - Service Settings should show "Configured via render.yaml"
   - If not, Render may not have detected it

3. ✅ **Force a clean build:**
   - Settings → Clear Build Cache
   - Manual Deploy

### Issue 2: "render.yaml detected but not applied"

**Symptoms:**
- Render sees the yaml but uses UI settings
- Build/start commands don't match yaml

**Solutions:**
1. Check that service name matches: `physio-ai-backend`
2. Check that yaml is in repo root (not in subdirectory)
3. Try deleting the service and letting Render recreate from yaml

### Issue 3: ML Service Appears as New

**If you see a new service prompt:**
- This is expected if `physio-ai-ml-service` doesn't exist yet
- You can create it or remove from yaml if not ready

**To remove ML service from yaml temporarily:**
```yaml
# Comment out or delete lines 24-34 in render.yaml
```

### Issue 4: Environment Variable Conflicts

**Symptoms:**
- Variables set in both yaml and UI
- Uncertainty about which takes effect

**Resolution:**
- Both sources merge - no conflict if values match
- UI values can override yaml values with same key
- For consistency, use ONE source (prefer yaml)

---

## 📋 Post-Deployment Verification

### 1. Check Service Health
```bash
# Test your backend endpoint
curl https://physio-ai-backend.onrender.com/graphql

# Expected: GraphQL playground or response
```

### 2. Check Logs
- Render Dashboard → Logs
- Look for: "🚀 Server ready at http://localhost:4000/graphql"

### 3. Test Database Connection
- Logs should show: "✅ Database connected"
- No "❌ Database connection failed" errors

### 4. Verify All Dependencies Built
Logs should show all 5 builds:
- [x] @physio-ai/auth:build
- [x] @physio-ai/types:build
- [x] @physio-ai/utils:build
- [x] @physio-ai/ml:build
- [x] @physio-ai/backend:build:production

---

## 🎉 Success Criteria

**Your deployment is successful when:**

1. ✅ Build completes in < 3 minutes (was hanging before)
2. ✅ All 5 dependencies compile successfully
3. ✅ Webpack produces `dist/apps/backend/main.js`
4. ✅ Service starts without errors
5. ✅ Health check endpoint responds
6. ✅ Database connection succeeds
7. ✅ No "NX Cloud" timeout errors in logs

---

## 📞 If All Else Fails

### Option 1: Manual Environment Variables
1. Go to Render UI → Your Service → Environment
2. Add each NX variable manually:
   - `NX_CLOUD_NO_TIMEOUTS` = `true`
   - `NX_DAEMON` = `false`
   - `NX_CLOUD_DISTRIBUTED_EXECUTION` = `false`
3. Save and trigger manual deploy

### Option 2: Disable render.yaml
1. Rename: `git mv render.yaml render.yaml.backup`
2. Commit and push
3. Manage everything via Render UI
4. Add environment variables manually (see above)

### Option 3: Contact Me
If you still have issues, provide:
- Full build logs from Render
- Screenshot of Environment variables in UI
- Output of: `git log -1 --stat`

---

## 📚 Reference Links

- [Render YAML Docs](https://render.com/docs/yaml-spec)
- [Render Environment Variables](https://render.com/docs/environment-variables)
- [NX Cloud Configuration](https://nx.dev/ci/reference/nx-cloud-cli)

---

**Last Updated:** $(date)
**Status:** Ready to Deploy 🚀

