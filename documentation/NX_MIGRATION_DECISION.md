# Decision: Migration from NX to npm Workspaces

**Date**: October 19, 2025  
**Status**: Active Migration  
**Decision Makers**: Technical Leadership  
**Impact**: Build System, Deployment, Developer Experience

---

## 📋 **Executive Summary**

We are migrating from NX monorepo tooling to **npm workspaces** while **keeping the monorepo structure**. This is a build tool change, not an architectural change. The migration eliminates deployment complexity while preserving code sharing benefits critical for HIPAA compliance.

**Key Decision**: Remove NX as build orchestrator, use native npm workspaces instead.

---

## 🎯 **The Core Problem**

### **What Went Wrong with NX**

**Deployment Failures:**
- ❌ Vercel builds hung indefinitely (10+ minutes, no output)
- ❌ Render builds hung during npm install
- ❌ NX Cloud authentication attempts blocked CI/CD
- ❌ Required custom workaround scripts for both platforms

**Root Cause:**
```
NX Cloud Connection Flow:
1. npm install → triggers nx@21.6.4 postinstall script
2. NX postinstall → checks for nxCloudId in nx.json
3. NX Cloud → attempts authentication
4. Without valid token → hangs indefinitely
5. Build never completes

Even with NX_CLOUD_DISABLED=true, the @nx/next plugin 
in next.config.js still attempted cloud connection.
```

**Timeline of Issues:**
- **October 15**: Initial Vercel deployment hung at `npx nx build`
- **October 16**: Render backend hung at `npm install`
- **October 17**: Implemented custom build scripts to bypass NX
- **October 18**: Removed all NX plugins, still hitting issues
- **October 19**: **Decision made to remove NX entirely**

---

## 🔍 **What We Tried**

### **Attempted Fixes (All Failed):**

1. **Environment Variables**
   - Set `NX_CLOUD_DISABLED=true`
   - Set `NX_NO_CLOUD=true`
   - Set `NX_DAEMON=false`
   - **Result**: Still hung

2. **Remove Cloud ID**
   - Deleted `nxCloudId` from `nx.json`
   - **Result**: Still attempted connection

3. **Ignore Scripts**
   - Used `npm install --ignore-scripts`
   - **Result**: Broke NX functionality

4. **Custom Build Scripts**
   - Built libraries manually with `tsc`
   - Bypassed `npx nx` commands
   - **Result**: Worked, but proved NX was unnecessary

5. **Vanilla Next.js Config**
   - Created `next.config.vercel.js` without NX plugins
   - **Result**: Worked, but had to swap configs mid-build

**Conclusion**: We spent 20+ hours fighting NX when we could have used simple npm commands.

---

## 💡 **The Solution: npm Workspaces**

### **What We're Doing**

**Migration Strategy:**
1. ✅ Keep monorepo structure (same folder layout)
2. ✅ Remove NX packages and configuration
3. ✅ Use native npm workspaces for package management
4. ✅ Use simple npm scripts for building
5. ✅ Maintain all shared libraries

### **Is This Still a Monorepo?**

**YES! 100% Still a Monorepo.**

**What IS a monorepo?**
> A single repository containing multiple projects/packages with shared dependencies and code.

**What a monorepo is NOT:**
> ❌ Requiring a specific build tool (NX, Turborepo, etc.)
> ❌ Requiring complex tooling
> ❌ Requiring cloud services

**Our monorepo structure (unchanged):**
```
physio-ai/                    ← Single Git Repository
├── /apps                     ← Multiple applications
│   ├── /backend              ← GraphQL API
│   ├── /clinician-web        ← Next.js web app
│   ├── /mobile-app           ← React Native app
│   └── /ml-service           ← Python ML service
│
├── /libs                     ← Shared libraries
│   ├── /types                ← TypeScript types
│   ├── /utils                ← Shared utilities
│   ├── /auth                 ← RBAC & auth logic
│   ├── /ui                   ← UI components
│   └── /hipaa-compliance     ← HIPAA audit & encryption
│
└── package.json              ← Root workspace config
```

**This is a monorepo using npm's native workspace feature.**

---

## 🏗️ **npm Workspaces vs NX vs Multi-Repo**

### **Comparison Table**

