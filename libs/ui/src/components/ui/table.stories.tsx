import type { Meta, StoryObj } from '@storybook/react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from './table.js';
import { Badge } from './badge.js';

const meta = {
  title: 'UI/Table',
  component: Table,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
} satisfies Meta<typeof Table>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default table
export const Default: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Name</TableHead>
          <TableHead>Email</TableHead>
          <TableHead>Role</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>John Doe</TableCell>
          <TableCell>john@example.com</TableCell>
          <TableCell>Admin</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>Jane Smith</TableCell>
          <TableCell>jane@example.com</TableCell>
          <TableCell>User</TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};

// Clinical use case - Patient list
export const PatientList: Story = {
  render: () => (
    <div className="w-[900px]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Patient Name</TableHead>
            <TableHead>MRN</TableHead>
            <TableHead>DOB</TableHead>
            <TableHead>Diagnosis</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Next Appointment</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">John Doe</TableCell>
            <TableCell>12345</TableCell>
            <TableCell>01/15/1980</TableCell>
            <TableCell>M54.5 - Low back pain</TableCell>
            <TableCell>
              <Badge variant="default" className="bg-green-600">Active</Badge>
            </TableCell>
            <TableCell>Nov 24, 2025</TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Jane Smith</TableCell>
            <TableCell>67890</TableCell>
            <TableCell>03/22/1992</TableCell>
            <TableCell>M75.10 - Rotator cuff syndrome</TableCell>
            <TableCell>
              <Badge variant="secondary" className="bg-yellow-600">Pending</Badge>
            </TableCell>
            <TableCell>Nov 25, 2025</TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Robert Johnson</TableCell>
            <TableCell>11223</TableCell>
            <TableCell>07/08/1975</TableCell>
            <TableCell>M17.1 - Osteoarthritis of knee</TableCell>
            <TableCell>
              <Badge variant="outline" className="border-green-600 text-green-600">
                Discharged
              </Badge>
            </TableCell>
            <TableCell>-</TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Sarah Williams</TableCell>
            <TableCell>44556</TableCell>
            <TableCell>11/30/1988</TableCell>
            <TableCell>M2551 - Pain in shoulder</TableCell>
            <TableCell>
              <Badge variant="default" className="bg-green-600">Active</Badge>
            </TableCell>
            <TableCell>Nov 26, 2025</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  ),
};

// Clinical use case - Appointment schedule
export const AppointmentSchedule: Story = {
  render: () => (
    <div className="w-[800px]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Time</TableHead>
            <TableHead>Patient</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Clinician</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">9:00 AM</TableCell>
            <TableCell>John Doe</TableCell>
            <TableCell>
              <Badge className="bg-blue-600">Initial Eval</Badge>
            </TableCell>
            <TableCell>Dr. Smith</TableCell>
            <TableCell>
              <Badge variant="default" className="bg-green-600">Confirmed</Badge>
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">10:00 AM</TableCell>
            <TableCell>Jane Smith</TableCell>
            <TableCell>
              <Badge variant="default">Follow-up</Badge>
            </TableCell>
            <TableCell>Dr. Smith</TableCell>
            <TableCell>
              <Badge variant="default" className="bg-green-600">Confirmed</Badge>
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">11:00 AM</TableCell>
            <TableCell>Robert Johnson</TableCell>
            <TableCell>
              <Badge variant="secondary">Re-eval</Badge>
            </TableCell>
            <TableCell>Dr. Johnson</TableCell>
            <TableCell>
              <Badge variant="secondary" className="bg-yellow-600">Pending</Badge>
            </TableCell>
          </TableRow>
          <TableRow className="bg-muted/50">
            <TableCell className="font-medium">12:00 PM</TableCell>
            <TableCell colSpan={4} className="text-center italic">Lunch Break</TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">1:00 PM</TableCell>
            <TableCell>Sarah Williams</TableCell>
            <TableCell>
              <Badge variant="default">Follow-up</Badge>
            </TableCell>
            <TableCell>Dr. Smith</TableCell>
            <TableCell>
              <Badge variant="default" className="bg-green-600">Confirmed</Badge>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  ),
};

// Clinical use case - Medication list
export const MedicationList: Story = {
  render: () => (
    <div className="w-[800px]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Medication</TableHead>
            <TableHead>Dosage</TableHead>
            <TableHead>Frequency</TableHead>
            <TableHead>Start Date</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className="font-medium">Ibuprofen</TableCell>
            <TableCell>400mg</TableCell>
            <TableCell>Every 6 hours as needed</TableCell>
            <TableCell>Nov 10, 2025</TableCell>
            <TableCell>
              <Badge className="bg-green-600">Active</Badge>
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Cyclobenzaprine</TableCell>
            <TableCell>10mg</TableCell>
            <TableCell>Once daily at bedtime</TableCell>
            <TableCell>Nov 10, 2025</TableCell>
            <TableCell>
              <Badge className="bg-green-600">Active</Badge>
            </TableCell>
          </TableRow>
          <TableRow>
            <TableCell className="font-medium">Amoxicillin</TableCell>
            <TableCell>500mg</TableCell>
            <TableCell>Three times daily</TableCell>
            <TableCell>Oct 20, 2025</TableCell>
            <TableCell>
              <Badge variant="outline">Discontinued</Badge>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  ),
};

// Clinical use case - ROM measurements
export const ROMMeasurements: Story = {
  render: () => (
    <div className="w-[700px]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Joint</TableHead>
            <TableHead>Movement</TableHead>
            <TableHead>Measurement</TableHead>
            <TableHead>Normal Range</TableHead>
            <TableHead>% of Normal</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>Nov 17, 2025</TableCell>
            <TableCell className="font-medium">Lumbar Spine</TableCell>
            <TableCell>Flexion</TableCell>
            <TableCell className="font-semibold">45°</TableCell>
            <TableCell className="text-muted-foreground">40-60°</TableCell>
            <TableCell className="text-green-600">75%</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Nov 17, 2025</TableCell>
            <TableCell className="font-medium">Lumbar Spine</TableCell>
            <TableCell>Extension</TableCell>
            <TableCell className="font-semibold">20°</TableCell>
            <TableCell className="text-muted-foreground">20-35°</TableCell>
            <TableCell className="text-yellow-600">57%</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Nov 10, 2025</TableCell>
            <TableCell className="font-medium">Lumbar Spine</TableCell>
            <TableCell>Flexion</TableCell>
            <TableCell className="font-semibold">35°</TableCell>
            <TableCell className="text-muted-foreground">40-60°</TableCell>
            <TableCell className="text-red-600">58%</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Nov 10, 2025</TableCell>
            <TableCell className="font-medium">Lumbar Spine</TableCell>
            <TableCell>Extension</TableCell>
            <TableCell className="font-semibold">15°</TableCell>
            <TableCell className="text-muted-foreground">20-35°</TableCell>
            <TableCell className="text-red-600">43%</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  ),
};

// With alternating rows
export const AlternatingRows: Story = {
  render: () => (
    <div className="w-[600px]">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Invoice</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Amount</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {['INV001', 'INV002', 'INV003', 'INV004', 'INV005'].map((invoice, i) => (
            <TableRow key={invoice} className={i % 2 === 0 ? '' : 'bg-muted/50'}>
              <TableCell className="font-medium">{invoice}</TableCell>
              <TableCell>Paid</TableCell>
              <TableCell>$250.00</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  ),
};
