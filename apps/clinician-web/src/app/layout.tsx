import './global.css';
import { AuthProvider } from '../contexts/AuthContext';
import { GraphQLProvider } from '../lib/apollo-client';
import { ErrorBoundary } from '../components/error/ErrorBoundary';
import { CommandPaletteProvider } from '../components/command-palette';
import { Toaster } from '@physio-ai/ui';

export const metadata = {
  title: 'PhysioAI - HIPAA-Compliant Clinical Platform',
  description: 'Advanced Range of Motion analysis and patient management platform',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <ErrorBoundary>
          <GraphQLProvider>
            <AuthProvider>
              <CommandPaletteProvider>
                {children}
              </CommandPaletteProvider>
              <Toaster />
            </AuthProvider>
          </GraphQLProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
