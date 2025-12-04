"use client";

import { useState, useEffect } from 'react';
import { Button } from '@physio-ai/ui';
import { Avatar, AvatarFallback, AvatarImage } from '@physio-ai/ui';
import { Bell, Settings, LogOut, Search } from 'lucide-react';
import { ChangePasswordModal } from '../auth/ChangePasswordModal';
import { useCommandPalette } from '../command-palette';

interface HeaderProps {
  user?: {
    name: string;
    email: string;
    role: string;
    avatar?: string;
  };
  onLogout?: () => void;
}

export function Header({ user, onLogout }: HeaderProps) {
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [isMac, setIsMac] = useState(true); // Default to Mac for SSR
  const { setOpen: setCommandPaletteOpen } = useCommandPalette();

  // Detect platform on client side
  useEffect(() => {
    setIsMac(navigator.platform?.toLowerCase().includes('mac') ?? false);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex justify-center">
        <div className="container flex h-16 items-center justify-between px-4">
        {/* Logo and Title */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-bold text-sm">PA</span>
            </div>
            <div>
              <h1 className="text-lg font-semibold">PhysioAI</h1>
              <p className="text-xs text-muted-foreground">Clinician Portal</p>
            </div>
          </div>

          {/* Search Trigger */}
          <button
            onClick={() => setCommandPaletteOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 text-sm text-muted-foreground bg-muted/50 rounded-md hover:bg-muted transition-colors ml-4"
          >
            <Search className="h-4 w-4" />
            <span className="hidden md:inline">Search...</span>
            <kbd className="hidden md:inline-flex h-5 items-center gap-1 rounded border bg-background px-1.5 text-xs">
              <span className="text-xs">{isMac ? '⌘' : 'Ctrl+'}</span>K
            </kbd>
          </button>
        </div>

        {/* User Actions */}
        <div className="flex items-center space-x-4">
          {/* Notifications */}
          <Button variant="ghost" size="icon" className="relative" title="Notifications">
            <Bell className="h-4 w-4" />
            {/* Badge removed - will be implemented with real notification system */}
          </Button>

          {/* Settings */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setChangePasswordOpen(true)}
            title="Change Password"
          >
            <Settings className="h-4 w-4" />
          </Button>

          {/* User Menu */}
          <div className="flex items-center space-x-2">
            <Avatar className="h-8 w-8">
              <AvatarImage src={user?.avatar} alt={user?.name} />
              <AvatarFallback>
                {user?.name?.split(' ').map(n => n[0]).join('') || 'U'}
              </AvatarFallback>
            </Avatar>
            <div className="hidden md:block">
              <p className="text-sm font-medium">{user?.name || 'User'}</p>
              <p className="text-xs text-muted-foreground">{user?.role || 'Clinician'}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={onLogout}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </header>

      {/* Change Password Modal */}
      <ChangePasswordModal
        open={changePasswordOpen}
        onOpenChange={setChangePasswordOpen}
      />
    </>
  );
}
