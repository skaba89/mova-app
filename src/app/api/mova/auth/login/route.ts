import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { signToken, hashPassword, comparePassword } from '@/lib/auth';
import { z } from 'zod';

export const runtime = 'nodejs';

// ─── Zod Schema ───────────────────────────────────────────────────────

const loginSchema = z.object({
  email: z.string().email('Adresse email invalide').optional().or(z.literal('')),
  phone: z.string().min(8, 'Numéro de téléphone invalide').optional().or(z.literal('')),
  password: z.string().min(1, 'Le mot de passe est requis'),
});

// ─── Helper: Strip password from user ────────────────────────────────

type SafeUser = Omit<Record<string, unknown>, 'password'>;

function safeUser(user: Record<string, unknown>): SafeUser {
  const { password: _pw, ...rest } = user;
  void _pw;
  return rest;
}

// ─── Helper: Build JWT + return response ─────────────────────────────

async function authResponse(
  user: Record<string, unknown>,
  statusCode: number = 200
) {
  const { id, email, role } = user as { id: string; email: string; role: string };
  const token = await signToken({ userId: id, email, role });

  return NextResponse.json(
    {
      success: true,
      user: safeUser(user),
      token,
    },
    { status: statusCode }
  );
}

// ─── POST /api/mova/auth/login ───────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Données invalides';
      return NextResponse.json(
        { success: false, error: firstError },
        { status: 400 }
      );
    }

    const { email, phone, password } = parsed.data;

    if ((!email && !phone) || !password) {
      return NextResponse.json(
        {
          success: false,
          error:
            'Veuillez fournir un email ou numéro de téléphone ainsi que le mot de passe.',
        },
        { status: 400 }
      );
    }

    // Find user by email or phone
    const user = email
      ? await db.user.findUnique({
          where: { email },
          include: { vehicles: true },
        })
      : await db.user.findUnique({
          where: { phone },
          include: { vehicles: true },
        });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Email, téléphone ou mot de passe incorrect.' },
        { status: 401 }
      );
    }

    // Handle existing demo users with empty passwords
    if (!user.password || user.password === '') {
      const DEFAULT_DEMO_PASSWORD = 'mova2024';
      const isDemoLogin = password === DEFAULT_DEMO_PASSWORD;

      if (!isDemoLogin) {
        return NextResponse.json(
          { success: false, error: 'Email, téléphone ou mot de passe incorrect.' },
          { status: 401 }
        );
      }

      // Update the demo user with hashed default password
      const hashedDefault = await hashPassword(DEFAULT_DEMO_PASSWORD);
      await db.user.update({
        where: { id: user.id },
        data: { password: hashedDefault },
      });
      user.password = hashedDefault;
    } else {
      // Normal password check
      const valid = await comparePassword(password, user.password);
      if (!valid) {
        return NextResponse.json(
          { success: false, error: 'Email, téléphone ou mot de passe incorrect.' },
          { status: 401 }
        );
      }
    }

    return authResponse(user as unknown as Record<string, unknown>);
  } catch (error: unknown) {
    console.error('Auth login error:', error);
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: `Erreur de serveur: ${message}` },
      { status: 500 }
    );
  }
}
