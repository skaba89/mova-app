import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';

// ─── JWT Secret ───────────────────────────────────────────────────────
function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (secret) {
    return new TextEncoder().encode(secret);
  }
  // Fallback for dev: generate a stable random secret
  if (!process.env._MOVA_JWT_SECRET) {
    const buf = new Uint8Array(32);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(buf);
    } else {
      for (let i = 0; i < 32; i++) buf[i] = Math.floor(Math.random() * 256);
    }
    process.env._MOVA_JWT_SECRET = Array.from(buf)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return new TextEncoder().encode(process.env._MOVA_JWT_SECRET);
}

// ─── JWT Token Types ──────────────────────────────────────────────────
export interface JWTPayload {
  userId: string;
  email: string;
  role: string;
  exp?: number;
  iat?: number;
}

// ─── Sign Token (1h expiry) ───────────────────────────────────────────
export async function signToken(payload: Omit<JWTPayload, 'exp' | 'iat'>): Promise<string> {
  const secret = getJwtSecret();
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(secret);
}

// ─── Verify Token ─────────────────────────────────────────────────────
export async function verifyToken(token: string): Promise<JWTPayload | null> {
  try {
    const secret = getJwtSecret();
    const { payload } = await jwtVerify(token, secret);
    return payload as unknown as JWTPayload;
  } catch {
    return null;
  }
}

// ─── Password Hashing (bcryptjs, salt rounds: 10) ────────────────────
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

// ─── Password Comparison ──────────────────────────────────────────────
export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ─── Strip password from user object ──────────────────────────────────
export function stripPassword<T extends Record<string, unknown>>(
  user: T
): Omit<T, 'password'> {
  const { password: _pw, ...safeUser } = user as T & { password?: string };
  void _pw;
  return safeUser;
}
