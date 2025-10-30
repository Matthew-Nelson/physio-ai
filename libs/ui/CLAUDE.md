# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working in the **UI component library** (`libs/ui/`).

## Working Directory Context

**Current Library:** @physio-ai/ui
**Purpose:** React UI component library built on shadcn/ui and Radix UI
**Status:** ✅ Active - Primary UI Library for Frontend

**Important:** This library provides reusable React components styled with Tailwind CSS. All components are based on shadcn/ui patterns.

## Quick Commands

```bash
# Build (from this directory)
npm run build

# Build (from monorepo root)
npm run build:ui

# Test (from this directory)
npm test

# Lint (from this directory)
npm run lint
```

## Library Structure

```
libs/ui/
├── src/
│   ├── index.ts                    # Main export barrel (exports all components)
│   ├── components/
│   │   └── ui/                     # All UI components (25+ files)
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── input.tsx
│   │       ├── dialog.tsx
│   │       ├── form.tsx
│   │       ├── ai-button.tsx       # Custom AI components
│   │       └── ... (21 more)
│   ├── lib/
│   │   ├── ui.ts                   # Placeholder utility
│   │   └── utils.ts                # Tailwind class merge utility
│   └── styles.css                  # Theme CSS variables
├── dist/                            # Compiled output (gitignored)
├── package.json
├── tsconfig.json                    # Root config
├── tsconfig.lib.json                # Build config
└── tsconfig.spec.json               # Test config
```

## Component Inventory

### Form Components (9)
- **Button** - Multi-variant button (default, destructive, outline, secondary, ghost, link)
- **Input** - Text input field
- **Textarea** - Multi-line text area
- **Label** - Form label with proper accessibility
- **Checkbox** - Checkbox component
- **Switch** - Toggle switch
- **RadioGroup** - Radio button group
- **Select** - Dropdown select menu
- **Form** - React Hook Form integration

### Layout Components (4)
- **Card** - Container with header, content, footer subcomponents
- **Separator** - Horizontal/vertical divider
- **Alert** - Alert/notification message
- **Tabs** - Tab navigation interface

### Dialog Components (1)
- **Dialog** - Modal dialog with overlay

### Data Display Components (4)
- **Table** - Data table with semantic HTML
- **Badge** - Status badge
- **Avatar** - User avatar with fallback
- **Skeleton** - Loading skeleton placeholder

### Utility Components (2)
- **Tooltip** - Hover tooltip
- **ScrollArea** - Custom scrollable area

### Custom AI Components (3)
- **AIButton** - AI-themed button with special effects
- **AIActionButton** - Action button with AI styling
- **AIIndicator** - AI status indicator

## Technology Stack

### Core Dependencies

```json
{
  "@radix-ui/react-*": "1.1-1.3",           // Accessible UI primitives
  "react": "^19.2.0",                        // React library
  "react-dom": "^19.2.0",                    // React DOM
  "react-hook-form": "^7.65.0",              // Form state management
  "zod": "^4.1.12",                          // Schema validation
  "@hookform/resolvers": "^5.2.2",           // RHF + Zod integration
  "class-variance-authority": "^0.7.1",      // Component variants
  "clsx": "^2.1.1",                          // Conditional classes
  "tailwind-merge": "^3.3.1",                // Merge Tailwind classes
  "lucide-react": "^0.545.0"                 // Icon library
}
```

### Radix UI Components Used

- `@radix-ui/react-alert-dialog` - Alert dialogs
- `@radix-ui/react-avatar` - Avatar component
- `@radix-ui/react-checkbox` - Accessible checkboxes
- `@radix-ui/react-dialog` - Modal dialogs
- `@radix-ui/react-dropdown-menu` - Dropdown menus
- `@radix-ui/react-label` - Form labels
- `@radix-ui/react-popover` - Popovers
- `@radix-ui/react-radio-group` - Radio groups
- `@radix-ui/react-scroll-area` - Custom scrollbars
- `@radix-ui/react-select` - Select dropdowns
- `@radix-ui/react-separator` - Dividers
- `@radix-ui/react-slot` - Component composition
- `@radix-ui/react-switch` - Toggle switches
- `@radix-ui/react-tabs` - Tab navigation
- `@radix-ui/react-toast` - Toast notifications
- `@radix-ui/react-tooltip` - Tooltips

