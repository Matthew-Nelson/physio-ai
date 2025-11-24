import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Skip middleware for API routes and static files
  if (
    request.nextUrl.pathname.startsWith('/api/') ||
    request.nextUrl.pathname.startsWith('/_next/') ||
    request.nextUrl.pathname.startsWith('/favicon.ico')
  ) {
    return NextResponse.next();
  }

  // Get client IP (handle proxies properly)
  const forwardedFor = request.headers.get('x-forwarded-for');
  const ip = forwardedFor ? forwardedFor.split(',')[0].trim() : request.ip || 'unknown';

  // List of allowed IP addresses
  const allowedIPs = (process.env.ALLOWED_IPS || '').split(',').map(ip => ip.trim());

  // Allow all traffic in development
  if (process.env.NODE_ENV === 'development') {
    return NextResponse.next();
  }

  // Block if IP not in allowlist
  if (allowedIPs.length > 0 && !allowedIPs.includes(ip)) {
    return new NextResponse(
      `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Access Restricted - Physio AI</title>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body {
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 100vh;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: #1f2937;
        padding: 1rem;
      }
      .card {
        background: white;
        border-radius: 16px;
        box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
        max-width: 500px;
        width: 100%;
        padding: 3rem 2rem;
        text-align: center;
      }
      .icon {
        font-size: 4rem;
        margin-bottom: 1.5rem;
        animation: pulse 2s ease-in-out infinite;
      }
      @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
      }
      h1 {
        font-size: 1.875rem;
        font-weight: 700;
        color: #111827;
        margin-bottom: 1rem;
      }
      .message {
        color: #6b7280;
        font-size: 1.125rem;
        margin-bottom: 2rem;
        line-height: 1.75;
      }
      .info-box {
        background: #f3f4f6;
        border-left: 4px solid #667eea;
        padding: 1rem;
        border-radius: 8px;
        margin-bottom: 1.5rem;
        text-align: left;
      }
      .info-box h2 {
        font-size: 0.875rem;
        font-weight: 600;
        color: #374151;
        margin-bottom: 0.5rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }
      .info-box p {
        font-size: 0.875rem;
        color: #6b7280;
        font-family: 'Courier New', monospace;
      }
      .contact {
        margin-top: 2rem;
        padding-top: 2rem;
        border-top: 1px solid #e5e7eb;
      }
      .contact p {
        color: #6b7280;
        font-size: 0.875rem;
        margin-bottom: 0.75rem;
      }
      .contact a {
        color: #667eea;
        text-decoration: none;
        font-weight: 600;
        transition: color 0.2s;
      }
      .contact a:hover {
        color: #764ba2;
        text-decoration: underline;
      }
      .badge {
        display: inline-block;
        background: #fef3c7;
        color: #92400e;
        padding: 0.25rem 0.75rem;
        border-radius: 9999px;
        font-size: 0.75rem;
        font-weight: 600;
        margin-top: 1rem;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <div class="icon">🔒</div>
      <h1>Access Restricted</h1>
      <p class="message">
        Physio AI is currently in private beta testing.
        Access is limited to authorized healthcare providers.
      </p>

      <div class="info-box">
        <h2>Your Information</h2>
        <p>IP Address: ${ip}</p>
        <p>Status: Not authorized</p>
      </div>

      <div class="contact">
        <p>Need access to this application?</p>
        <p>Contact your system administrator or email us at:</p>
        <a href="mailto:support@physio-ai.com">support@physio-ai.com</a>
      </div>

      <div class="badge">HIPAA Compliant Platform</div>
    </div>
  </body>
</html>`,
      {
        status: 403,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
        }
      }
    );
  }

  return NextResponse.next();
}
