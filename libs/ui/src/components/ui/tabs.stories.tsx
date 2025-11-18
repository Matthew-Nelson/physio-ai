import type { Meta, StoryObj } from '@storybook/react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs.js';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './card.js';

const meta = {
  title: 'UI/Tabs',
  component: Tabs,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default tabs
export const Default: Story = {
  render: () => (
    <Tabs defaultValue="tab1" className="w-[400px]">
      <TabsList>
        <TabsTrigger value="tab1">Tab 1</TabsTrigger>
        <TabsTrigger value="tab2">Tab 2</TabsTrigger>
        <TabsTrigger value="tab3">Tab 3</TabsTrigger>
      </TabsList>
      <TabsContent value="tab1">Content for Tab 1</TabsContent>
      <TabsContent value="tab2">Content for Tab 2</TabsContent>
      <TabsContent value="tab3">Content for Tab 3</TabsContent>
    </Tabs>
  ),
};

// With cards
export const WithCards: Story = {
  render: () => (
    <Tabs defaultValue="account" className="w-[500px]">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="account">Account</TabsTrigger>
        <TabsTrigger value="password">Password</TabsTrigger>
      </TabsList>
      <TabsContent value="account">
        <Card>
          <CardHeader>
            <CardTitle>Account</CardTitle>
            <CardDescription>
              Make changes to your account here. Click save when you're done.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm">Account settings content goes here.</p>
          </CardContent>
        </Card>
      </TabsContent>
      <TabsContent value="password">
        <Card>
          <CardHeader>
            <CardTitle>Password</CardTitle>
            <CardDescription>
              Change your password here. After saving, you'll be logged out.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm">Password settings content goes here.</p>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  ),
};

// Clinical use case - Patient record tabs
export const PatientRecord: Story = {
  render: () => (
    <Tabs defaultValue="overview" className="w-[800px]">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="encounters">Encounters</TabsTrigger>
        <TabsTrigger value="medications">Medications</TabsTrigger>
        <TabsTrigger value="allergies">Allergies</TabsTrigger>
        <TabsTrigger value="documents">Documents</TabsTrigger>
      </TabsList>

      <TabsContent value="overview">
        <Card>
          <CardHeader>
            <CardTitle>Patient Overview</CardTitle>
            <CardDescription>John Doe • MRN: 12345 • DOB: 01/15/1980</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Primary Diagnosis:</span>
                <span>M54.5 - Low back pain</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Active Cases:</span>
                <span>2</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Last Visit:</span>
                <span>Nov 10, 2025</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="encounters">
        <Card>
          <CardHeader>
            <CardTitle>Encounter History</CardTitle>
            <CardDescription>Recent clinical visits and encounters</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-2 border-b">
                <span>Nov 10, 2025 - Physical Therapy</span>
                <span className="text-muted-foreground">Dr. Smith</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span>Nov 3, 2025 - Physical Therapy</span>
                <span className="text-muted-foreground">Dr. Smith</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span>Oct 27, 2025 - Initial Evaluation</span>
                <span className="text-muted-foreground">Dr. Smith</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="medications">
        <Card>
          <CardHeader>
            <CardTitle>Current Medications</CardTitle>
            <CardDescription>Active medication list</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="py-2 border-b">
                <div className="font-medium">Ibuprofen 400mg</div>
                <div className="text-muted-foreground">Take 1 tablet by mouth every 6 hours as needed for pain</div>
              </div>
              <div className="py-2 border-b">
                <div className="font-medium">Cyclobenzaprine 10mg</div>
                <div className="text-muted-foreground">Take 1 tablet by mouth at bedtime</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="allergies">
        <Card>
          <CardHeader>
            <CardTitle>Allergies</CardTitle>
            <CardDescription>Known allergies and adverse reactions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="py-2 border-b">
                <div className="font-medium text-destructive">Penicillin - Severe</div>
                <div className="text-muted-foreground">Reaction: Anaphylaxis, hives</div>
              </div>
              <div className="py-2 border-b">
                <div className="font-medium">Latex - Moderate</div>
                <div className="text-muted-foreground">Reaction: Contact dermatitis</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="documents">
        <Card>
          <CardHeader>
            <CardTitle>Documents</CardTitle>
            <CardDescription>Clinical documents and attachments</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-2 border-b">
                <span>Consent Form - Nov 10, 2025</span>
                <span className="text-blue-600 cursor-pointer">View</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span>X-Ray Results - Oct 27, 2025</span>
                <span className="text-blue-600 cursor-pointer">View</span>
              </div>
              <div className="flex justify-between py-2 border-b">
                <span>Intake Form - Oct 27, 2025</span>
                <span className="text-blue-600 cursor-pointer">View</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  ),
};

// Clinical use case - SOAP note tabs
export const SOAPNoteTabs: Story = {
  render: () => (
    <Tabs defaultValue="subjective" className="w-[700px]">
      <TabsList className="grid w-full grid-cols-4">
        <TabsTrigger value="subjective">Subjective</TabsTrigger>
        <TabsTrigger value="objective">Objective</TabsTrigger>
        <TabsTrigger value="assessment">Assessment</TabsTrigger>
        <TabsTrigger value="plan">Plan</TabsTrigger>
      </TabsList>

      <TabsContent value="subjective">
        <Card>
          <CardHeader>
            <CardTitle>Subjective</CardTitle>
            <CardDescription>Patient-reported symptoms and history</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              Patient reports lower back pain that started 3 days ago after lifting heavy objects.
              Pain is 6/10 on VAS scale, worse with bending forward and prolonged sitting.
              Patient has tried over-the-counter pain medication with minimal relief.
            </p>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="objective">
        <Card>
          <CardHeader>
            <CardTitle>Objective</CardTitle>
            <CardDescription>Clinical findings and measurements</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm">
              <strong>ROM:</strong> Lumbar flexion 45° (limited), extension 20°
            </p>
            <p className="text-sm">
              <strong>Special Tests:</strong> Positive straight leg raise test on right at 40°
            </p>
            <p className="text-sm">
              <strong>Palpation:</strong> Muscle spasm palpable in lumbar paraspinals, tender to touch
            </p>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="assessment">
        <Card>
          <CardHeader>
            <CardTitle>Assessment</CardTitle>
            <CardDescription>Clinical impression and diagnosis</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              Acute lumbar strain with muscle spasm (M54.5). Patient is showing appropriate
              response to treatment with gradual improvement in ROM and pain levels compared
              to initial evaluation. Prognosis is good with continued therapy.
            </p>
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="plan">
        <Card>
          <CardHeader>
            <CardTitle>Plan</CardTitle>
            <CardDescription>Treatment plan and follow-up</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm">
              <strong>Frequency:</strong> Continue PT 2x/week for 4 weeks
            </p>
            <p className="text-sm">
              <strong>Interventions:</strong> Manual therapy, therapeutic exercises, modalities
            </p>
            <p className="text-sm">
              <strong>Home Exercise Program:</strong> Pelvic tilts, bridges, gentle stretching
            </p>
            <p className="text-sm">
              <strong>Follow-up:</strong> Return in 1 week for reassessment
            </p>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  ),
};