## Component Usage Examples

### Button

```typescript
import { Button } from '@physio-ai/ui';

// Variants: default, destructive, outline, secondary, ghost, link
<Button variant="default">Click me</Button>
<Button variant="destructive">Delete</Button>
<Button variant="outline">Cancel</Button>

// Sizes: default, sm, lg, icon
<Button size="sm">Small</Button>
<Button size="icon"><Icon /></Button>
```

### Card

```typescript
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@physio-ai/ui';

<Card>
  <CardHeader>
    <CardTitle>Card Title</CardTitle>
    <CardDescription>Card description text</CardDescription>
  </CardHeader>
  <CardContent>
    <p>Main content goes here</p>
  </CardContent>
  <CardFooter>
    <Button>Action</Button>
  </CardFooter>
</Card>
```

### Dialog

```typescript
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@physio-ai/ui';

<Dialog open={isOpen} onOpenChange={setIsOpen}>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Dialog Title</DialogTitle>
      <DialogDescription>Dialog description</DialogDescription>
    </DialogHeader>
    {/* Dialog content */}
  </DialogContent>
</Dialog>
```

### Form (with React Hook Form + Zod)

```typescript
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@physio-ai/ui';
import { Input } from '@physio-ai/ui';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

const schema = z.object({
  email: z.string().email(),
  name: z.string().min(2)
});

function MyForm() {
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: '', name: '' }
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit">Submit</Button>
      </form>
    </Form>
  );
}
```

### Table

```typescript
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@physio-ai/ui';

<Table>
  <TableHeader>
    <TableRow>
      <TableHead>Name</TableHead>
      <TableHead>Email</TableHead>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <TableCell>John Doe</TableCell>
      <TableCell>john@example.com</TableCell>
    </TableRow>
  </TableBody>
</Table>
```

## Styling System

### Theme CSS Variables (styles.css)

The library uses CSS variables for theming:

```css
@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 222.2 84% 4.9%;
    --primary: 222.2 47.4% 11.2%;
    --primary-foreground: 210 40% 98%;
    --secondary: 210 40% 96.1%;
    --secondary-foreground: 222.2 47.4% 11.2%;
    --muted: 210 40% 96.1%;
    --muted-foreground: 215.4 16.3% 46.9%;
    --accent: 210 40% 96.1%;
    --accent-foreground: 222.2 47.4% 11.2%;
    --destructive: 0 84.2% 60.2%;
    --destructive-foreground: 210 40% 98%;
    --border: 214.3 31.8% 91.4%;
    --input: 214.3 31.8% 91.4%;
    --ring: 222.2 84% 4.9%;
    --radius: 0.5rem;
  }
}
```

**Usage in Tailwind:**
```typescript
<div className="bg-background text-foreground border-border" />
<Button className="bg-primary text-primary-foreground" />
```

### Utility Function (cn)

**Location:** `src/lib/utils.ts`

```typescript
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

**Usage:**
```typescript
import { cn } from '@physio-ai/ui/lib/utils';

<div className={cn(
  'base-classes',
  isActive && 'active-classes',
  className  // Prop override
)} />
```

## Component Patterns

### Component Variants (using CVA)

```typescript
import { cva, type VariantProps } from 'class-variance-authority';

const buttonVariants = cva(
  'base-classes-for-all-variants',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground',
        destructive: 'bg-destructive text-destructive-foreground',
        outline: 'border border-input bg-background'
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-9 px-3',
        lg: 'h-11 px-8'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'default'
    }
  }
);
```

### Compound Components Pattern

```typescript
// Card.tsx exports multiple subcomponents
export const Card = React.forwardRef<HTMLDivElement, CardProps>(/*...*/);
export const CardHeader = React.forwardRef<HTMLDivElement, CardHeaderProps>(/*...*/);
export const CardTitle = React.forwardRef<HTMLParagraphElement, CardTitleProps>(/*...*/);

