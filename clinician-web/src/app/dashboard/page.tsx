"use client";

import { MainLayout } from '../../components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@physio-ai/ui';
import { Badge } from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import {
  Activity,
  Users,
  Camera,
  FileText,
  TrendingUp,
  Clock,
  AlertCircle
} from 'lucide-react';

export default function DashboardPage() {
  // Mock user data - will be replaced with real authentication
  const user = {
    name: "Dr. Sarah Johnson",
    email: "sarah.johnson@physioai.com",
    role: "Senior Clinician",
    avatar: "/avatars/sarah.jpg"
  };

  const handleNavigate = (path: string) => {
    window.location.href = path;
  };

  const handleLogout = () => {
    console.log('Logout clicked');
  };

  // Mock data - will be replaced with real data later
  const stats = [
    {
      title: "Active Sessions",
      value: "12",
      description: "3 new today",
      icon: Activity,
      trend: "+12%",
      trendUp: true,
    },
    {
      title: "Total Patients",
      value: "156",
      description: "8 new this week",
      icon: Users,
      trend: "+5%",
      trendUp: true,
    },
    {
      title: "ROM Analyses",
      value: "89",
      description: "15 completed today",
      icon: Camera,
      trend: "+23%",
      trendUp: true,
    },
    {
      title: "SOAP Notes",
      value: "34",
      description: "12 pending review",
      icon: FileText,
      trend: "+8%",
      trendUp: true,
    },
  ];

  const recentSessions = [
    {
      id: "1",
      patientName: "John Doe",
      sessionType: "Knee ROM Analysis",
      status: "completed",
      duration: "15 min",
      timestamp: "2 hours ago",
    },
    {
      id: "2",
      patientName: "Jane Smith",
      sessionType: "Shoulder ROM Analysis",
      status: "in-progress",
      duration: "8 min",
      timestamp: "1 hour ago",
    },
    {
      id: "3",
      patientName: "Mike Johnson",
      sessionType: "Hip ROM Analysis",
      status: "scheduled",
      duration: "20 min",
      timestamp: "In 2 hours",
    },
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge variant="default">Completed</Badge>;
      case "in-progress":
        return <Badge variant="secondary">In Progress</Badge>;
      case "scheduled":
        return <Badge variant="outline">Scheduled</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <MainLayout
      user={user}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
      currentPath="/dashboard"
    >
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">
              Welcome back! Here's what's happening with your patients today.
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button>
              <Camera className="mr-2 h-4 w-4" />
              Start ROM Analysis
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            return (
              <Card key={stat.title}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    {stat.title}
                  </CardTitle>
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stat.value}</div>
                  <p className="text-xs text-muted-foreground">
                    {stat.description}
                  </p>
                  <div className="flex items-center mt-2">
                    <TrendingUp className={`h-3 w-3 mr-1 ${stat.trendUp ? 'text-green-500' : 'text-red-500'}`} />
                    <span className={`text-xs ${stat.trendUp ? 'text-green-500' : 'text-red-500'}`}>
                      {stat.trend}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Recent Activity */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
          <Card className="col-span-4">
            <CardHeader>
              <CardTitle>Recent Sessions</CardTitle>
              <CardDescription>
                Your latest patient sessions and ROM analyses
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentSessions.map((session) => (
                  <div key={session.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center space-x-4">
                      <div className="flex-shrink-0">
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <Activity className="h-5 w-5 text-primary" />
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">
                          {session.patientName}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {session.sessionType}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4">
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">
                          {session.duration}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {session.timestamp}
                        </p>
                      </div>
                      {getStatusBadge(session.status)}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="col-span-3">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Common tasks and shortcuts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button className="w-full justify-start" variant="outline">
                <Camera className="mr-2 h-4 w-4" />
                New ROM Analysis
              </Button>
              <Button className="w-full justify-start" variant="outline">
                <Users className="mr-2 h-4 w-4" />
                Add New Patient
              </Button>
              <Button className="w-full justify-start" variant="outline">
                <FileText className="mr-2 h-4 w-4" />
                Create SOAP Note
              </Button>
              <Button className="w-full justify-start" variant="outline">
                <Activity className="mr-2 h-4 w-4" />
                View Reports
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Alerts and Notifications */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertCircle className="mr-2 h-5 w-5" />
              Important Notices
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-center">
                  <Clock className="h-4 w-4 text-yellow-600 mr-2" />
                  <span className="text-sm text-yellow-800">
                    HIPAA compliance audit scheduled for next week
                  </span>
                </div>
                <Button size="sm" variant="outline">
                  View Details
                </Button>
              </div>
              <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center">
                  <TrendingUp className="h-4 w-4 text-blue-600 mr-2" />
                  <span className="text-sm text-blue-800">
                    System update available - new ROM analysis features
                  </span>
                </div>
                <Button size="sm" variant="outline">
                  Update Now
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
