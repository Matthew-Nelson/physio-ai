import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Skip middleware for API routes and static files
  if (
    request.nextUrl.pathname.startsWith('/api/') ||
    request.nextUrl.pathname.startsWith('/_next/') ||
    request.nextUrl.pathname.startsWith('/favicon.ico') ||
    request.nextUrl.pathname === '/gate'
  ) {
    return NextResponse.next();
  }

  // Check if user has access
  const hasAccess = request.cookies.get('physio-access')?.value === process.env.ACCESS_TOKEN;

  if (!hasAccess) {
    // Redirect to gate page
    const gateUrl = new URL('/gate', request.url);
    return NextResponse.redirect(gateUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico|gate).*)',
  ],
};
