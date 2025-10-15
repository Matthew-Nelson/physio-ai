"use client";

import { MainLayout } from '../components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import { Badge } from '@physio-ai/ui';
import {
  Activity,
  Users,
  Camera,
  FileText,
  TrendingUp,
  ArrowRight
} from 'lucide-react';

export default function HomePage() {
  // Mock user data - will be replaced with real authentication
  const user = {
    name: "Dr. Sarah Johnson",
    email: "sarah.johnson@physioai.com",
    role: "Senior Clinician",
    avatar: "/avatars/sarah.jpg"
  };

  const handleNavigate = (path: string) => {
    // Simple navigation - will be replaced with Next.js router
    window.location.href = path;
  };

  const handleLogout = () => {
    // Simple logout - will be replaced with real authentication
    console.log('Logout clicked');
  };

  const quickStats = [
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

  return (
    <MainLayout
      user={user}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
    >
      <div className="space-y-6">
        {/* Welcome Section */}
        <div className="text-center py-8">
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            Welcome to PhysioAI
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            HIPAA-compliant Range of Motion analysis for clinicians
          </p>
          <div className="flex items-center justify-center space-x-4">
            <Button size="lg">
              <Camera className="mr-2 h-5 w-5" />
              Start ROM Analysis
            </Button>
            <Button variant="outline" size="lg">
              <Users className="mr-2 h-5 w-5" />
              View Patients
            </Button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {quickStats.map((stat) => {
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

        {/* Feature Highlights */}
        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Camera className="mr-2 h-5 w-5" />
                ROM Analysis
              </CardTitle>
              <CardDescription>
                Advanced dual-camera setup for accurate range of motion measurements
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-primary rounded-full mr-3"></div>
                  Client-side processing for HIPAA compliance
                </li>
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-primary rounded-full mr-3"></div>
                  Real-time 3D pose detection
                </li>
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-primary rounded-full mr-3"></div>
                  Automated ROM calculations
                </li>
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-primary rounded-full mr-3"></div>
                  Instant feedback and analysis
                </li>
              </ul>
              <Button className="w-full mt-4">
                Start Analysis
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="mr-2 h-5 w-5" />
                SOAP Notes
              </CardTitle>
              <CardDescription>
                Automated documentation and clinical reporting
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm">
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-primary rounded-full mr-3"></div>
                  AI-generated SOAP notes
                </li>
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-primary rounded-full mr-3"></div>
                  ROM data integration
                </li>
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-primary rounded-full mr-3"></div>
                  Customizable templates
                </li>
                <li className="flex items-center">
                  <div className="w-2 h-2 bg-primary rounded-full mr-3"></div>
                  Export to EMR systems
                </li>
              </ul>
              <Button className="w-full mt-4" variant="outline">
                View SOAP Notes
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              Your latest patient sessions and ROM analyses
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Activity className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">John Doe - Knee ROM Analysis</p>
                    <p className="text-sm text-muted-foreground">Completed 2 hours ago</p>
                  </div>
                </div>
                <Badge variant="default">Completed</Badge>
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Activity className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Jane Smith - Shoulder ROM Analysis</p>
                    <p className="text-sm text-muted-foreground">In progress - 8 minutes</p>
                  </div>
                </div>
                <Badge variant="secondary">In Progress</Badge>
              </div>

              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Activity className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Mike Johnson - Hip ROM Analysis</p>
                    <p className="text-sm text-muted-foreground">Scheduled for 2 hours</p>
                  </div>
                </div>
                <Badge variant="outline">Scheduled</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
