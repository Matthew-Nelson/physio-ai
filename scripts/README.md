# 🔧 Development Scripts

This directory contains development scripts for the Physio AI Nx monorepo.

## 📋 Available Scripts

### Git Hooks
- **`pre-push-hook.sh`** - Pre-push hook for HIPAA compliance validation
- **`setup-git-hooks.sh`** - Setup script to install git hooks

### Usage

#### First Time Setup
```bash
# Install git hooks (run once after cloning)
npm run setup:hooks
# or
bash scripts/setup-git-hooks.sh
```

#### Manual Testing
```bash
# Run HIPAA compliance tests
npm run test:hipaa

# Run affected tests
npm run test:affected

# Build affected projects
npm run build:affected
```

## 🔒 HIPAA Compliance Checks

The pre-push hook automatically runs:
1. **HIPAA compliance tests** - Ensures all security features work
2. **Affected tests** - Only tests projects that changed
3. **TypeScript compilation** - Catches type errors before push
4. **Blocks push** if any checks fail

## 🚀 For New Team Members

1. **Clone the repository**
2. **Run setup**: `npm run setup:hooks`
3. **Start developing** - hooks will automatically protect your pushes

## 📝 Notes

- Git hooks are **not tracked** in version control (by design)
- The `setup-git-hooks.sh` script **installs** the hooks locally
- Each team member needs to run the setup script **once**
- Hooks use **Nx affected** commands for optimal performance
