import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { Progress } from './progress.js';

const meta = {
  title: 'UI/Progress',
  component: Progress,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  argTypes: {
    value: {
      control: { type: 'range', min: 0, max: 100, step: 1 },
      description: 'Progress value (0-100)',
    },
  },
} satisfies Meta<typeof Progress>;

export default meta;
type Story = StoryObj<typeof meta>;

// Default progress
export const Default: Story = {
  args: {
    value: 33,
  },
  render: (args) => (
    <div className="w-[400px] space-y-2">
      <Progress {...args} />
    </div>
  ),
};

// Different progress values
export const Values: Story = {
  render: () => (
    <div className="w-[400px] space-y-4">
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span>0%</span>
        </div>
        <Progress value={0} />
      </div>
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span>25%</span>
        </div>
        <Progress value={25} />
      </div>
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span>50%</span>
        </div>
        <Progress value={50} />
      </div>
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span>75%</span>
        </div>
        <Progress value={75} />
      </div>
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span>100%</span>
        </div>
        <Progress value={100} />
      </div>
    </div>
  ),
};

// Different sizes
export const Sizes: Story = {
  render: () => (
    <div className="w-[400px] space-y-6">
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">Small (h-2)</p>
        <Progress value={60} className="h-2" />
      </div>
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">Default (h-4)</p>
        <Progress value={60} className="h-4" />
      </div>
      <div className="space-y-2">
        <p className="text-sm text-muted-foreground">Large (h-6)</p>
        <Progress value={60} className="h-6" />
      </div>
    </div>
  ),
};

// Animated progress
export const Animated: Story = {
  render: () => {
    const [progress, setProgress] = React.useState(0);

    React.useEffect(() => {
      const timer = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            return 0;
          }
          return prev + 10;
        });
      }, 500);

      return () => clearInterval(timer);
    }, []);

    return (
      <div className="w-[400px] space-y-2">
        <div className="flex justify-between text-sm">
          <span>Loading...</span>
          <span className="text-muted-foreground">{progress}%</span>
        </div>
        <Progress value={progress} />
      </div>
    );
  },
};

// Clinical - Goal Progress
export const GoalProgress: Story = {
  render: () => (
    <div className="w-[500px] space-y-6 p-6 bg-card rounded-lg border">
      <div>
        <h3 className="text-lg font-semibold mb-4">Treatment Goals</h3>
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Shoulder Flexion ROM</span>
              <span className="text-muted-foreground">145° / 180°</span>
            </div>
            <Progress value={80} />
            <p className="text-xs text-muted-foreground">Target: 180° by end of treatment</p>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Pain Level Reduction</span>
              <span className="text-muted-foreground">3 / 0 (VAS)</span>
            </div>
            <Progress value={70} />
            <p className="text-xs text-muted-foreground">
              Target: Pain-free by 8 weeks (Currently week 5)
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-medium">Functional Independence</span>
              <span className="text-muted-foreground">4 / 5 (FIM)</span>
            </div>
            <Progress value={90} />
            <p className="text-xs text-muted-foreground">Target: Independent ADLs</p>
          </div>
        </div>
      </div>
    </div>
  ),
};

// Clinical - File Upload
export const FileUpload: Story = {
  render: () => {
    const [progress, setProgress] = React.useState(0);
    const [status, setStatus] = React.useState<'idle' | 'uploading' | 'complete'>('idle');

    const handleUpload = () => {
      setStatus('uploading');
      setProgress(0);

      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 100) {
            clearInterval(interval);
            setStatus('complete');
            return 100;
          }
          return prev + 10;
        });
      }, 300);
    };

    return (
      <div className="w-[500px] space-y-4 p-6 bg-card rounded-lg border">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">Upload Patient Documents</h3>
          <p className="text-sm text-muted-foreground">
            Upload medical records, imaging, or clinical notes (Max 50MB)
          </p>
        </div>

        {status === 'idle' && (
          <button
            onClick={handleUpload}
            className="w-full py-2 px-4 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            Start Upload
          </button>
        )}

        {status === 'uploading' && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Uploading: MRI_Shoulder_2025-11-12.dcm</span>
              <span className="text-muted-foreground">{progress}%</span>
            </div>
            <Progress value={progress} />
            <p className="text-xs text-muted-foreground">
              Encrypting and uploading to HIPAA-compliant storage...
            </p>
          </div>
        )}

        {status === 'complete' && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-green-600">
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
              <span>Upload complete</span>
            </div>
            <Progress value={100} />
          </div>
        )}
      </div>
    );
  },
};

