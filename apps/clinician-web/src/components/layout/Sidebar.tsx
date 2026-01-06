"use client";

import { useQuery } from '@apollo/client';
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
  ClipboardList,
  PenLine
} from 'lucide-react';
import { cn } from '@physio-ai/ui';
import { GET_INCOMPLETE_ENCOUNTERS_COUNT } from '@/lib/graphql-queries';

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
    hasDynamicBadge: false,
  },
  {
    id: 'patients',
    label: 'Patients',
    icon: Users,
    path: '/patients',
    hasDynamicBadge: false,
  },
  {
    id: 'documentation',
    label: 'Documentation',
    icon: PenLine,
    path: '/documentation',
    hasDynamicBadge: true, // Shows incomplete encounters count
  },
  {
    id: 'exercises',
    label: 'Exercise Library',
    icon: Dumbbell,
    path: '/exercises',
    hasDynamicBadge: false,
  },
  {
    id: 'prescriptions',
    label: 'Prescriptions',
    icon: ClipboardList,
    path: '/prescriptions',
    hasDynamicBadge: false,
  },
  {
    id: 'rom-analysis',
    label: 'ROM Analysis',
    icon: Camera,
    path: '/rom-analysis',
    hasDynamicBadge: false,
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: BarChart3,
    path: '/reports',
    hasDynamicBadge: false,
  },
  {
    id: 'calendar',
    label: 'Calendar',
    icon: Calendar,
    path: '/calendar',
    hasDynamicBadge: false,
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
  // Fetch incomplete encounters count for Documentation badge
  const { data: countData } = useQuery(GET_INCOMPLETE_ENCOUNTERS_COUNT, {
    pollInterval: 60000, // Refresh every 60 seconds
    fetchPolicy: 'cache-and-network',
  });

  const incompleteCount = countData?.incompleteEncountersCount || 0;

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
            const badgeCount = item.hasDynamicBadge ? incompleteCount : 0;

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
                {badgeCount > 0 && (
                  <Badge variant="destructive" className="ml-auto text-xs px-1.5 py-0.5 min-w-[1.25rem] h-5">
                    {badgeCount}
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
