# Component Generation Quick Reference

## Common shadcn/ui Components

### Form Components
```bash
npx shadcn@latest add input --cwd libs/ui
npx shadcn@latest add textarea --cwd libs/ui
npx shadcn@latest add select --cwd libs/ui
npx shadcn@latest add checkbox --cwd libs/ui
npx shadcn@latest add radio-group --cwd libs/ui
npx shadcn@latest add switch --cwd libs/ui
npx shadcn@latest add slider --cwd libs/ui
npx shadcn@latest add form --cwd libs/ui
```

### Layout Components
```bash
npx shadcn@latest add card --cwd libs/ui
npx shadcn@latest add sheet --cwd libs/ui
npx shadcn@latest add separator --cwd libs/ui
npx shadcn@latest add aspect-ratio --cwd libs/ui
npx shadcn@latest add container --cwd libs/ui
```

### Navigation Components
```bash
npx shadcn@latest add navigation-menu --cwd libs/ui
npx shadcn@latest add breadcrumb --cwd libs/ui
npx shadcn@latest add pagination --cwd libs/ui
npx shadcn@latest add tabs --cwd libs/ui
npx shadcn@latest add menubar --cwd libs/ui
```

### Overlay Components
```bash
npx shadcn@latest add dialog --cwd libs/ui
npx shadcn@latest add alert-dialog --cwd libs/ui
npx shadcn@latest add popover --cwd libs/ui
npx shadcn@latest add tooltip --cwd libs/ui
npx shadcn@latest add hover-card --cwd libs/ui
npx shadcn@latest add dropdown-menu --cwd libs/ui
npx shadcn@latest add context-menu --cwd libs/ui
```

### Data Display Components
```bash
npx shadcn@latest add table --cwd libs/ui
npx shadcn@latest add data-table --cwd libs/ui
npx shadcn@latest add calendar --cwd libs/ui
npx shadcn@latest add chart --cwd libs/ui
npx shadcn@latest add progress --cwd libs/ui
npx shadcn@latest add badge --cwd libs/ui
npx shadcn@latest add avatar --cwd libs/ui
npx shadcn@latest add command --cwd libs/ui
```

### Feedback Components
```bash
npx shadcn@latest add alert --cwd libs/ui
npx shadcn@latest add toast --cwd libs/ui
npx shadcn@latest add skeleton --cwd libs/ui
npx shadcn@latest add loading --cwd libs/ui
```

## After Adding Components

### 1. Export in index.ts
```typescript
// Add to libs/ui/src/index.ts
export * from './components/ui/[component-name].js';
```

### 2. Fix Import Extensions (if needed)
```typescript
// Check for relative imports and add .js extensions
import { cn } from "../../lib/utils.js"
```

### 3. Build and Test
```bash
nx build ui
nx run clinician-web:dev
```

## Component Usage Examples

### Button
```typescript
import { Button } from '@physio-ai/ui';

<Button>Default</Button>
<Button variant="destructive">Delete</Button>
<Button variant="outline">Cancel</Button>
<Button size="sm">Small</Button>
```

### Card
```typescript
import { Card, CardContent, CardHeader, CardTitle } from '@physio-ai/ui';

<Card>
  <CardHeader>
    <CardTitle>Title</CardTitle>
  </CardHeader>
  <CardContent>
    Content goes here
  </CardContent>
</Card>
```

### Input
```typescript
import { Input } from '@physio-ai/ui';

<Input placeholder="Enter text..." />
<Input type="email" placeholder="Email" />
<Input disabled />
```

## Troubleshooting Commands

```bash
# Check if component was added
ls libs/ui/src/components/ui/

# Build the library
nx build ui

# Check for TypeScript errors
nx build ui --verbose

# Test in development
nx run clinician-web:dev

# Sync workspace
nx sync
```