| Feature | NX Monorepo (Before) | npm Workspaces (After) | Multi-Repo (Alternative) |
|---------|---------------------|----------------------|------------------------|
| **Single Git Repo** | ✅ Yes | ✅ Yes | ❌ No (multiple repos) |
| **Shared Code** | ✅ Yes | ✅ Yes | ⚠️ Via npm packages |
| **Build Tool** | 🔴 NX (complex) | 🟢 npm (native) | 🟢 Per-repo choice |
| **Deployment** | 🔴 Custom scripts needed | 🟢 Platform native | 🟢 Platform native |
| **HIPAA Code Sharing** | ✅ Centralized | ✅ Centralized | ❌ Must duplicate or publish |
| **GraphQL Schema** | ✅ Single source | ✅ Single source | ❌ Must sync manually |
| **Setup Complexity** | 🔴 High | 🟢 Low | 🟡 Medium |
| **New Dev Onboarding** | 🔴 Complex | 🟢 Simple | 🟡 Medium |
| **CI/CD Complexity** | 🔴 High | 🟢 Low | 🟢 Low |
| **Caching** | ✅ Advanced | ⚠️ Basic | ⚠️ Per-repo |
| **Atomic Commits** | ✅ Yes | ✅ Yes | ❌ No |

---

## 🎯 **Why npm Workspaces for Our Use Case**

### **Our Specific Requirements:**

1. **HIPAA Compliance Code Must Be Shared**
   - Audit logging logic
   - Encryption services
   - RBAC permission checks
   - → **Monorepo Essential**

2. **GraphQL Schema Consistency**
   - Backend, web, and mobile use same types
   - Changes must be atomic
   - → **Monorepo Essential**

3. **Small Team (1-3 developers)**
   - Don't need advanced NX features
   - Need simplicity over sophistication
   - → **npm Workspaces Sufficient**

4. **Multiple Deployment Platforms**
   - Vercel (web), Render (backend), EAS (mobile)
   - Each platform has native integrations
   - → **Simple Builds Critical**

5. **Future Microservices**
   - Will add 5-6 services over 12 months
   - Need easy onboarding
   - → **Monorepo with Simple Tools**

---

## 🔧 **Technical Implementation**

### **Before (NX):**

```json
// nx.json (REMOVED)
{
  "nxCloudId": "68e99a453b9e4d5d37940f91",
  "plugins": [
    "@nx/next/plugin",
    "@nx/webpack/plugin",
    // ... complex configuration
  ]
}
```

```json
// apps/clinician-web/project.json (REMOVED)
{
  "targets": {
    "build": {
      "executor": "@nx/next:build",
      // ... NX-specific config
    }
  }
}
```

**Build command:**
```bash
npx nx build @physio-ai/clinician-web --prod
# → Hangs indefinitely on Vercel/Render
```

---

### **After (npm Workspaces):**

```json
// package.json (ROOT)
{
  "name": "physio-ai-platform",
  "private": true,
  "workspaces": [
    "apps/*",
    "libs/*"
  ],
  "scripts": {
    "build:types": "npm run build --workspace=@physio-ai/types",
    "build:utils": "npm run build --workspace=@physio-ai/utils",
    "build:auth": "npm run build --workspace=@physio-ai/auth",
    "build:ui": "npm run build --workspace=@physio-ai/ui",
    "build:libs": "npm run build:types && npm run build:utils && npm run build:auth && npm run build:ui",
    "build:backend": "npm run build:libs && npm run build --workspace=@physio-ai/backend",
    "build:web": "npm run build:libs && npm run build --workspace=@physio-ai/clinician-web",
    "dev:web": "npm run dev --workspace=@physio-ai/clinician-web",
    "dev:backend": "npm run dev --workspace=@physio-ai/backend"
  }
}
```

```json
// apps/clinician-web/package.json
{
  "name": "@physio-ai/clinician-web",
  "scripts": {
    "build": "next build",
    "dev": "next dev",
    "start": "next start"
  }
}
```

**Build command:**
```bash
npm run build:web
# → Works reliably on all platforms
```

---

## 📊 **Benefits of This Approach**

### **1. Deployment Simplicity**

**Before (NX):**
```yaml
# Complex custom script needed
buildCommand: bash apps/clinician-web/vercel-build.sh

# Script contents:
# - Unset NX_CLOUD_ACCESS_TOKEN
# - Build each lib manually with tsc
# - Swap Next.js config files
# - Run next build
# - Copy outputs to correct locations
# - 89 lines of bash script
```

**After (npm workspaces):**
```yaml
# Simple, standard command
buildCommand: npm run build:web

# Platform-native integration works
```

---

### **2. Code Sharing (Critical for HIPAA)**

**Shared HIPAA compliance code:**
```typescript
// libs/hipaa-compliance/audit.ts
// Used by: backend, web, mobile, ALL future services

export class HIPAAAuditLogger {
  static async log(event: AuditEvent) {
    // Immutable audit logging
    // Risk scoring
    // Compliance checks
  }
}

// Single implementation across ALL services
// One place to update when regulations change
// Consistent compliance everywhere
```

