import './global.css';
import { AuthProvider } from '../contexts/AuthContext';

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
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