// Used together
import { Card, CardHeader, CardTitle } from '@physio-ai/ui';
```

### Forwarding Refs

All components use `React.forwardRef` for proper ref handling:

```typescript
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
```

## Adding a New Component

### 1. Create Component File

```typescript
// src/components/ui/my-component.tsx
'use client';

import * as React from 'react';
import { cn } from '../../lib/utils.js';

export interface MyComponentProps extends React.HTMLAttributes<HTMLDivElement> {
  // Custom props
}

export const MyComponent = React.forwardRef<HTMLDivElement, MyComponentProps>(
  ({ className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('base-classes', className)}
        {...props}
      />
    );
  }
);
MyComponent.displayName = 'MyComponent';
```

### 2. Export from index.ts

```typescript
// src/index.ts
export * from './components/ui/my-component.js';  // Note .js extension
```

### 3. Rebuild Library

```bash
npm run build
```

### 4. Use in Application

```typescript
import { MyComponent } from '@physio-ai/ui';

<MyComponent>Content</MyComponent>
```

## Build Configuration

### TypeScript Config (tsconfig.lib.json)

```json
{
  "extends": "./tsconfig.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist",
    "declaration": true,
    "declarationMap": true,
    "jsx": "react-jsx",            // JSX support
    "lib": ["ES2022", "DOM"]        // Browser APIs
  },
  "include": ["src/**/*.ts", "src/**/*.tsx"],
  "exclude": ["**/*.spec.ts", "**/*.spec.tsx"]
}
```

**Key differences from other libraries:**
- JSX enabled (`"jsx": "react-jsx"`)
- Includes both .ts and .tsx files
- DOM lib for browser APIs

### Package.json Exports

```json
{
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js"
    },
    "./styles.css": "./src/styles.css"    // CSS export
  }
}
```

**CSS must be imported in consuming app:**
```typescript
// apps/clinician-web/src/app/layout.tsx
import '@physio-ai/ui/styles.css';
```

## Testing Components

### Example Test

```typescript
import { render, screen } from '@testing-library/react';
import { Button } from './button';

describe('Button', () => {
  it('renders with text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('applies variant classes', () => {
    render(<Button variant="destructive">Delete</Button>);
    const button = screen.getByText('Delete');
    expect(button).toHaveClass('bg-destructive');
  });
});
```

## Common Issues

### "Cannot find module '@physio-ai/ui'"

**Solution:**
```bash
# Rebuild UI library
npm run build:ui

# Or from this directory
npm run build
```

### Styles not applied

**Solution:**
```typescript
// Ensure styles.css is imported in app
import '@physio-ai/ui/styles.css';
```

### TypeScript errors with component props

**Solution:**
- Check component uses `React.forwardRef`
- Verify props interface extends appropriate HTML element props
- Rebuild library: `npm run build`

### Radix UI peer dependency warnings

**Solution:**
- Ensure consuming app has React 18+ installed
- Radix components require React 18's concurrent features

## Customization

### Overriding Styles

**Via className prop:**
```typescript
<Button className="custom-class">Text</Button>
```

**Via CSS variables:**
```css
/* In consuming app's global CSS */
:root {
  --primary: 200 100% 50%;  /* Override primary color */
}
```

### Creating Component Variants

```typescript
// Extend existing component
const MyButton = ({ children, ...props }) => (
  <Button variant="outline" className="custom-styles" {...props}>
    {children}
  </Button>
);
```

## Notes for AI Assistants

1. **All components use React.forwardRef** - For proper ref handling
2. **All components use displayName** - For React DevTools
3. **className prop always supported** - Allows style overrides
4. **Use cn() utility** - For merging Tailwind classes safely
5. **Follow shadcn/ui patterns** - Consistency with ecosystem
6. **ESM imports require .js** - Even for .ts/.tsx files
7. **Export CSS separately** - styles.css exported via package.json
8. **Radix UI provides accessibility** - Don't reinvent primitives
9. **CVA for variants** - Use class-variance-authority pattern
10. **Rebuild after changes** - Components must be compiled before use
