"use client";

import { Button } from '@physio-ai/ui';
import { Badge } from '@physio-ai/ui';
import {
  LayoutDashboard,
  Users,
  Activity,
  FileText,
  Settings,
  Camera,
  BarChart3,
  Calendar,
  HelpCircle,
  Palette,
  Dumbbell,
  ClipboardList
} from 'lucide-react';
import { cn } from '@physio-ai/ui';

interface SidebarProps {
  currentPath?: string;
  onNavigate?: (path: string) => void;
  className?: string;
}

const navigationItems = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    path: '/dashboard',
    badge: null,
  },
  {
    id: 'patients',
    label: 'Patients',
    icon: Users,
    path: '/patients',
    badge: null,
  },
  {
    id: 'sessions',
    label: 'Sessions',
    icon: Activity,
    path: '/sessions',
    badge: null, // Will be dynamic when sessions feature is implemented
  },
  {
    id: 'exercises',
    label: 'Exercise Library',
    icon: Dumbbell,
    path: '/exercises',
    badge: null,
  },
  {
    id: 'prescriptions',
    label: 'Prescriptions',
    icon: ClipboardList,
    path: '/prescriptions',
    badge: null,
  },
  {
    id: 'rom-analysis',
    label: 'ROM Analysis',
    icon: Camera,
    path: '/rom-analysis',
    badge: null,
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: BarChart3,
    path: '/reports',
    badge: null,
  },
  {
    id: 'soap-notes',
    label: 'SOAP Notes',
    icon: FileText,
    path: '/soap-notes',
    badge: null, // Will be dynamic when SOAP notes feature is implemented
  },
  {
    id: 'calendar',
    label: 'Calendar',
    icon: Calendar,
    path: '/calendar',
    badge: null,
  },
];

const bottomItems = [
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    path: '/settings',
  },
  {
    id: 'ui-library',
    label: 'UI Library',
    icon: Palette,
    path: '/ui-library',
  },
  {
    id: 'help',
    label: 'Help & Support',
    icon: HelpCircle,
    path: '/help',
  },
];

export function Sidebar({ currentPath, onNavigate, className }: SidebarProps) {
  return (
    <aside className={cn(
      "hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 md:pt-16 md:z-40",
      "bg-background border-r",
      className
    )}>
      <div className="flex flex-col flex-1 min-h-0">
        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-2">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPath === item.path;

            return (
              <Button
                key={item.id}
                variant={isActive ? "secondary" : "ghost"}
                className={cn(
                  "w-full justify-start h-10",
                  isActive && "bg-secondary text-secondary-foreground"
                )}
                onClick={() => onNavigate?.(item.path)}
              >
                <Icon className="mr-3 h-4 w-4" />
                <span className="flex-1 text-left">{item.label}</span>
                {item.badge && (
                  <Badge variant="secondary" className="ml-auto">
                    {item.badge}
                  </Badge>
                )}
              </Button>
            );
          })}
        </nav>

        {/* Bottom Section */}
        <div className="px-4 py-4 border-t">
          <div className="space-y-2">
            {bottomItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPath === item.path;

              return (
                <Button
                  key={item.id}
                  variant={isActive ? "secondary" : "ghost"}
                  className={cn(
                    "w-full justify-start h-10",
                    isActive && "bg-secondary text-secondary-foreground"
                  )}
                  onClick={() => onNavigate?.(item.path)}
                >
                  <Icon className="mr-3 h-4 w-4" />
                  <span className="flex-1 text-left">{item.label}</span>
                </Button>
              );
            })}
          </div>
        </div>
      </div>
    </aside>
  );
}
