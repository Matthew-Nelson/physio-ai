"use client";

import { MainLayout } from '../../components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import { Badge } from '@physio-ai/ui';
import { Alert, AlertDescription } from '@physio-ai/ui';
import {
  Camera,
  Play,
  Pause,
  Square,
  Settings,
  Users,
  Activity,
  AlertCircle,
  CheckCircle,
  Clock
} from 'lucide-react';

export default function ROMAnalysisPage() {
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

  // Mock state - will be replaced with real state management
  const isRecording = false;
  const isCalibrated = false;
  const currentPatient = null;
  const sessionStatus = "ready"; // ready, calibrating, recording, processing, completed

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "ready":
        return <Badge variant="outline">Ready to Start</Badge>;
      case "calibrating":
        return <Badge variant="secondary">Calibrating</Badge>;
      case "recording":
        return <Badge variant="destructive">Recording</Badge>;
      case "processing":
        return <Badge variant="secondary">Processing</Badge>;
      case "completed":
        return <Badge variant="default">Completed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <MainLayout
      user={user}
      onNavigate={handleNavigate}
      onLogout={handleLogout}
      currentPath="/rom-analysis"
    >
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">ROM Analysis</h1>
            <p className="text-muted-foreground">
              Perform Range of Motion analysis using dual-camera setup
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="outline">
              <Settings className="mr-2 h-4 w-4" />
              Camera Settings
            </Button>
            <Button>
              <Users className="mr-2 h-4 w-4" />
              Select Patient
            </Button>
          </div>
        </div>

        {/* Status and Alerts */}
        <div className="space-y-4">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Ensure both cameras are properly positioned and calibrated before starting the analysis.
              The system will process all data locally on your device for HIPAA compliance.
            </AlertDescription>
          </Alert>

          <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <Camera className="h-5 w-5 text-muted-foreground" />
                <span className="font-medium">Camera Status:</span>
                <Badge variant={isCalibrated ? "default" : "secondary"}>
                  {isCalibrated ? "Calibrated" : "Not Calibrated"}
                </Badge>
              </div>
              <div className="flex items-center space-x-2">
                <Activity className="h-5 w-5 text-muted-foreground" />
                <span className="font-medium">Session Status:</span>
                {getStatusBadge(sessionStatus)}
              </div>
            </div>
            <div className="text-sm text-muted-foreground">
              {currentPatient ? `Patient: ${currentPatient.name}` : "No patient selected"}
            </div>
          </div>
        </div>

        {/* Main Analysis Interface */}
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Camera View */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Camera View</CardTitle>
              <CardDescription>
                Dual-camera setup for 3D pose detection and ROM analysis
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                <div className="text-center space-y-4">
                  <Camera className="h-16 w-16 text-muted-foreground mx-auto" />
                  <div>
                    <h3 className="text-lg font-semibold">Camera Feed</h3>
                    <p className="text-muted-foreground">
                      Camera feeds will appear here when connected
                    </p>
                  </div>
                  <div className="flex items-center justify-center space-x-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                    <span className="text-sm text-muted-foreground">Camera 1</span>
                    <div className="w-3 h-3 bg-blue-500 rounded-full ml-4"></div>
                    <span className="text-sm text-muted-foreground">Camera 2</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Controls and Status */}
          <Card>
            <CardHeader>
              <CardTitle>Analysis Controls</CardTitle>
              <CardDescription>
                Control the ROM analysis session
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Recording Controls */}
              <div className="space-y-3">
                <Button
                  className="w-full"
                  size="lg"
                  disabled={!isCalibrated || !currentPatient}
                >
                  <Play className="mr-2 h-4 w-4" />
                  Start Analysis
                </Button>

                <div className="flex space-x-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    disabled={sessionStatus !== "recording"}
                  >
                    <Pause className="mr-2 h-4 w-4" />
                    Pause
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1"
                    disabled={sessionStatus !== "recording"}
                  >
                    <Square className="mr-2 h-4 w-4" />
                    Stop
                  </Button>
                </div>
              </div>

              {/* Session Info */}
              <div className="space-y-3 pt-4 border-t">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Duration:</span>
                  <span className="text-sm text-muted-foreground">00:00</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Frames Captured:</span>
                  <span className="text-sm text-muted-foreground">0</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Quality Score:</span>
                  <Badge variant="outline">N/A</Badge>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="space-y-2 pt-4 border-t">
                <Button variant="outline" className="w-full justify-start">
                  <Settings className="mr-2 h-4 w-4" />
                  Calibrate Cameras
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <Users className="mr-2 h-4 w-4" />
                  Select Patient
                </Button>
                <Button variant="outline" className="w-full justify-start">
                  <Activity className="mr-2 h-4 w-4" />
                  View Previous Sessions
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Analysis Results Preview */}
        <Card>
          <CardHeader>
            <CardTitle>Analysis Results</CardTitle>
            <CardDescription>
              Real-time ROM measurements and joint analysis
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Analysis Data</h3>
              <p className="text-muted-foreground">
                Start a ROM analysis session to see real-time measurements and joint angles.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Instructions */}
        <Card>
          <CardHeader>
            <CardTitle>Analysis Instructions</CardTitle>
            <CardDescription>
              Follow these steps for accurate ROM measurements
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <h4 className="font-semibold">Before Starting:</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                    Ensure patient is properly positioned
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                    Calibrate both cameras
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                    Select the correct patient
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                    Ensure adequate lighting
                  </li>
                </ul>
              </div>
              <div className="space-y-3">
                <h4 className="font-semibold">During Analysis:</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li className="flex items-start">
                    <Clock className="h-4 w-4 text-blue-500 mr-2 mt-0.5 flex-shrink-0" />
                    Guide patient through ROM movements
                  </li>
                  <li className="flex items-start">
                    <Clock className="h-4 w-4 text-blue-500 mr-2 mt-0.5 flex-shrink-0" />
                    Monitor real-time feedback
                  </li>
                  <li className="flex items-start">
                    <Clock className="h-4 w-4 text-blue-500 mr-2 mt-0.5 flex-shrink-0" />
                    Ensure patient stays in frame
                  </li>
                  <li className="flex items-start">
                    <Clock className="h-4 w-4 text-blue-500 mr-2 mt-0.5 flex-shrink-0" />
                    Record for sufficient duration
                  </li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
