# Physio AI Platform

A HIPAA-compliant healthcare platform for physical therapy and rehabilitation, built as a TypeScript monorepo using npm workspaces.

## 📦 Monorepo Structure

This is a **monorepo** using **npm workspaces** containing:

```
physio-ai/
├── apps/
│   ├── backend/          # Node.js GraphQL API (Express + Apollo)
│   ├── clinician-web/    # Next.js web application
│   └── mobile-app/       # React Native mobile app (Expo)
├── libs/
│   ├── types/            # Shared TypeScript types
│   ├── utils/            # Utility functions
│   ├── auth/             # Authentication logic
│   ├── ui/               # Shared UI components (React)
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

# Mobile App (Expo)
npm run dev:mobile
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
# Run all tests
npm run test

# Run tests for specific workspace
npm run test --workspace=@physio-ai/backend
```

### Linting

```bash
# Lint all workspaces
npm run lint
```

## 📚 Workspaces

Each app and library is a separate npm workspace:

### Applications

- **@physio-ai/backend** - GraphQL API server
- **@physio-ai/clinician-web** - Next.js web application
- **@physio-ai/mobile-app** - React Native mobile app

### Libraries

- **@physio-ai/types** - Shared TypeScript types
- **@physio-ai/utils** - Utility functions
- **@physio-ai/auth** - Authentication & authorization
- **@physio-ai/ui** - Shared React components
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

### Mobile (EAS)

Mobile app builds use Expo Application Services (EAS).

```bash
cd apps/mobile-app
eas build --platform ios
eas build --platform android
```

## 🔐 Environment Variables

### Backend

Create `apps/backend/.env`:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/physio_ai
NODE_ENV=development
JWT_SECRET=your-secret-key
```

### Frontend

Create `apps/clinician-web/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000/graphql
```

## 📖 Documentation

- [NX Migration Complete](./documentation/NX_MIGRATION_COMPLETE.md) - Details about npm workspaces migration
- [HIPAA Compliance](./documentation/SIMPLIFIED_MVP_RBAC_HIPAA.md) - Security & compliance guidelines
- [Technical Strategy](./documentation/platform-phase/TECHNICAL_STRATEGY_AND_HIPAA_ASSESSMENT.md)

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

MIT

---

Built with ❤️ for healthcare professionals
