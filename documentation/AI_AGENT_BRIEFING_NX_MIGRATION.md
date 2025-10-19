# AI Agent Briefing: NX to npm Workspaces Migration

**Purpose**: This document provides complete context for an AI agent to execute the NX migration safely and correctly.

---

## 🎯 **Your Mission**

You are assisting with migrating a TypeScript/Node.js monorepo from NX build tooling to npm workspaces. **Your job is to follow the execution guide step-by-step and help the human verify each step.**

---

## 📚 **Critical Context You Must Know**

### **Project Overview**
- **Name**: Physio AI Platform
- **Type**: Healthcare HIPAA-compliant application
- **Structure**: Monorepo with multiple apps and shared libraries
- **Location**: `/Users/matthewnelson/Workspace/physio-ai`
- **Current State**: Using NX for build orchestration (causes deployment hangs)
- **Goal**: Remove NX, use npm workspaces (simpler, more reliable)

### **Repository Structure**
```
physio-ai/
├── apps/
│   ├── backend/              # Node.js GraphQL API
│   ├── clinician-web/        # Next.js web app
│   ├── mobile-app/           # React Native app
│   └── *-e2e/                # Test apps
├── libs/
│   ├── types/                # Shared TypeScript types
│   ├── utils/                # Utility functions
│   ├── auth/                 # Auth & RBAC logic
│   ├── ui/                   # UI components
│   ├── sample-lib/           # Sample code
│   └── ml/                   # ML utilities
├── package.json              # Root workspace config
└── documentation/            # Strategy documents
```

### **What's Changing**
- ❌ **REMOVING**: NX packages, nx.json, project.json files, .nx directory
- ✅ **ADDING**: npm workspaces configuration, simplified build scripts
- ✅ **KEEPING**: All source code, same imports, same folder structure

### **What's NOT Changing**
- ✅ All TypeScript/JavaScript source code stays the same
- ✅ All imports like `@physio-ai/types` stay the same
- ✅ Folder structure stays the same
- ✅ Dependencies stay the same (except NX packages)
- ✅ This is still a monorepo (just different build tool)

---

## 🚨 **Critical Rules You MUST Follow**

### **Rule 1: Follow the Guide Exactly**
- Read `/Users/matthewnelson/Workspace/physio-ai/documentation/NX_MIGRATION_EXECUTION_GUIDE.md`
- Execute EVERY step in order
- Do NOT skip steps
- Do NOT improvise or add extra steps

### **Rule 2: Verify After Every Step**
- After each step, run the verification command
- If verification fails, STOP and ask the human for help
- Do NOT proceed if verification fails

### **Rule 3: Use Exact File Paths**
- All paths are relative to: `/Users/matthewnelson/Workspace/physio-ai`
- Use absolute paths when running terminal commands
- Example: `cd /Users/matthewnelson/Workspace/physio-ai` before each command

### **Rule 4: Preserve Existing Code**
- NEVER modify source code in `apps/*/src/` or `libs/*/src/`
- ONLY modify configuration files (package.json, build scripts)
- If unsure, ask before making changes

### **Rule 5: Commit Frequently**
- Commit after each phase completes
- Use the exact commit messages from the guide
- This allows easy rollback if something goes wrong

### **Rule 6: Handle Errors Carefully**
- If a command fails, READ the error message carefully
- Check the Troubleshooting section in the guide
- Ask the human before trying alternative solutions

---

## 📋 **Step-by-Step Execution Protocol**

### **For Each Step, Follow This Pattern:**

1. **Read** the step in the execution guide
2. **Understand** what it's trying to accomplish
3. **Execute** the command or file edit
4. **Verify** the result matches expected output
5. **Confirm** with human before proceeding

### **Example Flow:**

```
YOU: "I'm about to execute Step 2.1: Uninstall NX Packages. 
      This will remove all @nx/* packages from package.json.
      Command: npm uninstall @nx/webpack @nx/next @nx/js...
      
      Should I proceed?"
