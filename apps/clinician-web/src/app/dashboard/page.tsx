"use client";

import { useQuery } from '@apollo/client';
import { useRouter } from 'next/navigation';
import { MainLayout } from '../../components/layout/MainLayout';
import { ProtectedRoute } from '../../components/auth/ProtectedRoute';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@physio-ai/ui';
import { Badge } from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import {
  Activity,
  Users,
  FileText,
  Clock,
  Loader2,
  Briefcase,
  Calendar
} from 'lucide-react';
import { GET_PATIENTS, GET_APPOINTMENTS } from '../../lib/graphql-queries';

export default function DashboardPage() {
  const router = useRouter();

  // Fetch real data from GraphQL
  const { data: patientsData, loading: patientsLoading } = useQuery(GET_PATIENTS);
  const { data: appointmentsData, loading: appointmentsLoading } = useQuery(GET_APPOINTMENTS);

  const loading = patientsLoading || appointmentsLoading;

  // Calculate real stats from data
  const patients = patientsData?.patients || [];
  const appointments = appointmentsData?.appointments || [];

  const activePatients = patients.filter((p: any) => p.isActive);
  const activeCases = patients.reduce((sum: number, p: any) => sum + (p.activeCases?.length || 0), 0);

  // Get today's appointments
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayAppointments = appointments.filter((apt: any) => {
    const aptDate = new Date(apt.scheduledAt);
    return aptDate >= today && aptDate < tomorrow;
  });

  const upcomingAppointments = appointments
    .filter((apt: any) => {
      const aptDate = new Date(apt.scheduledAt);
      return aptDate >= new Date() && apt.status !== 'CANCELLED';
    })
    .sort((a: any, b: any) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    .slice(0, 5);

  const getStatusBadge = (status: string) => {
    switch (status.toUpperCase()) {
      case "COMPLETED":
        return <Badge variant="default">Completed</Badge>;
      case "SCHEDULED":
        return <Badge variant="outline">Scheduled</Badge>;
      case "CANCELLED":
        return <Badge variant="destructive">Cancelled</Badge>;
      case "NO_SHOW":
        return <Badge variant="secondary">No Show</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (date > now) {
      // Future appointment
      if (diffDays < -1) return `In ${Math.abs(diffDays)} days`;
      if (diffHours < -1) return `In ${Math.abs(diffHours)} hours`;
      return `In ${Math.abs(diffMins)} minutes`;
    }

    if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    if (diffHours > 0) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffMins > 0) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    return 'Just now';
  };

  if (loading) {
    return (
      <ProtectedRoute>
        <MainLayout currentPath="/dashboard">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
              <p className="text-muted-foreground">Loading dashboard...</p>
            </div>
          </div>
        </MainLayout>
      </ProtectedRoute>
    );
  }

  return (
    <ProtectedRoute>
      <MainLayout currentPath="/dashboard">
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
            <Button onClick={() => router.push('/patients')}>
              <Users className="mr-2 h-4 w-4" />
              View Patients
            </Button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Patients</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{patients.length}</div>
              <p className="text-xs text-muted-foreground">
                {activePatients.length} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Cases</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{activeCases}</div>
              <p className="text-xs text-muted-foreground">
                Across all patients
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Today's Appointments</CardTitle>
              <Calendar className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{todayAppointments.length}</div>
              <p className="text-xs text-muted-foreground">
                Scheduled for today
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">All Appointments</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{appointments.length}</div>
              <p className="text-xs text-muted-foreground">
                Total scheduled
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Recent Activity */}
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-7">
          <Card className="md:col-span-1 lg:col-span-4">
            <CardHeader>
              <CardTitle>Upcoming Appointments</CardTitle>
              <CardDescription>
                Your scheduled patient appointments
              </CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingAppointments.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No upcoming appointments
                </div>
              ) : (
                <div className="space-y-4">
                  {upcomingAppointments.map((appointment: any) => (
                    <div
                      key={appointment.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
                      onClick={() => router.push(`/patients/${appointment.patient?.id}`)}
                    >
                      <div className="flex items-center space-x-4">
                        <div className="flex-shrink-0">
                          <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                            <Calendar className="h-5 w-5 text-primary" />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">
                            {appointment.patient?.firstName} {appointment.patient?.lastName}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {appointment.appointmentType || 'Appointment'}
                            {appointment.duration && ` • ${appointment.duration} min`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-4">
                        <div className="text-right">
                          <p className="text-sm text-muted-foreground">
                            {new Date(appointment.scheduledAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric'
                            })}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatTimeAgo(appointment.scheduledAt)}
                          </p>
                        </div>
                        {getStatusBadge(appointment.status)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="md:col-span-1 lg:col-span-3">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Common tasks and shortcuts
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                className="w-full justify-start"
                variant="outline"
                onClick={() => router.push('/patients')}
              >
                <Users className="mr-2 h-4 w-4" />
                View All Patients
              </Button>
              <Button
                className="w-full justify-start"
                variant="outline"
                onClick={() => router.push('/exercises')}
              >
                <Activity className="mr-2 h-4 w-4" />
                Exercise Library
              </Button>
              <Button
                className="w-full justify-start"
                variant="outline"
                onClick={() => router.push('/prescriptions')}
              >
                <FileText className="mr-2 h-4 w-4" />
                Exercise Prescriptions
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
      </MainLayout>
    </ProtectedRoute>
  );
}
