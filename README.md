# Physio AI Platform

A healthcare platform for physical therapy and rehabilitation, built to HIPAA
technical-safeguard requirements, featuring AI-powered clinical documentation and
real-time biomechanical analysis. TypeScript monorepo using npm workspaces.

> **Not for clinical use.** This is a personal engineering project. It has not been
> deployed, assessed for HIPAA compliance by a third party, or cleared for use with
> real protected health information. All data in this repository — seeds, fixtures,
> and tests — is synthetic. Do not use it to document real patient care.

## Key Features

- **AI-Powered SOAP Notes** - Google Gemini integration for automated clinical documentation with full patient context awareness
- **Range of Motion Analysis** - Real-time pose detection using MediaPipe at 30 FPS with client-side AES-256-GCM encryption
- **USCDI v3 Compliant** - 46 FHIR-aligned database tables achieving 100% USCDI v3 healthcare interoperability compliance
- **Multi-Tenant Architecture** - Organization-based isolation with role-based access control and comprehensive PHI audit logging
- **Domain-Driven Design** - 17 modular clinical domains following FHIR resource patterns

## Tech Stack

**Backend:** Node.js, Express, Apollo GraphQL, PostgreSQL, Zod
**Frontend:** Next.js 15, React 19, TailwindCSS, Apollo Client
**AI/ML:** Google Gemini (clinical documentation), MediaPipe Pose (biomechanics)
**Infrastructure:** Render (backend), Vercel (frontend)

## 📖 Documentation

**[PROJECT STATUS & ROADMAP](PROJECT_STATUS_AND_ROADMAP.md)** - Complete project overview, architecture deep dive, and current feature status.

## 📦 Monorepo Structure

```
physio-ai/
├── apps/
│   ├── backend/          # Node.js GraphQL API (Express + Apollo)
│   ├── clinician-web/    # Next.js 15 web application
│   └── ml-service/       # Python ML service (archived)
├── libs/
│   ├── types/            # Shared TypeScript types
│   ├── utils/            # Utility functions + Zod validation
│   ├── auth/             # Authentication & RBAC
│   ├── ui/               # 28 shared React components (shadcn/ui)
│   ├── sample-lib/       # Sample library
│   └── ml/               # Machine learning utilities
└── documentation/        # Project documentation
```

## 🚀 Getting Started

### Prerequisites

- Node.js 24+ (with npm)
- PostgreSQL 17 (for backend)

### Installation

```bash
# Install all dependencies (root + all workspaces)
npm install
```

## 🛠️ Development

### Run Development Servers

```bash
# Backend API (GraphQL)
npm run dev:backend

# Frontend Web App (Next.js)
npm run dev:web
```

### Building

```bash
# Build all libraries
npm run build:libs

# Build backend
npm run build:backend

# Build frontend
npm run build:web

# Build everything
npm run build:libs && npm run build:backend && npm run build:web
```

### Testing

```bash
# Run all tests (1,020+ tests)
npm run test:all

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch

# Run tests for specific workspace
npm test -w @physio-ai/backend
```

### Linting

```bash
# Lint all workspaces
npm run lint
```

## 📚 Workspaces

Each app and library is a separate npm workspace:

### Applications

- **@physio-ai/backend** - GraphQL API with 17 clinical domains
- **@physio-ai/clinician-web** - Next.js 15 web application with ROM capture

### Libraries

- **@physio-ai/types** - Shared TypeScript types
- **@physio-ai/utils** - Utility functions + Zod validation schemas
- **@physio-ai/auth** - Authentication & RBAC
- **@physio-ai/ui** - 28 shared React components (shadcn/ui based)
- **@physio-ai/ml** - ML/AI utilities
- **@physio-ai/sample-lib** - Sample shared library

## 🚢 Deployment

### Backend (Render)

The backend deploys to Render using `apps/backend/render-build.sh`.

```bash
# Build command (on Render)
bash apps/backend/render-build.sh

# Start command
bash apps/backend/render-start.sh
```

### Frontend (Vercel)

The frontend deploys to Vercel automatically from the `main` branch.

```bash
# Build command (on Vercel)
npm run build:web

# Output directory
apps/clinician-web/.next
```

## 🔐 Environment Variables

### Backend

Create `apps/backend/.env`:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/physio_ai
NODE_ENV=development
JWT_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-secret-key
GEMINI_API_KEY=your-gemini-api-key  # For AI-powered SOAP notes
```

### Frontend

Create `apps/clinician-web/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/graphql
```

## 📖 Documentation

### **Essential Reading**
- **[Project Status & Roadmap](PROJECT_STATUS_AND_ROADMAP.md)** ⭐ - Complete project overview
- [HIPAA Compliance](./documentation/current/compliance/) - Security & compliance
- [Deployment Guides](./documentation/current/deployment/) - CI/CD and production

### **Feature Documentation**
- [ROM Analysis](./documentation/current/features/rom-analysis/) - Range of motion implementation
- [Feature Roadmap](./documentation/roadmap/features-core/00-feature-priority-ranking.md) - Prioritized features

### **Archive**
- [Mobile App Phase](./documentation/archive/mobile-app-phase/) - Legacy docs (archived)
- [Completed Migrations](./documentation/archive/) - Historical documentation
- [Documentation Cleanup Plan](./documentation/archive/DOCUMENTATION_CLEANUP_PLAN.md) - How we organized the docs

## 🤝 Contributing

1. Create a feature branch
2. Make your changes
3. Run tests: `npm run test`
4. Run builds: `npm run build:libs && npm run build:backend && npm run build:web`
5. Commit and push
6. Create a pull request

## 📝 Git Hooks

Pre-push hooks are set up to run builds before pushing:

```bash
# Setup git hooks
npm run setup:hooks
```

## 🏗️ Architecture

This monorepo uses **npm workspaces** for dependency management and code sharing:

- Shared code lives in `libs/`
- Applications import from libs using `@physio-ai/*` package names
- TypeScript path mappings enable seamless imports
- Each workspace has its own `package.json` and scripts

## 🔧 Troubleshooting

### Module not found errors

If you see "Cannot find module '@physio-ai/types'":

```bash
# Rebuild all libraries
npm run build:libs
```

### Workspace not recognized

```bash
# Clean install
rm -rf node_modules package-lock.json
npm install
```

## 📄 License

MIT — see [LICENSE](./LICENSE).

The MIT license permits reuse, but note the disclaimer at the top of this file:
the software is provided as-is, with no warranty, and it is not fit for clinical
use as written.
