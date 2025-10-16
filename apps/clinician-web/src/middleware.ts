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

  // Get client IP
  const ip = request.ip || request.headers.get('x-forwarded-for') || 'unknown';

  // List of allowed IP addresses
  const allowedIPs = (process.env.ALLOWED_IPS || '').split(',').map(ip => ip.trim());

  // Allow localhost in development
  if (process.env.NODE_ENV === 'development') {
    return NextResponse.next();
  }

  if (allowedIPs.length > 0 && !allowedIPs.includes(ip)) {
    return new NextResponse(
      `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Access Restricted</title>
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <style>
            body {
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
              display: flex;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              margin: 0;
              background: #f3f4f6;
              color: #374151;
            }
            .container { max-width: 500px; padding: 2rem; text-align: center; }
            h1 { color: #dc2626; margin-bottom: 1rem; }
          </style>
        </head>
        <body>
          <div class="container">
            <h1>🔒 Access Restricted</h1>
            <p>This application is currently in private beta.</p>
            <p><small>Your IP: ${ip}</small></p>
          </div>
        </body>
      </html>
      `,
      { status: 403 }
    );
  }

  return NextResponse.next();
}
