export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateBody } from '@/lib/validations';
import { createReferralSchema } from '@/lib/validations';

// GET /api/mova/referrals/[userId]
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const { userId: paramUserId } = await params;

    // Users can only view their own referral data (unless admin)
    const userRole = request.headers.get('x-user-role');
    if (userRole !== 'admin' && paramUserId !== userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 403 });
    }

    if (!paramUserId) {
      return NextResponse.json(
        { success: false, error: 'L\'identifiant utilisateur est requis' },
        { status: 400 }
      );
    }

    const user = await db.user.findUnique({
      where: { id: paramUserId },
      select: { id: true, name: true, createdAt: true },
    });

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Utilisateur introuvable' },
        { status: 404 }
      );
    }

    // Generate referral code from user ID
    const referralCode = `MOVA-${user.id.substring(0, 6).toUpperCase()}`;

    // Get all referrals made by this user
    const referrals = await db.referral.findMany({
      where: { referrerId: paramUserId },
      include: {
        referred: {
          select: { id: true, name: true, phone: true, createdAt: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const totalReferred = referrals.length;
    const earnedTotal = referrals.reduce((sum, r) => sum + r.reward, 0);
    const paidTotal = referrals.filter((r) => r.status === 'completed').reduce((sum, r) => sum + r.reward, 0);
    const pendingTotal = earnedTotal - paidTotal;

    const formattedReferrals = referrals.map((r) => ({
      id: r.id,
      referredUser: {
        id: r.referred.id,
        name: r.referred.name,
        phone: r.referred.phone,
      },
      bonusAmount: r.reward,
      isPaid: r.status === 'completed',
      referredAt: r.createdAt,
    }));

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.id,
          name: user.name,
          memberSince: user.createdAt,
        },
        referralCode,
        stats: {
          totalReferred,
          earnedTotal,
          paidTotal,
          pendingTotal,
          currency: 'GNF',
        },
        referrals: formattedReferrals,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: 'Erreur lors de la récupération du parrainage' },
      { status: 500 }
    );
  }
}

// POST /api/mova/referrals
export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const body = await request.json();

    const validated = validateBody(createReferralSchema, body);
    if (!validated.success) {
      return NextResponse.json({ success: false, error: validated.error }, { status: 400 });
    }

    const { code } = body;

    // Use userId from headers as the referred user
    const referrerId = userId;

    if (referrerId === code) {
      return NextResponse.json(
        { success: false, error: 'Vous ne pouvez pas utiliser votre propre code de parrainage' },
        { status: 400 }
      );
    }

    // Find the referrer from the code
    const expectedPrefix = 'MOVA-';
    const codeUserId = code.startsWith(expectedPrefix) ? code.substring(expectedPrefix.length) : code;

    // Try to find user by matching code to ID prefix
    const referrer = await db.user.findFirst({
      where: {
        id: { startsWith: codeUserId.toLowerCase() },
        role: { in: ['passenger', 'driver'] },
      },
      select: { id: true, name: true },
    });

    if (!referrer) {
      return NextResponse.json(
        { success: false, error: 'Code de parrainage invalide' },
        { status: 404 }
      );
    }

    // Check if already referred by someone
    const existingReferral = await db.referral.findUnique({
      where: { referredId: referrerId },
    });

    if (existingReferral) {
      return NextResponse.json(
        { success: false, error: 'Vous avez déjà été parrainé par quelqu\'un' },
        { status: 400 }
      );
    }

    // Create referral
    const bonusAmount = 5000; // Default referral bonus in GNF
    const referral = await db.referral.create({
      data: {
        referrerId: referrer.id,
        referredId: referrerId,
        code,
        reward: bonusAmount,
      },
      include: {
        referrer: {
          select: { id: true, name: true },
        },
        referred: {
          select: { id: true, name: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        referralId: referral.id,
        code: referral.code,
        referrer: referral.referrer,
        bonusAmount: referral.reward,
        currency: 'GNF',
        status: referral.status,
        message: `Bienvenue ! Vous avez été parrainé avec succès. Un bonus de ${bonusAmount.toLocaleString('fr-GN')} GNF sera crédité.`,
        createdAt: referral.createdAt,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: 'Erreur lors du parrainage' },
      { status: 500 }
    );
  }
}
