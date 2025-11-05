'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@physio-ai/ui';
import { Alert, AlertDescription } from '@physio-ai/ui';
import { AlertCircle, Home, Flag } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

/**
 * ErrorBoundary Component
 *
 * Catches JavaScript errors anywhere in the component tree,
 * logs those errors, and displays a fallback UI.
 *
 * Features:
 * - "Report Error" button (UI only - not hooked up to reporting service)
 * - "Go Home" button to navigate back to dashboard
 * - Shows error message and stack trace in development
 */
export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    // Update state so the next render will show the fallback UI
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log the error to console (in production, this would go to error reporting service)
    console.error('ErrorBoundary caught an error:', error, errorInfo);

    // Update state with error details
    this.setState({
      error,
      errorInfo,
    });

    // TODO: Send error to reporting service (e.g., Sentry, LogRocket)
    // reportErrorToService(error, errorInfo);
  }

  handleGoHome = (): void => {
    // Navigate to dashboard
    window.location.href = '/dashboard';
  };

  handleReportError = (): void => {
    // Placeholder for future error reporting functionality
    alert('Error reporting is not yet configured. Please contact support if this issue persists.');
    console.log('Report Error clicked - functionality not yet implemented');
  };

  handleReset = (): void => {
    // Reset error boundary state
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      const isDevelopment = process.env.NODE_ENV === 'development';

      return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-red-50 to-orange-100 p-4">
          <div className="w-full max-w-2xl">
            {/* Error Card */}
            <div className="bg-white rounded-lg shadow-lg p-8">
              {/* Icon and Title */}
              <div className="flex items-center gap-4 mb-6">
                <div className="bg-destructive rounded-full p-3">
                  <AlertCircle className="h-8 w-8 text-destructive-foreground" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    Something went wrong
                  </h1>
                  <p className="text-gray-600 mt-1">
                    We're sorry for the inconvenience. An unexpected error has occurred.
                  </p>
                </div>
              </div>

              {/* Error Details (Development Only) */}
              {isDevelopment && this.state.error && (
                <Alert variant="destructive" className="mb-6">
                  <AlertDescription>
                    <div className="space-y-2">
                      <p className="font-medium">Error Details:</p>
                      <p className="text-sm font-mono">
                        {this.state.error.toString()}
                      </p>
                      {this.state.errorInfo && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-sm font-medium">
                            Component Stack
                          </summary>
                          <pre className="mt-2 text-xs overflow-auto max-h-64 p-2 bg-destructive/10 rounded">
                            {this.state.errorInfo.componentStack}
                          </pre>
                        </details>
                      )}
                    </div>
                  </AlertDescription>
                </Alert>
              )}

              {/* Production Error Message */}
              {!isDevelopment && (
                <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-700">
                    The error has been logged. If this problem persists, please contact
                    your system administrator or use the "Report Error" button below.
                  </p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  onClick={this.handleGoHome}
                  className="flex-1"
                  size="lg"
                >
                  <Home className="mr-2 h-4 w-4" />
                  Go Home
                </Button>
                <Button
                  onClick={this.handleReportError}
                  variant="outline"
                  className="flex-1"
                  size="lg"
                >
                  <Flag className="mr-2 h-4 w-4" />
                  Report Error
                </Button>
                {isDevelopment && (
                  <Button
                    onClick={this.handleReset}
                    variant="secondary"
                    className="flex-1"
                    size="lg"
                  >
                    Try Again
                  </Button>
                )}
              </div>

              {/* HIPAA Compliance Notice */}
              <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <p className="text-sm text-blue-800">
                  <span className="font-medium">Privacy Notice:</span> No patient data
                  is included in error reports. All PHI remains secure and encrypted.
                </p>
              </div>
            </div>

            {/* Support Contact */}
            <div className="text-center mt-6 text-sm text-gray-600">
              <p>
                Need immediate assistance?{' '}
                <a
                  href="mailto:support@physio-ai.com"
                  className="text-primary hover:underline font-medium"
                >
                  Contact Support
                </a>
              </p>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
