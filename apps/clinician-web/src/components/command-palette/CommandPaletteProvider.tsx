'use client';

import * as React from 'react';
import { CommandPalette } from './CommandPalette';

interface CommandPaletteContextType {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const CommandPaletteContext = React.createContext<CommandPaletteContextType | null>(null);

/**
 * Hook to access command palette state
 *
 * @example
 * const { setOpen } = useCommandPalette();
 * <Button onClick={() => setOpen(true)}>Open Command Palette</Button>
 */
export function useCommandPalette() {
  const context = React.useContext(CommandPaletteContext);
  if (!context) {
    throw new Error('useCommandPalette must be used within CommandPaletteProvider');
  }
  return context;
}

interface CommandPaletteProviderProps {
  children: React.ReactNode;
}

/**
 * Provider component that enables the global command palette.
 * Handles Cmd+K / Ctrl+K keyboard shortcuts.
 *
 * @example
 * // In layout.tsx
 * <CommandPaletteProvider>
 *   {children}
 * </CommandPaletteProvider>
 */
export function CommandPaletteProvider({ children }: CommandPaletteProviderProps) {
  const [open, setOpen] = React.useState(false);

  // Global keyboard shortcut handler
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Cmd+K (Mac) or Ctrl+K (Windows/Linux)
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <CommandPaletteContext.Provider value={{ open, setOpen }}>
      {children}
      <CommandPalette open={open} onOpenChange={setOpen} />
    </CommandPaletteContext.Provider>
  );
}
