import type { Meta, StoryObj } from '@storybook/react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './dialog.js';
import { Button } from './button.js';
import { Input } from './input.js';
import { Label } from './label.js';

const meta = {
  title: 'UI/Dialog',
  component: Dialog,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Dialog>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default dialog
export const Default: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Open Dialog</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Dialog Title</DialogTitle>
          <DialogDescription>
            This is a dialog description. It provides context about what the dialog is for.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          Dialog content goes here.
        </div>
        <DialogFooter>
          <Button variant="outline">Cancel</Button>
          <Button>Confirm</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

// With form
export const WithForm: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Edit Profile</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Profile</DialogTitle>
          <DialogDescription>
            Make changes to your profile here. Click save when you're done.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">
              Name
            </Label>
            <Input id="name" defaultValue="John Doe" className="col-span-3" />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="email" className="text-right">
              Email
            </Label>
            <Input id="email" defaultValue="john@example.com" className="col-span-3" />
          </div>
        </div>
        <DialogFooter>
          <Button type="submit">Save changes</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

// Clinical use case - Create patient
export const CreatePatient: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Create New Patient</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create New Patient</DialogTitle>
          <DialogDescription>
            Enter patient demographics and contact information.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">First Name *</Label>
              <Input id="firstName" placeholder="John" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Last Name *</Label>
              <Input id="lastName" placeholder="Doe" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dob">Date of Birth *</Label>
              <Input id="dob" type="date" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="mrn">Medical Record Number</Label>
              <Input id="mrn" placeholder="Auto-generated" disabled />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input id="phone" type="tel" placeholder="(555) 123-4567" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="john.doe@example.com" />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline">Cancel</Button>
          <Button>Create Patient</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

// Clinical use case - Confirm delete
export const ConfirmDelete: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="destructive">Delete Patient</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirm Deletion</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete this patient record? This action cannot be undone.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <div className="p-4 bg-destructive/10 border border-destructive/20 rounded-md">
            <p className="text-sm font-semibold">Patient: John Doe</p>
            <p className="text-sm text-muted-foreground">MRN: 12345</p>
            <p className="text-sm text-muted-foreground">DOB: 01/15/1980</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline">Cancel</Button>
          <Button variant="destructive">Delete Patient</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

// Clinical use case - Schedule appointment
export const ScheduleAppointment: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Schedule Appointment</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Schedule Appointment</DialogTitle>
          <DialogDescription>
            Select date, time, and type for the appointment.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="patient">Patient</Label>
            <Input id="patient" defaultValue="John Doe (MRN: 12345)" disabled />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="time">Time</Label>
              <Input id="time" type="time" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="clinician">Clinician</Label>
            <Input id="clinician" placeholder="Dr. Smith" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Input id="notes" placeholder="Follow-up for lower back pain" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline">Cancel</Button>
          <Button>Schedule</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};

// Clinical use case - HIPAA consent
export const HIPAAConsent: Story = {
  render: () => (
    <Dialog>
      <DialogTrigger asChild>
        <Button>View HIPAA Consent</Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>HIPAA Privacy Notice</DialogTitle>
          <DialogDescription>
            Please review and acknowledge the HIPAA Privacy Notice.
          </DialogDescription>
        </DialogHeader>
        <div className="py-4 space-y-4">
          <div className="text-sm space-y-2">
            <h4 className="font-semibold">Notice of Privacy Practices</h4>
            <p>
              This notice describes how medical information about you may be used and disclosed
              and how you can get access to this information. Please review it carefully.
            </p>
          </div>
          <div className="text-sm space-y-2">
            <h4 className="font-semibold">How We May Use and Disclose Health Information</h4>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground">
              <li>For treatment purposes</li>
              <li>For payment purposes</li>
              <li>For healthcare operations</li>
              <li>As required by law</li>
            </ul>
          </div>
          <div className="text-sm space-y-2">
            <h4 className="font-semibold">Your Rights</h4>
            <ul className="list-disc list-inside space-y-1 text-muted-foreground">
              <li>Right to request restrictions</li>
              <li>Right to receive confidential communications</li>
              <li>Right to inspect and copy your health information</li>
              <li>Right to amend your health information</li>
            </ul>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline">Print</Button>
          <Button>I Acknowledge</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  ),
};
