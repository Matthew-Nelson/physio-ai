"use client";

import { MainLayout } from '../../components/layout/MainLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@physio-ai/ui';
import { Button } from '@physio-ai/ui';
import { Input } from '@physio-ai/ui';
import { Label } from '@physio-ai/ui';
import { Badge } from '@physio-ai/ui';
import { Avatar, AvatarFallback, AvatarImage } from '@physio-ai/ui';
import { Alert, AlertDescription, AlertTitle } from '@physio-ai/ui';
import { Separator } from '@physio-ai/ui';
import { AIButton, AIActionButton, AIIndicator } from '@physio-ai/ui';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@physio-ai/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@physio-ai/ui';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@physio-ai/ui';
import {
  Search,
  Plus,
  Filter,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  Calendar,
  Activity,
  User,
  Mail,
  Phone,
  Settings,
  Bell,
  Star,
  Heart,
  ThumbsUp,
  AlertCircle,
  CheckCircle,
  Info,
  X,
  Brain
} from 'lucide-react';
import { useState } from 'react';

export default function UILibraryPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    message: ''
  });

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log('Form submitted:', formData);
  };

  return (
    <MainLayout
      user={{
        name: "Dr. Sarah Johnson",
        email: "sarah.johnson@physioai.com",
        role: "Senior Clinician",
        avatar: "/avatars/sarah.jpg"
      }}
      onNavigate={(path) => window.location.href = path}
      onLogout={() => console.log('Logout clicked')}
    >
      <div className="space-y-8">
        {/* Page Header */}
        <div className="text-center py-8">
          <h1 className="text-4xl font-bold tracking-tight mb-4">
            UI Component Library
          </h1>
          <p className="text-xl text-muted-foreground mb-8">
            Comprehensive showcase of all available UI components and their variants
          </p>
        </div>

        {/* Buttons Section */}
        <Card>
          <CardHeader>
            <CardTitle>Buttons</CardTitle>
            <CardDescription>
              Various button styles and sizes for different use cases
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Button Variants */}
            <div>
              <h4 className="text-lg font-semibold mb-3">Variants</h4>
              <div className="flex flex-wrap gap-3">
                <Button variant="default">Default</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="destructive">Destructive</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="link">Link</Button>
              </div>
            </div>

            {/* Button Sizes */}
            <div>
              <h4 className="text-lg font-semibold mb-3">Sizes</h4>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm">Small</Button>
                <Button size="default">Default</Button>
                <Button size="lg">Large</Button>
                <Button size="icon">
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Button States */}
            <div>
              <h4 className="text-lg font-semibold mb-3">States</h4>
              <div className="flex flex-wrap gap-3">
                <Button>Normal</Button>
                <Button disabled>Disabled</Button>
                <Button className="opacity-50">Loading</Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Cards Section */}
        <Card>
          <CardHeader>
            <CardTitle>Cards</CardTitle>
            <CardDescription>
              Flexible containers for grouping related content
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Basic Card</CardTitle>
                  <CardDescription>
                    A simple card with header and content
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground">
                    This is the basic card content. It can contain any type of content
                    including text, images, forms, and other components.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Activity className="mr-2 h-5 w-5" />
                    Card with Icon
                  </CardTitle>
                  <CardDescription>
                    Cards can include icons and other visual elements
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Status</span>
                      <Badge variant="default">Active</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Progress</span>
                      <span className="text-sm text-muted-foreground">75%</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Form Elements Section */}
        <Card>
          <CardHeader>
            <CardTitle>Form Elements</CardTitle>
            <CardDescription>
              Input fields, labels, and form controls
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Input Fields */}
            <div>
              <h4 className="text-lg font-semibold mb-3">Input Fields</h4>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" placeholder="Enter your email" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" type="password" placeholder="Enter your password" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="search">Search</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input id="search" placeholder="Search..." className="pl-10" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="disabled">Disabled</Label>
                  <Input id="disabled" placeholder="Disabled input" disabled />
                </div>
              </div>
            </div>

            {/* Form Example */}
            <div>
              <h4 className="text-lg font-semibold mb-3">Complete Form Example</h4>
              <form onSubmit={handleFormSubmit} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({...formData, name: e.target.value})}
                      placeholder="Enter your name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email-form">Email</Label>
                    <Input
                      id="email-form"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({...formData, email: e.target.value})}
                      placeholder="Enter your email"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <Input
                    id="message"
                    value={formData.message}
                    onChange={(e) => setFormData({...formData, message: e.target.value})}
                    placeholder="Enter your message"
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit">Submit</Button>
                  <Button type="button" variant="outline">Cancel</Button>
                </div>
              </form>
            </div>
          </CardContent>
        </Card>

        {/* Badges Section */}
        <Card>
          <CardHeader>
            <CardTitle>Badges</CardTitle>
            <CardDescription>
              Small status indicators and labels
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h4 className="text-lg font-semibold mb-3">Badge Variants</h4>
              <div className="flex flex-wrap gap-3">
                <Badge variant="default">Default</Badge>
                <Badge variant="secondary">Secondary</Badge>
                <Badge variant="destructive">Destructive</Badge>
                <Badge variant="outline">Outline</Badge>
              </div>
            </div>

            <div>
              <h4 className="text-lg font-semibold mb-3">Badge with Icons</h4>
              <div className="flex flex-wrap gap-3">
                <Badge variant="default" className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  Success
                </Badge>
                <Badge variant="destructive" className="flex items-center gap-1">
                  <X className="h-3 w-3" />
                  Error
                </Badge>
                <Badge variant="secondary" className="flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  Warning
                </Badge>
                <Badge variant="outline" className="flex items-center gap-1">
                  <Info className="h-3 w-3" />
                  Info
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Avatars Section */}
        <Card>
          <CardHeader>
            <CardTitle>Avatars</CardTitle>
            <CardDescription>
              User profile images and initials
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h4 className="text-lg font-semibold mb-3">Avatar Sizes</h4>
              <div className="flex items-center gap-4">
                <Avatar className="h-8 w-8">
                  <AvatarImage src="/avatars/sarah.jpg" alt="Sarah" />
                  <AvatarFallback>SA</AvatarFallback>
                </Avatar>
                <Avatar className="h-10 w-10">
                  <AvatarImage src="/avatars/sarah.jpg" alt="Sarah" />
                  <AvatarFallback>SA</AvatarFallback>
                </Avatar>
                <Avatar className="h-12 w-12">
                  <AvatarImage src="/avatars/sarah.jpg" alt="Sarah" />
                  <AvatarFallback>SA</AvatarFallback>
                </Avatar>
                <Avatar className="h-16 w-16">
                  <AvatarImage src="/avatars/sarah.jpg" alt="Sarah" />
                  <AvatarFallback>SA</AvatarFallback>
                </Avatar>
              </div>
            </div>

            <div>
              <h4 className="text-lg font-semibold mb-3">Avatar States</h4>
              <div className="flex items-center gap-4">
                <Avatar>
                  <AvatarImage src="/avatars/sarah.jpg" alt="Sarah" />
                  <AvatarFallback>SA</AvatarFallback>
                </Avatar>
                <Avatar>
                  <AvatarFallback>JD</AvatarFallback>
                </Avatar>
                <Avatar>
                  <AvatarFallback>?</AvatarFallback>
                </Avatar>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Alerts Section */}
        <Card>
          <CardHeader>
            <CardTitle>Alerts</CardTitle>
            <CardDescription>
              Important messages and notifications
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Default Alert</AlertTitle>
              <AlertDescription>
                This is a default alert message with an icon and title.
              </AlertDescription>
            </Alert>

            <Alert className="border-green-200 bg-green-50 text-green-800">
              <CheckCircle className="h-4 w-4" />
              <AlertTitle>Success Alert</AlertTitle>
              <AlertDescription>
                This is a success alert with custom styling.
              </AlertDescription>
            </Alert>

            <Alert className="border-yellow-200 bg-yellow-50 text-yellow-800">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Warning Alert</AlertTitle>
              <AlertDescription>
                This is a warning alert with custom styling.
              </AlertDescription>
            </Alert>

            <Alert className="border-red-200 bg-red-50 text-red-800">
              <X className="h-4 w-4" />
              <AlertTitle>Error Alert</AlertTitle>
              <AlertDescription>
                This is an error alert with custom styling.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>

        {/* Tables Section */}
        <Card>
          <CardHeader>
            <CardTitle>Tables</CardTitle>
            <CardDescription>
              Data tables for displaying structured information
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">John Doe</TableCell>
                  <TableCell>
                    <Badge variant="default">Active</Badge>
                  </TableCell>
                  <TableCell>john.doe@email.com</TableCell>
                  <TableCell>Admin</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Jane Smith</TableCell>
                  <TableCell>
                    <Badge variant="secondary">Inactive</Badge>
                  </TableCell>
                  <TableCell>jane.smith@email.com</TableCell>
                  <TableCell>User</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Mike Johnson</TableCell>
                  <TableCell>
                    <Badge variant="destructive">Suspended</Badge>
                  </TableCell>
                  <TableCell>mike.johnson@email.com</TableCell>
                  <TableCell>User</TableCell>
                  <TableCell>
                    <Button variant="ghost" size="icon">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Dialog Section */}
        <Card>
          <CardHeader>
            <CardTitle>Dialogs</CardTitle>
            <CardDescription>
              Modal dialogs and popups for user interactions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4">
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button>Open Dialog</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Example Dialog</DialogTitle>
                    <DialogDescription>
                      This is an example dialog with some content. You can put any
                      content here including forms, text, or other components.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="dialog-name">Name</Label>
                      <Input id="dialog-name" placeholder="Enter name" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="dialog-email">Email</Label>
                      <Input id="dialog-email" type="email" placeholder="Enter email" />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={() => setIsDialogOpen(false)}>
                        Save
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>

              <Button variant="outline">
                <Settings className="mr-2 h-4 w-4" />
                Settings Dialog
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Separators Section */}
        <Card>
          <CardHeader>
            <CardTitle>Separators</CardTitle>
            <CardDescription>
              Visual dividers for content organization
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="text-lg font-semibold mb-2">Horizontal Separators</h4>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Content above</p>
                  <Separator />
                  <p className="text-sm text-muted-foreground">Content below</p>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-lg font-semibold mb-2">Vertical Separators</h4>
              <div className="flex items-center space-x-4">
                <span>Left</span>
                <Separator orientation="vertical" className="h-4" />
                <span>Right</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Component Combinations */}
        <Card>
          <CardHeader>
            <CardTitle>Component Combinations</CardTitle>
            <CardDescription>
              Examples of components working together
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-6 md:grid-cols-2">
              {/* User Card */}
              <Card>
                <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                  <Avatar className="mr-4">
                    <AvatarImage src="/avatars/sarah.jpg" alt="Sarah" />
                    <AvatarFallback>SA</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <CardTitle className="text-base">Dr. Sarah Johnson</CardTitle>
                    <CardDescription>Senior Clinician</CardDescription>
                  </div>
                  <Badge variant="default">Active</Badge>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Mail className="mr-2 h-4 w-4" />
                      sarah.johnson@physioai.com
                    </div>
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Phone className="mr-2 h-4 w-4" />
                      (555) 123-4567
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <Button size="sm" variant="outline">
                      <Edit className="mr-2 h-4 w-4" />
                      Edit
                    </Button>
                    <Button size="sm" variant="outline">
                      <Eye className="mr-2 h-4 w-4" />
                      View
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Stats Card */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Activity className="mr-2 h-5 w-5" />
                    Session Statistics
                  </CardTitle>
                  <CardDescription>Today's activity summary</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Completed Sessions</span>
                      <Badge variant="default">12</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">In Progress</span>
                      <Badge variant="secondary">3</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Scheduled</span>
                      <Badge variant="outline">8</Badge>
                    </div>
                    <Separator />
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1">
                        <Plus className="mr-2 h-4 w-4" />
                        New Session
                      </Button>
                      <Button size="sm" variant="outline">
                        <Calendar className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* AI Components Showcase */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Brain className="mr-2 h-6 w-6 text-blue-500" />
              AI-Powered Components
            </CardTitle>
            <CardDescription>
              Specialized components with AI-themed visual effects and animations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-8">
            {/* AI Button Variants */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold">AI Button Effects</h3>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2">
                  <h4 className="font-medium">AI Glow Effect</h4>
                  <AIButton variant="ai-glow" className="w-full">
                    Analyze ROM Data
                  </AIButton>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">Neural Network</h4>
                  <AIButton variant="ai-neural" className="w-full">
                    Process Session
                  </AIButton>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">Matrix Style</h4>
                  <AIButton variant="ai-matrix" className="w-full">
                    Generate Report
                  </AIButton>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">Holographic</h4>
                  <AIButton variant="ai-holographic" className="w-full">
                    AI Insights
                  </AIButton>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">Pulse Effect</h4>
                  <AIButton variant="ai-pulse" className="w-full">
                    Start Analysis
                  </AIButton>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">Processing State</h4>
                  <AIButton variant="ai-processing" className="w-full">
                    Processing...
                  </AIButton>
                </div>
              </div>
            </div>

            <Separator />

            {/* AI Action Buttons */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold">AI Action Buttons</h3>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2">
                  <h4 className="font-medium">Glow Effect</h4>
                  <AIActionButton effect="glow" className="w-full">
                    Analyze Patient Data
                  </AIActionButton>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">Neural Effect</h4>
                  <AIActionButton effect="neural" className="w-full">
                    Generate SOAP Notes
                  </AIActionButton>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">Matrix Effect</h4>
                  <AIActionButton effect="matrix" className="w-full">
                    Process ROM Analysis
                  </AIActionButton>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">Holographic Effect</h4>
                  <AIActionButton effect="holographic" className="w-full">
                    AI Clinical Scribe
                  </AIActionButton>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">Pulse Effect</h4>
                  <AIActionButton effect="pulse" className="w-full">
                    Start AI Session
                  </AIActionButton>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">No Icon</h4>
                  <AIActionButton effect="glow" showIcon={false} className="w-full">
                    AI Processing
                  </AIActionButton>
                </div>
              </div>
            </div>

            <Separator />

            {/* AI State Indicators */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold">AI State Indicators</h3>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-2">
                  <h4 className="font-medium">Idle State</h4>
                  <AIIndicator state="idle" />
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">Processing</h4>
                  <AIIndicator state="processing" />
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">Success</h4>
                  <AIIndicator state="success" />
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">Error</h4>
                  <AIIndicator state="error" />
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-medium">Different Sizes</h4>
                <div className="flex items-center gap-4">
                  <AIIndicator state="processing" size="sm" />
                  <AIIndicator state="processing" size="md" />
                  <AIIndicator state="processing" size="lg" />
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-medium">Without Text</h4>
                <div className="flex items-center gap-4">
                  <AIIndicator state="idle" showText={false} />
                  <AIIndicator state="processing" showText={false} />
                  <AIIndicator state="success" showText={false} />
                  <AIIndicator state="error" showText={false} />
                </div>
              </div>
            </div>

            <Separator />

            {/* AI Component Usage Examples */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold">Real-World Usage Examples</h3>
              <div className="grid gap-6 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">ROM Analysis Session</CardTitle>
                    <CardDescription>AI-powered session controls</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Session Status:</span>
                      <AIIndicator state="processing" size="sm" />
                    </div>
                    <div className="space-y-2">
                      <AIActionButton effect="neural" className="w-full">
                        Start AI Analysis
                      </AIActionButton>
                      <AIActionButton effect="glow" variant="outline" className="w-full">
                        Generate Report
                      </AIActionButton>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Clinical Documentation</CardTitle>
                    <CardDescription>AI scribe integration</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">AI Scribe:</span>
                      <AIIndicator state="idle" size="sm" />
                    </div>
                    <div className="space-y-2">
                      <AIActionButton effect="holographic" className="w-full">
                        Start Audio Recording
                      </AIActionButton>
                      <AIActionButton effect="matrix" variant="outline" className="w-full">
                        Process Session Notes
                      </AIActionButton>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Usage Guidelines */}
        <Card>
          <CardHeader>
            <CardTitle>Usage Guidelines</CardTitle>
            <CardDescription>
              Best practices and recommendations for using these components
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h4 className="font-semibold mb-2">Accessibility</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Always provide proper labels for form inputs</li>
                  <li>• Use semantic HTML elements when possible</li>
                  <li>• Ensure sufficient color contrast</li>
                  <li>• Test with keyboard navigation</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Consistency</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Use consistent spacing and sizing</li>
                  <li>• Follow the established color palette</li>
                  <li>• Maintain consistent interaction patterns</li>
                  <li>• Use appropriate component variants</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
