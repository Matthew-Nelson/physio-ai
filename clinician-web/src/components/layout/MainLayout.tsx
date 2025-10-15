"use client";

import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { cn } from '@physio-ai/ui';

interface MainLayoutProps {
  children: React.ReactNode;
  currentPath?: string;
  user?: {
    name: string;
    email: string;
    role: string;
    avatar?: string;
  };
  onNavigate?: (path: string) => void;
  onLogout?: () => void;
  className?: string;
}

export function MainLayout({
  children,
  currentPath,
  user,
  onNavigate,
  onLogout,
  className
}: MainLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Header user={user} onLogout={onLogout} />

      <div className="flex">
        <Sidebar
          currentPath={currentPath}
          onNavigate={onNavigate}
        />

        <main className={cn(
          "flex-1 md:ml-64 min-h-[calc(100vh-4rem)]",
          "transition-all duration-300",
          className
        )}>
          <div className="app-container py-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
