# @physio-ai/ui

Shared UI component library for the PhysioAI monorepo, built with shadcn/ui and Tailwind CSS.

## Overview

This library provides reusable UI components that can be used across all applications in the Nx monorepo. It's built on top of shadcn/ui components with custom theming and consistent styling.

## Architecture

- **Framework**: React with TypeScript
- **Styling**: Tailwind CSS with shadcn/ui theming
- **Build**: Nx TypeScript library with ESM support
- **Components**: Radix UI primitives with custom styling

## Setup Requirements

### TypeScript Configuration
The library uses `moduleResolution: "nodenext"` for proper ESM support, which requires:
- Explicit `.js` extensions for all relative imports
- JSX support configured in `tsconfig.lib.json`

### Tailwind Configuration
Both the UI library and consuming applications need matching Tailwind configurations with shadcn/ui theme variables.

## Adding New Components

### 1. Generate Component with shadcn/ui CLI

```bash
# Navigate to the UI library directory
cd libs/ui

# Add a new component (replace 'component-name' with actual component)
npx shadcn@latest add component-name --cwd libs/ui

# Example: Adding a card component
npx shadcn@latest add card --cwd libs/ui
```

### 2. Export the Component

Add the new component to `src/index.ts`:

```typescript
export * from './lib/ui.js';
export * from './lib/utils.js';
export * from './components/ui/button.js';
export * from './components/ui/card.js'; // Add new component here
```

### 3. Fix Import Extensions (if needed)

If the generated component has relative imports, ensure they use `.js` extensions:

```typescript
// ❌ Wrong
import { cn } from "../../lib/utils"

// ✅ Correct
import { cn } from "../../lib/utils.js"
```

### 4. Build the Library

```bash
# Build the UI library
nx build ui
```

### 5. Use in Applications

Import and use the component in any application:

```typescript
import { Card, CardContent, CardHeader, CardTitle } from '@physio-ai/ui';

export function MyComponent() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Hello World</CardTitle>
      </CardHeader>
      <CardContent>
        <p>This is a card component from the shared UI library.</p>
      </CardContent>
    </Card>
  );
}
```

## Available Components

### Currently Available
- **Button**: Various button styles and sizes
  - Variants: `default`, `destructive`, `outline`, `secondary`, `ghost`, `link`
  - Sizes: `default`, `sm`, `lg`, `icon`

### Adding More Components
Use the shadcn/ui CLI to add any component from their catalog:
- `npx shadcn@latest add input --cwd libs/ui`
- `npx shadcn@latest add dialog --cwd libs/ui`
- `npx shadcn@latest add form --cwd libs/ui`
- `npx shadcn@latest add table --cwd libs/ui`
- And many more...

## Styling and Theming

### CSS Variables
The library uses CSS custom properties for theming. These are defined in `src/styles.css`:

```css
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 222.2 47.4% 11.2%;
  --primary-foreground: 210 40% 98%;
  /* ... more variables */
}
```

### Tailwind Configuration
The theme is configured in `tailwind.config.js` with color mappings:

```javascript
theme: {
  extend: {
    colors: {
      border: "hsl(var(--border))",
      background: "hsl(var(--background))",
      foreground: "hsl(var(--foreground))",
      // ... more color mappings
    }
  }
}
```

### Dark Mode Support
Dark mode variables are defined in the `.dark` class:

```css
.dark {
  --background: 222.2 84% 4.9%;
  --foreground: 210 40% 98%;
  /* ... dark mode variables */
}
```

## Development Workflow

### 1. Making Changes
1. Edit component files in `src/components/ui/`
2. Update exports in `src/index.ts` if needed
3. Build the library: `nx build ui`
4. Test in consuming applications

### 2. Testing Components
Components can be tested in the `clinician-web` application:
1. Import the component
2. Add to a page
3. Run `nx run clinician-web:dev`
4. View in browser

### 3. Adding Dependencies
If a new component requires additional dependencies:
1. Add to `package.json` in `libs/ui`
2. Run `npm install` in the root directory
3. Update both `libs/ui/tailwind.config.js` and consuming app configs if needed

## Troubleshooting

### Common Issues

#### 1. Module Resolution Errors
**Error**: `Module not found: Can't resolve '@physio-ai/ui'`
**Solution**: 
- Ensure the UI library is built: `nx build ui`
- Check that the component is exported in `src/index.ts`
- Verify TypeScript path mappings in `tsconfig.base.json`

#### 2. CSS Class Not Found
**Error**: `The 'border-border' class does not exist`
**Solution**:
- Ensure both UI library and consuming app have matching Tailwind configs
- Check that CSS variables are properly defined in `src/styles.css`
- Verify the consuming app imports the CSS: `@import '@physio-ai/ui/styles.css'`

#### 3. TypeScript Import Errors
**Error**: `Relative import paths need explicit file extensions`
**Solution**:
- Add `.js` extensions to all relative imports in the UI library
- This is required for ESM module resolution

#### 4. Build Failures
**Error**: `'--jsx' is not set`
**Solution**:
- Ensure `tsconfig.lib.json` includes JSX support: `"jsx": "react-jsx"`
- Include `.tsx` files in the `include` array

### Debugging Steps

1. **Check Build Output**: `nx build ui --verbose`
2. **Verify Exports**: Check `libs/ui/package.json` exports field
3. **Test Import**: Try importing the component in a simple test file
4. **Check Dependencies**: Ensure all required packages are installed
5. **Sync Workspace**: Run `nx sync` to update TypeScript references

## File Structure

```
libs/ui/
├── src/
│   ├── components/
│   │   └── ui/
│   │       ├── button.tsx
│   │       └── [other-components].tsx
│   ├── lib/
│   │   ├── ui.ts
│   │   └── utils.ts
│   ├── styles.css
│   └── index.ts
├── tailwind.config.js
├── postcss.config.js
├── tsconfig.lib.json
├── package.json
└── README.md
```

## Best Practices

1. **Consistent Naming**: Use kebab-case for component files
2. **Proper Exports**: Always export new components from `index.ts`
3. **Type Safety**: Use TypeScript interfaces for component props
4. **Accessibility**: Follow shadcn/ui accessibility patterns
5. **Documentation**: Document complex components with JSDoc comments
6. **Testing**: Test components in consuming applications before committing

## Contributing

When adding new components:
1. Follow the established patterns
2. Update this README if adding new concepts
3. Test thoroughly in consuming applications
4. Ensure TypeScript compilation passes
5. Verify Tailwind classes work correctly

## Resources

- [shadcn/ui Documentation](https://ui.shadcn.com/)
- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Radix UI Documentation](https://www.radix-ui.com/)
- [Nx Documentation](https://nx.dev/)
