import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { verifyToken } from '@/lib/auth';

export const runtime = 'nodejs';

// ─── Helper: Strip password from user ────────────────────────────────

type SafeUser = Omit<Record<string, unknown>, 'password'>;

function safeUser(user: Record<string, unknown>): SafeUser {
  const { password: _pw, ...rest } = user;
  void _pw;
  return rest;
}

// ─── GET /api/mova/auth/me ────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: 'Authentification requise. Token manquant.' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);
    const payload = await verifyToken(token);

    if (!payload) {
      return NextResponse.json(
        { success: false, error: 'Token invalide ou expiré.' },
        { status: 401 }
      );
    }

    const user = await db.user.findUnique({
      where: { id: payload.userId },
      include: {
        vehicles: true,
        wallet: true,
        loyaltyAccount: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Utilisateur non trouvé.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: safeUser(user as unknown as Record<string, unknown>),
    });
  } catch (error: unknown) {
    console.error('Auth me error:', error);
    return NextResponse.json(
      { success: false, error: 'Erreur de connexion au serveur.' },
      { status: 500 }
    );
  }
}
