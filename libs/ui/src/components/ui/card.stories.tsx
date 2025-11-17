import type { Meta, StoryObj } from '@storybook/react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from './card.js';
import { Button } from './button.js';

const meta = {
  title: 'UI/Card',
  component: Card,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

// Basic card
export const Default: Story = {
  render: () => (
    <Card className="w-[350px]">
      <CardHeader>
        <CardTitle>Card Title</CardTitle>
        <CardDescription>Card description goes here</CardDescription>
      </CardHeader>
      <CardContent>
        <p>Card content</p>
      </CardContent>
    </Card>
  ),
};

// Card with footer
export const WithFooter: Story = {
  render: () => (
    <Card className="w-[350px]">
      <CardHeader>
        <CardTitle>Create Account</CardTitle>
        <CardDescription>Enter your information to get started</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          By creating an account, you agree to our terms and conditions.
        </p>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button variant="outline">Cancel</Button>
        <Button>Create</Button>
      </CardFooter>
    </Card>
  ),
};

// Patient card example (clinical use case)
export const PatientCard: Story = {
  render: () => (
    <Card className="w-[400px]">
      <CardHeader>
        <CardTitle>John Doe</CardTitle>
        <CardDescription>Patient ID: 12345 • DOB: 01/15/1980</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Last Visit:</span>
            <span>Nov 10, 2025</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Next Appointment:</span>
            <span>Nov 24, 2025</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Active Cases:</span>
            <span>2</span>
          </div>
        </div>
      </CardContent>
      <CardFooter>
        <Button className="w-full">View Details</Button>
      </CardFooter>
    </Card>
  ),
};

// Multiple cards
export const MultipleCards: Story = {
  render: () => (
    <div className="flex gap-4">
      <Card className="w-[250px]">
        <CardHeader>
          <CardTitle>Total Patients</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold">142</div>
          <p className="text-xs text-muted-foreground mt-2">+12% from last month</p>
        </CardContent>
      </Card>

      <Card className="w-[250px]">
        <CardHeader>
          <CardTitle>Active Cases</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-3xl font-bold">38</div>
          <p className="text-xs text-muted-foreground mt-2">+5 new this week</p>
        </CardContent>
      </Card>
    </div>
  ),
};