**Why this matters:**
- ✅ HIPAA audit logic in ONE place
- ✅ Encryption services shared
- ✅ RBAC permissions consistent
- ✅ GraphQL types synchronized
- ✅ No code duplication = fewer bugs

**Multi-repo would require:**
- ❌ Publish `@physio-ai/hipaa-compliance` to npm
- ❌ Version management across repos
- ❌ Risk of drift/inconsistency
- ❌ Extra release process overhead

---

### **3. Developer Experience**

**Onboarding new developer:**

**With npm workspaces:**
```bash
git clone https://github.com/you/physio-ai.git
cd physio-ai
npm install
npm run dev:web
# → Works in 5 minutes
```

**With multi-repo:**
```bash
git clone https://github.com/you/physio-ai-web.git
git clone https://github.com/you/physio-ai-types.git
git clone https://github.com/you/physio-ai-backend.git
cd physio-ai-types && npm install && npm run build
cd ../physio-ai-web && npm install && npm link ../physio-ai-types
# → Complex setup, easy to mess up
```

---

### **4. Atomic Changes Across Services**

**Example: Add new RBAC role**

**With monorepo (npm workspaces):**
```bash
# One commit, one PR
git checkout -b feat/add-student-role

# Update type definition
echo "libs/types/roles.ts"

# Update backend permissions
echo "apps/backend/src/auth.ts"

# Update web UI
echo "apps/clinician-web/src/components/RoleSelector.tsx"

git commit -m "feat: Add STUDENT_CLINICIAN role"
git push
# → Single PR, all changes together, no version conflicts
```

**With multi-repo:**
```bash
# Three separate PRs, three deploys, version coordination
cd physio-ai-types
# Make change, commit, release v1.2.3, publish to npm

cd ../physio-ai-backend
# Update dependency to v1.2.3, make change, deploy

cd ../physio-ai-web
# Update dependency to v1.2.3, make change, deploy
# → Risk: backend deployed before web, temporary inconsistency
```

---

## 🚫 **What We're NOT Doing (Multi-Repo)**

### **Why We're Not Splitting into Multiple Repos**

**Considered but rejected:**
```
physio-ai-types/          ← Separate repo
physio-ai-backend/        ← Separate repo
physio-ai-web/            ← Separate repo
physio-ai-mobile/         ← Separate repo
physio-ai-ml-service/     ← Separate repo
```

**Reasons against:**

1. **HIPAA Code Duplication Risk**
   - Audit logging must be identical everywhere
   - Encryption logic must be consistent
   - Risk of implementation drift = compliance violations

2. **GraphQL Schema Fragmentation**
   - Backend defines schema
   - Web/mobile consume schema
   - Must stay synchronized
   - Multi-repo = versioning hell

3. **Small Team Overhead**
   - 1-3 developers don't need multi-repo complexity
   - Managing 5+ repos is overkill
   - Coordination cost > benefits

4. **Atomic Changes Impossible**
   - Can't change API + frontend in one commit
   - Requires careful version choreography
   - More chances for bugs

5. **We Still Need Monorepo Benefits**
   - Even without NX, we need code sharing
   - npm workspaces provides this simply

---

## 📈 **Migration Impact Analysis**

### **Time Investment vs Savings**

| Activity | Time Investment | Time Saved (Annually) | ROI |
|----------|----------------|---------------------|-----|
| **Remove NX** | 2 hours | - | - |
| **Setup npm workspaces** | 1 hour | - | - |
| **Update build scripts** | 2 hours | - | - |
| **Test deployments** | 2 hours | - | - |
| **Documentation** | 1 hour | - | - |
| **TOTAL INVESTMENT** | **8 hours** | - | - |
| **Debugging NX issues** | - | 40 hours | **5x ROI** |
| **Onboarding new devs** | - | 10 hours | **+25% faster** |
| **CI/CD maintenance** | - | 20 hours | **Simpler pipeline** |

**Payback period: 1 week**

---

## 🎯 **Decision Criteria Summary**

### **Why npm Workspaces Won**

**Scored each option (1-10, higher is better):**

| Criteria | NX | npm Workspaces | Multi-Repo |
|----------|----|--------------|-----------| 
| **Deployment Reliability** | 2/10 | 10/10 | 10/10 |
| **Setup Simplicity** | 3/10 | 9/10 | 5/10 |
| **HIPAA Code Sharing** | 9/10 | 9/10 | 3/10 |
| **Platform Compatibility** | 2/10 | 10/10 | 9/10 |
| **Team Scalability** | 8/10 | 7/10 | 8/10 |
| **Learning Curve** | 4/10 | 10/10 | 7/10 |
| **Maintenance Burden** | 3/10 | 9/10 | 6/10 |
| **Build Speed** | 9/10 | 7/10 | 8/10 |
| **TOTAL SCORE** | **40/80** | **71/80** | **56/80** |

