import { NextRequest, NextResponse } from 'next/server'
import { jwtVerify } from 'jose'

// ─── JWT Secret ───────────────────────────────────────────────────────────────

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'mova-guinea-2024-conakry-super-secret-jwt-key-x9k2m'
)

// ─── Rate Limiting ────────────────────────────────────────────────────────────

const rateLimitMap = new Map<string, { count: number; lastReset: number }>()

const RATE_LIMIT_WINDOW = 60 * 1000 // 1 minute
const RATE_LIMIT_MAX = 100 // requests per window for general
const API_RATE_LIMIT = 30 // requests per window for API
const AUTH_RATE_LIMIT = 5 // requests per window for auth endpoints

function checkRateLimit(ip: string, max: number): boolean {
  const now = Date.now()
  const entry = rateLimitMap.get(ip)

  if (!entry || now - entry.lastReset > RATE_LIMIT_WINDOW) {
    rateLimitMap.set(ip, { count: 1, lastReset: now })
    return true
  }

  if (entry.count >= max) return false
  entry.count++
  return true
}

// ─── Public Routes (no auth required) ────────────────────────────────────────

const PUBLIC_PATHS = [
  'auth/login',
  'auth/register',
  'auth/demo',
  'auth/otp',
  'auth/otp/verify',
  'fare',
  'zones',
  'health',
  'beta',
  'assistant',
  'loyalty',
  'promotions',
  'referrals/leaderboard',
  'notifications/subscribe',
  'notifications/push',
]

function isPublicRoute(pathname: string, method?: string): boolean {
  // Extract the path after /api/mova/
  const movaPath = pathname.replace(/^\/api\/mova\//, '')

  // marketplace GET is public (POST/DELETE/PATCH require auth)
  if (movaPath === 'marketplace' || movaPath.startsWith('marketplace?')) {
    return true
  }
  if (movaPath.startsWith('marketplace/') && method === 'GET') {
    return true
  }

  // promotions GET is public (promotions POST is not)
  if (movaPath === 'promotions' || movaPath.startsWith('promotions?')) {
    return true
  }

  // notifications/subscribe and notifications/push are public
  if (movaPath.startsWith('notifications/subscribe') || movaPath.startsWith('notifications/push')) {
    return true
  }

  return PUBLIC_PATHS.some((p) => movaPath === p || movaPath.startsWith(p + '/'))
}

// ─── Admin Routes ─────────────────────────────────────────────────────────────

const ADMIN_PATHS = ['analytics', 'admin', 'incidents']

function isAdminRoute(pathname: string, method: string): boolean {
  const movaPath = pathname.replace(/^\/api\/mova\//, '')
  // incidents POST requires admin
  if (movaPath.startsWith('incidents') && method === 'POST') return true
  return ADMIN_PATHS.some((p) => movaPath === p || movaPath.startsWith(p + '/'))
}

// ─── Middleware ───────────────────────────────────────────────────────────────

export async function middleware(request: NextRequest) {
  const response = NextResponse.next()
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown'
  const pathname = request.nextUrl.pathname

  // Lazy cleanup of old entries (run every ~100 requests)
  if (rateLimitMap.size > 500) {
    const now = Date.now()
    for (const [key, value] of rateLimitMap.entries()) {
      if (now - value.lastReset > RATE_LIMIT_WINDOW * 2) {
        rateLimitMap.delete(key)
      }
    }
  }

  // 1. Rate Limiting
  let rateLimit = RATE_LIMIT_MAX
  if (pathname.startsWith('/api/mova/auth')) rateLimit = AUTH_RATE_LIMIT
  else if (pathname.startsWith('/api/')) rateLimit = API_RATE_LIMIT

  if (!checkRateLimit(ip, rateLimit)) {
    return new NextResponse('Trop de requetes. Reessayez plus tard.', {
      status: 429,
      headers: { 'Retry-After': '60' },
    })
  }

  // 2. Security Headers
  response.headers.set('X-Content-Type-Options', 'nosniff')
  response.headers.set('X-Frame-Options', 'DENY')
  response.headers.set('X-XSS-Protection', '1; mode=block')
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  response.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(self)'
  )
  response.headers.set('X-DNS-Prefetch-Control', 'on')

  // 3. CORS for API routes
  if (pathname.startsWith('/api/')) {
    response.headers.set('Access-Control-Allow-Origin', '*')
    response.headers.set(
      'Access-Control-Allow-Methods',
      'GET, POST, PUT, PATCH, DELETE, OPTIONS'
    )
    response.headers.set(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Request-ID'
    )
    response.headers.set('Access-Control-Max-Age', '86400')

    if (request.method === 'OPTIONS') {
      return new NextResponse(null, { status: 204, headers: response.headers })
    }
  }

  // 4. Cache-Control for static assets
  if (pathname.match(/\.(js|css|png|jpg|jpeg|svg|ico|woff2?)$/)) {
    response.headers.set(
      'Cache-Control',
      'public, max-age=31536000, immutable'
    )
  }

  // 5. Non-API, non-static pages: no-store
  if (
    !pathname.startsWith('/api/') &&
    !pathname.startsWith('/_next/') &&
    !pathname.startsWith('/icons/')
  ) {
    response.headers.set('Cache-Control', 'no-store')
  }

  // 6. JWT Authentication for /api/mova/* routes
  if (pathname.startsWith('/api/mova/')) {
    // Skip auth for public routes
    if (isPublicRoute(pathname, request.method)) {
      return response
    }

    // Verify Bearer token
    const authHeader = request.headers.get('authorization')
    if (!authHeader?.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: 'Token d\'authentification requis' },
        { status: 401 }
      )
    }

    const token = authHeader.substring(7).trim()
    try {
      const { payload } = await jwtVerify(token, JWT_SECRET)
      const userId = (payload as Record<string, unknown>).userId as string
      const role = (payload as Record<string, unknown>).role as string

      if (!userId || !role) {
        return NextResponse.json(
          { success: false, error: 'Token invalide' },
          { status: 401 }
        )
      }

      // Check admin routes
      if (isAdminRoute(pathname, request.method) && role !== 'admin') {
        return NextResponse.json(
          {
            success: false,
            error: 'Acces refuse. Droits administrateur requis.',
          },
          { status: 403 }
        )
      }

      // Forward auth info via headers for downstream handlers
      response.headers.set('x-user-id', userId)
      response.headers.set('x-user-role', role)
      response.headers.set('x-user-email', String(payload.email || ''))
    } catch {
      return NextResponse.json(
        { success: false, error: 'Token expire ou invalide' },
        { status: 401 }
      )
    }
  }

  return response
}

export const config = {
  matcher: ['/api/mova/:path*'],
}
