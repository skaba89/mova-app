import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { signToken, hashPassword } from '@/lib/auth';
import { z } from 'zod';

export const runtime = 'nodejs';

// ─── Zod Schema ───────────────────────────────────────────────────────

const registerSchema = z.object({
  name: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
  email: z.string().email('Adresse email invalide'),
  phone: z.string().min(8, 'Numéro de téléphone invalide'),
  password: z.string().min(6, 'Le mot de passe doit contenir au moins 6 caractères'),
  role: z.enum(['passenger', 'driver', 'courier', 'business'], {
    message: 'Rôle invalide. Choisissez: passenger, driver, courier, business',
  }),
});

// ─── Helper: Strip password from user ────────────────────────────────

type SafeUser = Omit<Record<string, unknown>, 'password'>;

function safeUser(user: Record<string, unknown>): SafeUser {
  const { password: _pw, ...rest } = user;
  void _pw;
  return rest;
}

// ─── POST /api/mova/auth/register ────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Données invalides';
      return NextResponse.json(
        { success: false, error: firstError },
        { status: 400 }
      );
    }

    const { name, email, phone, password, role } = parsed.data;

    // Check email uniqueness
    const existingEmail = await db.user.findUnique({ where: { email } });
    if (existingEmail) {
      return NextResponse.json(
        { success: false, error: 'Un compte avec cet email existe déjà.' },
        { status: 409 }
      );
    }

    // Check phone uniqueness
    const existingPhone = await db.user.findUnique({ where: { phone } });
    if (existingPhone) {
      return NextResponse.json(
        { success: false, error: 'Un compte avec ce numéro de téléphone existe déjà.' },
        { status: 409 }
      );
    }

    const hashedPassword = await hashPassword(password);

    // Create user + wallet + loyalty account in a transaction
    const user = await db.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name,
          email,
          phone,
          password: hashedPassword,
          role,
          zone: 'Kaloum',
        },
      });

      // Create wallet for all new users
      await tx.wallet.create({
        data: {
          userId: newUser.id,
        },
      });

      // Create loyalty account for all new users
      await tx.loyaltyAccount.create({
        data: {
          userId: newUser.id,
        },
      });

      return newUser;
    });

    // Build JWT token
    const token = await signToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return NextResponse.json(
      {
        success: true,
        user: safeUser(user as unknown as Record<string, unknown>),
        token,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error('Auth register error:', error);
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: `Erreur de serveur: ${message}` },
      { status: 500 }
    );
  }
}
