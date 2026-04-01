export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateBody } from '@/lib/validations';
import { redeemPromoSchema } from '@/lib/validations';

// GET /api/mova/promotions?active=true
export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get('active');

    const where: Record<string, unknown> = {};

    if (activeOnly === 'true') {
      where.isActive = true;
    }

    const promotions = await db.promotion.findMany({
      where,
      include: {
        _count: {
          select: { redemptions: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const formatted = promotions.map((p) => ({
      id: p.id,
      code: p.code,
      description: p.description,
      discountType: p.type,
      discountValue: p.value,
      minAmount: p.minOrder,
      maxDiscount: p.maxDiscount,
      usageLimit: p.usageLimit,
      usageCount: p.usedCount,
      remainingUses: p.usageLimit ? p.usageLimit - p.usedCount : null,
      startDate: p.startsAt,
      endDate: p.expiresAt,
      isActive: p.isActive,
      totalRedemptions: p._count.redemptions,
      createdAt: p.createdAt,
    }));

    return NextResponse.json({
      success: true,
      data: formatted,
      count: formatted.length,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: 'Erreur lors de la récupération des promotions' },
      { status: 500 }
    );
  }
}

// POST /api/mova/promotions/redeem
export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const body = await request.json();

    const validated = validateBody(redeemPromoSchema, body);
    if (!validated.success) {
      return NextResponse.json({ success: false, error: validated.error }, { status: 400 });
    }

    const { code } = body;

    // Find promotion by code
    const promotion = await db.promotion.findUnique({
      where: { code: code.toUpperCase() },
    });

    if (!promotion) {
      return NextResponse.json(
        { success: false, error: 'Code promotionnel invalide' },
        { status: 404 }
      );
    }

    if (!promotion.isActive) {
      return NextResponse.json(
        { success: false, error: 'Cette promotion n\'est plus active' },
        { status: 400 }
      );
    }

    const now = new Date();
    if (now < promotion.startsAt || now > promotion.expiresAt) {
      return NextResponse.json(
        { success: false, error: 'Cette promotion a expiré ou n\'est pas encore commencée' },
        { status: 400 }
      );
    }

    if (promotion.usageLimit && promotion.usedCount >= promotion.usageLimit) {
      return NextResponse.json(
        { success: false, error: 'Cette promotion a atteint sa limite d\'utilisation' },
        { status: 400 }
      );
    }

    // Check if user already redeemed this promotion — use userId from headers
    const existingRedemption = await db.redemption.findFirst({
      where: { promotionId: promotion.id, userId },
    });

    if (existingRedemption) {
      return NextResponse.json(
        { success: false, error: 'Vous avez déjà utilisé ce code promotionnel' },
        { status: 400 }
      );
    }

    // Calculate savings based on discount type
    let savings = promotion.type === 'percentage'
      ? (promotion.value / 100) * (promotion.minOrder || 0)
      : promotion.value;

    if (promotion.maxDiscount && savings > promotion.maxDiscount) {
      savings = promotion.maxDiscount;
    }

    // Create redemption and increment usage — use userId from headers
    const result = await db.$transaction([
      db.redemption.create({
        data: {
          promotionId: promotion.id,
          userId,
          savings,
        },
      }),
      db.promotion.update({
        where: { id: promotion.id },
        data: { usedCount: { increment: 1 } },
      }),
    ]);

    const [redemption] = result;

    return NextResponse.json({
      success: true,
      data: {
        redemptionId: redemption.id,
        discountType: promotion.type,
        discountValue: promotion.value,
        savings,
        currency: 'GNF',
        message: promotion.type === 'percentage'
          ? `Vous avez économisé ${promotion.value}% sur votre course`
          : `Vous avez économisé ${savings.toLocaleString('fr-GN')} GNF sur votre course`,
        redeemedAt: redemption.createdAt,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: 'Erreur lors de l\'échange du code' },
      { status: 500 }
    );
  }
}
