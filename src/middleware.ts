import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyToken } from '@/lib/auth';
import { rateLimitMiddleware, loginRateLimiter } from '@/lib/rate-limit';

// ─── Configuration ────────────────────────────────────────────────────

/**
 * Public routes — no JWT required.
 * Each entry is either:
 *   - a full pathname (exact match)
 *   - an object with pathname + method(s)
 */
interface PublicRoute {
  pathname: string;
  methods?: string[];
}

const PUBLIC_ROUTES: PublicRoute[] = [
  { pathname: '/api/mova/auth', methods: ['POST'] },
  { pathname: '/api/mova/auth/login', methods: ['POST'] },
  { pathname: '/api/mova/auth/register', methods: ['POST'] },
  { pathname: '/api/mova/fare', methods: ['GET', 'POST'] },
  { pathname: '/api/mova/zones', methods: ['GET'] },
  { pathname: '/api/mova/health', methods: ['GET'] },
];

/**
 * Admin-only routes — require role='admin' in JWT.
 */
interface AdminRoute {
  pathname: string;
  methods?: string[];
}

const ADMIN_ROUTES: AdminRoute[] = [
  { pathname: '/api/mova/analytics' },
  { pathname: '/api/mova/incidents', methods: ['POST'] },
  { pathname: '/api/mova/admin/monitoring', methods: ['GET'] },
];

function isPublicRoute(pathname: string, method: string): boolean {
  return PUBLIC_ROUTES.some(
    (r) =>
      r.pathname === pathname && (!r.methods || r.methods.includes(method))
  );
}

function isAdminRoute(pathname: string, method: string): boolean {
  return ADMIN_ROUTES.some(
    (r) =>
      r.pathname === pathname && (!r.methods || r.methods.includes(method))
  );
}

// ─── Middleware Matcher ───────────────────────────────────────────────

export const config = {
  matcher: ['/api/mova/:path*'],
};

// ─── Middleware Handler ───────────────────────────────────────────────

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const method = request.method;

  const isLoginPost =
    (pathname === '/api/mova/auth/login' && method === 'POST') ||
    (pathname === '/api/mova/auth' && method === 'POST');

  // ── 1. Rate limiting ──────────────────────────────────────────
  // Skip general rate limiting for login routes (they have their own stricter limiter)
  if (!isLoginPost) {
    const rateLimitResponse = rateLimitMiddleware(request);
    if (rateLimitResponse) {
      return rateLimitResponse;
    }
  }

  // ── 2. Login routes — apply stricter rate limit, skip auth ───
  if (isLoginPost) {
    const loginLimited = loginRateLimiter(request);
    if (loginLimited) {
      return loginLimited;
    }
    // Public route — pass through (no auth required)
    return NextResponse.next();
  }

  // ── 3. Public routes — skip auth ──────────────────────────────
  if (isPublicRoute(pathname, method)) {
    return NextResponse.next();
  }

  // ── 4. JWT Authentication ────────────────────────────────────
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json(
      { success: false, error: 'Authentification requise. Token manquant.' },
      { status: 401 }
    );
  }

  const token = authHeader.substring(7); // remove "Bearer "
  const payload = await verifyToken(token);

  if (!payload) {
    return NextResponse.json(
      { success: false, error: 'Token invalide ou expiré.' },
      { status: 401 }
    );
  }

  // ── 5. Admin route authorization ──────────────────────────────
  if (isAdminRoute(pathname, method)) {
    if (payload.role !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Accès refusé. Droits administrateur requis.' },
        { status: 403 }
      );
    }
  }

  // ── 6. Forward user identity via request headers ──────────────
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-user-id', payload.userId);
  requestHeaders.set('x-user-role', payload.role);
  requestHeaders.set('x-user-email', payload.email || '');

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}
