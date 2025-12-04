"use client";

import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { cn } from '@physio-ai/ui';
import { useAuth } from '../../contexts/AuthContext';
import { useRouter } from 'next/navigation';

interface MainLayoutProps {
  children: React.ReactNode;
  currentPath?: string;
  className?: string;
}

export function MainLayout({
  children,
  currentPath,
  className
}: MainLayoutProps) {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleNavigate = (path: string) => {
    router.push(path);
  };

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  // Transform user data for the layout components
  const layoutUser = user ? {
    name: `${user.firstName} ${user.lastName}`,
    email: user.email,
    role: user.role,
    avatar: `/avatars/${user.firstName.toLowerCase()}-${user.lastName.toLowerCase()}.jpg`
  } : undefined;

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <Header user={layoutUser} onLogout={handleLogout} />

      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          currentPath={currentPath}
          onNavigate={handleNavigate}
        />

        <main className={cn(
          "flex-1 md:ml-64 overflow-y-auto",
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