// Clinical - Multi-step Form
export const MultiStepForm: Story = {
  render: () => {
    const [currentStep, setCurrentStep] = React.useState(1);
    const totalSteps = 4;
    const progress = (currentStep / totalSteps) * 100;

    const steps = [
      { number: 1, title: 'Patient Demographics', status: currentStep > 1 ? 'complete' : 'current' },
      { number: 2, title: 'Medical History', status: currentStep > 2 ? 'complete' : currentStep === 2 ? 'current' : 'pending' },
      { number: 3, title: 'Chief Complaint', status: currentStep > 3 ? 'complete' : currentStep === 3 ? 'current' : 'pending' },
      { number: 4, title: 'Insurance & Consent', status: currentStep === 4 ? 'current' : 'pending' },
    ];

    return (
      <div className="w-[600px] space-y-6 p-6 bg-card rounded-lg border">
        <div>
          <h3 className="text-lg font-semibold mb-2">New Patient Intake</h3>
          <p className="text-sm text-muted-foreground">
            Step {currentStep} of {totalSteps}
          </p>
        </div>

        <Progress value={progress} className="h-2" />

        <div className="space-y-2">
          {steps.map((step) => (
            <div
              key={step.number}
              className="flex items-center gap-3 text-sm"
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${
                  step.status === 'complete'
                    ? 'bg-primary text-primary-foreground'
                    : step.status === 'current'
                    ? 'bg-primary/20 text-primary border-2 border-primary'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {step.status === 'complete' ? '✓' : step.number}
              </div>
              <span
                className={
                  step.status === 'complete' || step.status === 'current'
                    ? 'font-medium'
                    : 'text-muted-foreground'
                }
              >
                {step.title}
              </span>
            </div>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
            disabled={currentStep === 1}
            className="px-4 py-2 border rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <button
            onClick={() => setCurrentStep(Math.min(totalSteps, currentStep + 1))}
            disabled={currentStep === totalSteps}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {currentStep === totalSteps ? 'Complete' : 'Next'}
          </button>
        </div>
      </div>
    );
  },
};

// Clinical - Treatment Plan Progress
export const TreatmentProgress: Story = {
  render: () => (
    <div className="w-[500px] space-y-6 p-6 bg-card rounded-lg border">
      <div>
        <h3 className="text-lg font-semibold mb-1">Treatment Plan Progress</h3>
        <p className="text-sm text-muted-foreground">John Smith - Rotator Cuff Repair</p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Sessions Completed</span>
            <span className="text-muted-foreground">12 / 18 sessions</span>
          </div>
          <Progress value={67} />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Home Exercise Compliance</span>
            <span className="text-muted-foreground">85%</span>
          </div>
          <Progress value={85} />
          <p className="text-xs text-muted-foreground">
            Patient logged 17 out of 20 prescribed home exercise sessions
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Goals Achieved</span>
            <span className="text-muted-foreground">3 / 5 goals</span>
          </div>
          <Progress value={60} />
        </div>

        <div className="pt-2 border-t">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-semibold">Overall Treatment Progress</span>
              <span className="text-muted-foreground font-semibold">71%</span>
            </div>
            <Progress value={71} className="h-3" />
            <p className="text-xs text-muted-foreground">
              Expected completion: January 15, 2026
            </p>
          </div>
        </div>
      </div>
    </div>
  ),
};

// Clinical - Assessment Scores
export const AssessmentScores: Story = {
  render: () => (
    <div className="w-[500px] space-y-6 p-6 bg-card rounded-lg border">
      <div>
        <h3 className="text-lg font-semibold mb-1">Outcome Measures</h3>
        <p className="text-sm text-muted-foreground">Baseline vs Current</p>
      </div>

      <div className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">QuickDASH Score</span>
            <span className="text-muted-foreground">22 / 100 (Lower is better)</span>
          </div>
          <Progress value={78} className="[&>div]:bg-green-600" />
          <p className="text-xs text-muted-foreground">
            Baseline: 54 → Current: 22 (59% improvement)
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Lower Extremity Functional Scale</span>
            <span className="text-muted-foreground">64 / 80</span>
          </div>
          <Progress value={80} className="[&>div]:bg-green-600" />
          <p className="text-xs text-muted-foreground">
            Baseline: 38 → Current: 64 (68% improvement)
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">Numeric Pain Rating Scale</span>
            <span className="text-muted-foreground">2 / 10 (Lower is better)</span>
          </div>
          <Progress value={80} className="[&>div]:bg-green-600" />
          <p className="text-xs text-muted-foreground">
            Baseline: 8 → Current: 2 (75% improvement)
          </p>
        </div>
      </div>
    </div>
  ),
};