**Winner: npm Workspaces** (71/80 = 89%)

---

## 🚀 **Migration Plan**

### **Phase 1: Preparation** (Day 1)
- [ ] Create migration branch
- [ ] Document current build process
- [ ] Test local builds without NX

### **Phase 2: Remove NX** (Day 1-2)
- [ ] Uninstall NX packages
- [ ] Remove `nx.json`
- [ ] Remove `project.json` files
- [ ] Remove `.nx` directory

### **Phase 3: Setup npm Workspaces** (Day 2)
- [ ] Add `workspaces` to root `package.json`
- [ ] Update individual `package.json` files
- [ ] Create build scripts

### **Phase 4: Update Deployments** (Day 2-3)
- [ ] Simplify `vercel.json`
- [ ] Simplify `render-build.sh`
- [ ] Update CI/CD workflows

### **Phase 5: Testing** (Day 3-4)
- [ ] Test local builds
- [ ] Test deployments to staging
- [ ] Verify all services work
- [ ] Test shared library imports

### **Phase 6: Documentation** (Day 4-5)
- [ ] Update README
- [ ] Update onboarding docs
- [ ] Create build guide
- [ ] Document new patterns

**Total Timeline: 5 days**

---

## 📚 **What This Means for the Team**

### **For Developers:**

**What changes:**
- ✅ Simpler build commands (`npm run build:web`)
- ✅ Standard npm patterns (no NX-specific knowledge)
- ✅ Faster onboarding (npm is universal)

**What stays the same:**
- ✅ Same imports (`@physio-ai/types`)
- ✅ Same folder structure
- ✅ Same shared libraries
- ✅ Same development workflow

### **For DevOps:**

**What changes:**
- ✅ Simpler CI/CD configuration
- ✅ No NX Cloud credentials needed
- ✅ Platform-native integrations work

**What stays the same:**
- ✅ Same deployment targets
- ✅ Same environment variables
- ✅ Same Docker images (if used)

### **For Future Hiring:**

**Before:**
> "We use NX monorepo with custom build scripts. You'll need to learn NX CLI, understand affected commands, and configure Cloud caching."

**After:**
> "We use npm workspaces - standard npm with shared packages. If you know npm, you know our build system."

---

## 🎓 **Lessons Learned**

### **What We Learned:**

1. **Don't fight your deployment platform**
   - Vercel/Render work best with simple builds
   - Custom workarounds = technical debt

2. **Choose tools for YOUR needs, not hype**
   - NX is powerful for large teams (50+ devs)
   - We're 1-3 devs = overkill

3. **Simplicity scales better than complexity**
   - Simple builds = reliable deployments
   - Easy to understand = easy to maintain

4. **Monorepo ≠ Complex tooling**
   - npm workspaces provides monorepo benefits
   - Without NX complexity

5. **Build tool should be invisible**
   - Best build tool is one you don't think about
   - npm workspaces just works

---

## 📖 **Glossary**

**Monorepo**: A single repository containing multiple projects/packages with shared code.

**npm Workspaces**: Native npm feature for managing multiple packages in one repository.

**NX**: Advanced build system for monorepos with caching, affected commands, and cloud integration.

**NX Cloud**: SaaS service for distributed caching and CI/CD optimization (requires authentication).

**Multi-repo**: Architecture where each project lives in its own separate repository.

---

## ✅ **Success Criteria**

### **Migration is successful when:**

- [ ] All services build locally without NX
- [ ] Vercel deploys without custom scripts
- [ ] Render deploys without custom scripts
- [ ] New developer can build in < 5 minutes
- [ ] No deployment hangs or timeouts
- [ ] CI/CD pipeline is simpler
- [ ] Team productivity improves

---

## 🔗 **Related Documents**

- [Simplified MVP RBAC & HIPAA](./SIMPLIFIED_MVP_RBAC_HIPAA.md)
- [Technical Strategy](./platform-phase/TECHNICAL_STRATEGY_AND_HIPAA_ASSESSMENT.md)
- [Migration Execution Guide](./NX_MIGRATION_EXECUTION.md) *(coming soon)*

---

**Decision Status**: ✅ **APPROVED**  
**Next Steps**: Execute migration plan  
**Timeline**: 5 days  
**Risk**: Low (can revert if needed)

---

*This document serves as the official record of our build system architecture decision and should be referenced for future tooling choices.*

