/**
 * MOVA Tracking Service — Socket.IO JWT Authentication
 * ======================================================
 * Verifies JWT tokens sent via socket handshake auth.
 * Uses the same jose library and JWT_SECRET as the main Next.js app.
 *
 * DEMO_MODE bypass:
 * - When DEMO_MODE=true and no token is provided, connections are allowed
 *   with a synthetic identity based on the claimed role.
 */

import * as jose from 'jose'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AuthPayload {
  userId: string
  role: 'passenger' | 'driver' | 'admin'
  phone?: string
  name?: string
}

// ─── JWT Secret ───────────────────────────────────────────────────────────────

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET
  if (!secret || secret.length < 32) {
    throw new Error(
      'JWT_SECRET not defined or too short (minimum 32 characters). ' +
      'Set JWT_SECRET in your environment.'
    )
  }
  return new TextEncoder().encode(secret)
}

// ─── Token Verification ───────────────────────────────────────────────────────

/**
 * Verify a JWT token and extract the auth payload.
 *
 * Uses jose.jwtVerify with HS256 algorithm (same as the main app).
 * Extracts userId, role, phone, and email from the JWT payload.
 *
 * @param token - The raw JWT string (without "Bearer " prefix)
 * @returns AuthPayload if valid, null if expired/invalid
 */
export async function verifySocketToken(token: string): Promise<AuthPayload | null> {
  try {
    const { payload } = await jose.jwtVerify(token, getJwtSecret(), {
      algorithms: ['HS256'],
    })

    const userId = payload.userId as string | undefined
    const role = payload.role as string | undefined

    if (!userId || !role) {
      return null
    }

    // Only allow expected roles
    const validRoles: AuthPayload['role'][] = ['passenger', 'driver', 'admin']
    if (!validRoles.includes(role as AuthPayload['role'])) {
      return null
    }

    return {
      userId,
      role: role as AuthPayload['role'],
      phone: (payload.phone as string) || undefined,
      name: (payload.name as string) || (payload.email as string) || undefined,
    }
  } catch {
    return null
  }
}

// ─── Demo Mode ────────────────────────────────────────────────────────────────

/**
 * Check if the service is running in demo mode.
 * In demo mode, unauthenticated connections are allowed with a synthetic identity.
 */
export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === 'true'
}

/**
 * Create a synthetic auth payload for demo mode.
 * This allows development/testing without real JWT tokens.
 *
 * @param socketId - The socket ID for generating a unique demo userId
 * @param role - The claimed role ('driver' or 'passenger')
 * @returns A synthetic AuthPayload for demo use
 */
export function createDemoAuthPayload(
  socketId: string,
  role: string
): AuthPayload {
  const normalizedRole = role === 'driver' ? 'driver' : 'passenger'
  return {
    userId: `demo-${normalizedRole}-${socketId.substring(0, 8)}`,
    role: normalizedRole,
    name: normalizedRole === 'driver' ? 'Demo Driver' : 'Demo Passenger',
  }
}
