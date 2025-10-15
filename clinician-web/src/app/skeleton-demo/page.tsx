"use client";

import { MainLayout } from '../../components/layout/MainLayout';
import { ProtectedRoute } from '../../components/auth/ProtectedRoute';
import { DashboardSkeleton } from '../../components/ui/DashboardSkeleton';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import { useState } from 'react';
import { RefreshCw, Eye, Code } from 'lucide-react';

export default function SkeletonDemoPage() {
  const [showSkeleton, setShowSkeleton] = useState(true);

  const toggleSkeleton = () => {
    setShowSkeleton(!showSkeleton);
  };

  return (
    <ProtectedRoute>
      <MainLayout currentPath="/skeleton-demo">
        <div className="space-y-6">
          {/* Page Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Skeleton Loading Demo</h1>
              <p className="text-muted-foreground">
                Interactive demonstration of skeleton loading states for better UX
              </p>
            </div>
            <Button onClick={toggleSkeleton} variant="outline">
              <RefreshCw className="mr-2 h-4 w-4" />
              {showSkeleton ? 'Show Content' : 'Show Skeleton'}
            </Button>
          </div>

          {/* Demo Controls */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Eye className="mr-2 h-5 w-5" />
                Demo Controls
              </CardTitle>
              <CardDescription>
                Toggle between skeleton loading state and actual content to see the difference
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <h4 className="font-medium">Current State:</h4>
                  <div className="flex items-center space-x-2">
                    <div className={`h-3 w-3 rounded-full ${showSkeleton ? 'bg-blue-500' : 'bg-green-500'}`}></div>
                    <span className="text-sm">{showSkeleton ? 'Skeleton Loading' : 'Content Loaded'}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">Use Case:</h4>
                  <p className="text-sm text-muted-foreground">
                    {showSkeleton
                      ? 'Initial page load, authentication check, data fetching'
                      : 'Content is ready and displayed to user'
                    }
                  </p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">Benefits:</h4>
                  <p className="text-sm text-muted-foreground">
                    Prevents layout shift, provides visual feedback, improves perceived performance
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Skeleton Demo */}
          <div className="relative">
            {showSkeleton ? (
              <div>
                <div className="mb-4 flex items-center space-x-2 text-blue-600">
                  <Code className="h-4 w-4" />
                  <span className="text-sm font-medium">Skeleton Loading State</span>
                </div>
                <DashboardSkeleton />
              </div>
            ) : (
              <div>
                <div className="mb-4 flex items-center space-x-2 text-green-600">
                  <Eye className="h-4 w-4" />
                  <span className="text-sm font-medium">Actual Content</span>
                </div>
                <Card>
                  <CardHeader>
                    <CardTitle>Dashboard Content</CardTitle>
                    <CardDescription>
                      This is what the actual dashboard content looks like when fully loaded.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                      {[
                        { title: "Active Sessions", value: "12", description: "3 new today" },
                        { title: "Total Patients", value: "156", description: "8 new this week" },
                        { title: "ROM Analyses", value: "89", description: "15 completed today" },
                        { title: "SOAP Notes", value: "34", description: "12 pending review" }
                      ].map((stat) => (
                        <Card key={stat.title}>
                          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="text-2xl font-bold">{stat.value}</div>
                            <p className="text-xs text-muted-foreground">{stat.description}</p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>

          {/* Implementation Details */}
          <Card>
            <CardHeader>
              <CardTitle>Implementation Details</CardTitle>
              <CardDescription>
                How the skeleton loading system works in the authentication flow
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <h4 className="font-semibold mb-2">Authentication Flow:</h4>
                  <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                    <li>App starts with <code className="bg-muted px-1 rounded">isLoading: true</code></li>
                    <li>ProtectedRoute shows skeleton while checking auth</li>
                    <li>Token validation happens in background</li>
                    <li>If valid: show content, if invalid: redirect to login</li>
                  </ol>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Benefits:</h4>
                  <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                    <li>Eliminates flash of "Access Denied" message</li>
                    <li>Provides smooth loading experience</li>
                    <li>Prevents layout shift during auth checks</li>
                    <li>Professional, polished user experience</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </MainLayout>
    </ProtectedRoute>
  );
}
