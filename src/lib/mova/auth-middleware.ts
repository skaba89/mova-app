import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * Authentication result from validateRequest
 */
interface AuthResult {
  success: true;
  user: {
    id: string;
    name: string;
    email: string;
    phone: string;
    role: string;
    avatar?: string | null;
    isOnline: boolean;
    rating: number;
    zone?: string | null;
  };
}

interface AuthError {
  success: false;
  response: NextResponse;
}

type AuthValidation = AuthResult | AuthError;

/**
 * Validates an authenticated request by checking for a userId in:
 * 1. Authorization header as Bearer token (demo: just the userId)
 * 2. Query parameter ?userId=xxx (for simpler client calls)
 * 3. Request body field userId (for POST/PUT/PATCH)
 * 
 * For MOVA's demo phase, authentication is simplified:
 * - Any valid userId from the database is accepted
 * - In production, this would validate JWT tokens
 * 
 * @param request - The incoming Next.js request
 * @param allowedRoles - Optional array of roles that are allowed (e.g., ['admin', 'driver'])
 * @returns AuthResult if valid, AuthError with a NextResponse to return if invalid
 */
export async function validateRequest(
  request: NextRequest,
  allowedRoles?: string[]
): Promise<AuthValidation> {
  try {
    // Extract userId from multiple sources (priority order)
    let userId: string | null = null;

    // 1. Authorization header: "Bearer <userId>"
    const authHeader = request.headers.get('authorization');
    if (authHeader?.startsWith('Bearer ')) {
      userId = authHeader.substring(7).trim();
    }

    // 2. Query parameter: ?userId=xxx
    if (!userId) {
      const { searchParams } = new URL(request.url);
      userId = searchParams.get('userId');
    }

    // 3. Request body: { userId: xxx } — only for non-GET requests
    if (!userId && request.method !== 'GET') {
      try {
        const contentType = request.headers.get('content-type');
        if (contentType?.includes('application/json')) {
          // Clone the request since body can only be read once
          const body = await request.clone().json();
          if (body?.userId) {
            userId = String(body.userId);
          }
        }
      } catch {
        // Body parsing failed, continue without userId
      }
    }

    if (!userId) {
      return {
        success: false,
        response: NextResponse.json(
          { success: false, error: 'Authentification requise. Fournissez un userId.' },
          { status: 401 }
        ),
      };
    }

    // Look up user in database
    const user = await db.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        avatar: true,
        isOnline: true,
        rating: true,
        zone: true,
      },
    });

    if (!user) {
      return {
        success: false,
        response: NextResponse.json(
          { success: false, error: 'Utilisateur non trouvé' },
          { status: 401 }
        ),
      };
    }

    // Check role-based access
    if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
      return {
        success: false,
        response: NextResponse.json(
          {
            success: false,
            error: `Accès refusé. Rôle requis: ${allowedRoles.join(', ')}. Votre rôle: ${user.role}`,
          },
          { status: 403 }
        ),
      };
    }

    return { success: true, user };
  } catch {
    return {
      success: false,
      response: NextResponse.json(
        { success: false, error: 'Erreur lors de la validation de l\'authentification' },
        { status: 500 }
      ),
    };
  }
}

/**
 * Helper to require admin role on a route
 */
export async function requireAdmin(request: NextRequest): Promise<AuthValidation> {
  return validateRequest(request, ['admin']);
}

/**
 * Helper to require driver role on a route
 */
export async function requireDriver(request: NextRequest): Promise<AuthValidation> {
  return validateRequest(request, ['driver']);
}

/**
 * Helper to require passenger or driver role on a route
 */
export async function requirePassengerOrDriver(request: NextRequest): Promise<AuthValidation> {
  return validateRequest(request, ['passenger', 'driver']);
}
