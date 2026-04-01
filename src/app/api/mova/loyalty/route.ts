export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateBody } from '@/lib/validations';
import { spendPointsSchema } from '@/lib/validations';

// Tier thresholds
const TIER_THRESHOLDS = [
  { name: 'bronze', min: 0, label: 'Bronze', next: 'Argent', nextMin: 500, color: '#CD7F32' },
  { name: 'argent', min: 500, label: 'Argent', next: 'Or', nextMin: 2000, color: '#C0C0C0' },
  { name: 'or', min: 2000, label: 'Or', next: 'Platine', nextMin: 5000, color: '#FFD700' },
  { name: 'platine', min: 5000, label: 'Platine', next: null, nextMin: null, color: '#E5E4E2' },
];

// Tier benefits
const TIER_BENEFITS: Record<string, string[]> = {
  bronze: [
    '1 point par course complétée',
    'Accès aux promotions standard',
    'Support par email',
  ],
  argent: [
    '1.5x points par course complétée',
    'Réduction 5% sur les courses premium',
    'Support prioritaire par chat',
    'Accès aux ventes privées',
  ],
  or: [
    '2x points par course complétée',
    'Réduction 10% sur toutes les courses',
    'Support dédié 24/7',
    'Livraison gratuite 1x/mois',
    'Accès anticipé aux nouvelles fonctionnalités',
  ],
  platine: [
    '3x points par course complétée',
    'Réduction 15% sur toutes les courses',
    'Conciergerie MOVA dédiée',
    'Livraison gratuite illimitée',
    'Priorité d\'attribution des chauffeurs',
    'Invitations aux événements exclusifs',
  ],
};

function computeTier(points: number) {
  let tier = TIER_THRESHOLDS[0];
  for (const t of TIER_THRESHOLDS) {
    if (points >= t.min) tier = t;
  }
  return tier;
}

// GET /api/mova/loyalty?userId=xxx
export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    // Use userId from headers — always show own loyalty account
    let loyalty = await db.loyaltyAccount.findUnique({
      where: { userId },
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
      },
    });

    // Auto-create loyalty account if not found
    if (!loyalty) {
      loyalty = await db.loyaltyAccount.create({
        data: { userId },
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true },
          },
        },
      });
    }

    // Recompute tier based on current points
    const tierInfo = computeTier(loyalty.points);
    if (loyalty.tier !== tierInfo.name) {
      loyalty = await db.loyaltyAccount.update({
        where: { id: loyalty.id },
        data: { tier: tierInfo.name },
        include: {
          user: {
            select: { id: true, name: true, email: true, phone: true },
          },
        },
      });
    }

    // Calculate progress to next tier
    const progressToNext = tierInfo.next
      ? {
          current: loyalty.points - tierInfo.min,
          required: tierInfo.nextMin! - tierInfo.min,
          percentage: Math.min(
            100,
            Math.round(((loyalty.points - tierInfo.min) / (tierInfo.nextMin! - tierInfo.min)) * 100)
          ),
        }
      : null;

    // Get recent loyalty transactions
    const recentTransactions = await db.loyaltyTransaction.findMany({
      where: { loyaltyAccountId: loyalty.id },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    return NextResponse.json({
      success: true,
      data: {
        id: loyalty.id,
        points: loyalty.points,
        tier: tierInfo.name,
        tierLabel: tierInfo.label,
        tierColor: tierInfo.color,
        tierBenefits: TIER_BENEFITS[tierInfo.name],
        totalEarned: loyalty.totalEarned,
        totalSpent: loyalty.totalSpent,
        ridesCount: loyalty.ridesCount,
        memberSince: loyalty.memberSince,
        progressToNext,
        nextTier: tierInfo.next,
        allTiers: TIER_THRESHOLDS.map((t) => ({
          name: t.name,
          label: t.label,
          min: t.min,
          color: t.color,
          benefits: TIER_BENEFITS[t.name],
        })),
        recentTransactions,
        user: loyalty.user,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: `Erreur lors de la récupération des points de fidélité: ${message}` },
      { status: 500 }
    );
  }
}

// POST /api/mova/loyalty — Add/spend loyalty points
export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const body = await request.json();

    const validated = validateBody(spendPointsSchema, body);
    if (!validated.success) {
      return NextResponse.json({ success: false, error: validated.error }, { status: 400 });
    }

    const { action, points, description, referenceType, referenceId } = body;

    const validActions = ['earn', 'spend', 'bonus', 'adjustment'];
    if (!validActions.includes(action)) {
      return NextResponse.json(
        { success: false, error: 'Action invalide. Utilisez: earn, spend, bonus, adjustment' },
        { status: 400 }
      );
    }

    if (!Number.isInteger(points) || points === 0) {
      return NextResponse.json(
        { success: false, error: 'Les points doivent être un nombre entier non nul' },
        { status: 400 }
      );
    }

    if (action === 'spend' && points > 0) {
      return NextResponse.json(
        { success: false, error: 'Pour dépenser des points, utilisez une valeur négative' },
        { status: 400 }
      );
    }

    if (action === 'earn' && points < 0) {
      return NextResponse.json(
        { success: false, error: 'Pour gagner des points, utilisez une valeur positive' },
        { status: 400 }
      );
    }

    // Find or create loyalty account — use userId from headers
    let loyalty = await db.loyaltyAccount.findUnique({ where: { userId } });
    if (!loyalty) {
      loyalty = await db.loyaltyAccount.create({ data: { userId } });
    }

    // Check sufficient balance for spending
    if (points < 0 && loyalty.points + points < 0) {
      return NextResponse.json(
        { success: false, error: `Solde insuffisant. Vous avez ${loyalty.points} points.` },
        { status: 400 }
      );
    }

    // Compute new tier
    const newPoints = loyalty.points + points;
    const newTier = computeTier(Math.max(0, newPoints));

    // Calculate multiplier for earning
    let earnedPoints = points;
    if (points > 0) {
      const multiplier = loyalty.tier === 'platine' ? 3 : loyalty.tier === 'or' ? 2 : loyalty.tier === 'argent' ? 1.5 : 1;
      earnedPoints = Math.round(points * multiplier);
    }

    const finalNewPoints = loyalty.points + (points > 0 ? earnedPoints : points);
    const finalTier = computeTier(Math.max(0, finalNewPoints));

    // Create transaction and update account atomically
    const [transaction] = await db.$transaction([
      db.loyaltyTransaction.create({
        data: {
          loyaltyAccountId: loyalty.id,
          type: action,
          points: points > 0 ? earnedPoints : points,
          description,
          referenceType: referenceType || null,
          referenceId: referenceId || null,
        },
      }),
      db.loyaltyAccount.update({
        where: { id: loyalty.id },
        data: {
          points: { increment: points > 0 ? earnedPoints : points },
          tier: finalTier.name,
          totalEarned: points > 0 ? { increment: earnedPoints } : undefined,
          totalSpent: points < 0 ? { increment: Math.abs(points) } : undefined,
          ridesCount: referenceType === 'ride' && points > 0 ? { increment: 1 } : undefined,
        },
      }),
    ]);

    const tierChanged = loyalty.tier !== finalTier.name;

    return NextResponse.json({
      success: true,
      data: {
        transactionId: transaction.id,
        pointsEarned: points > 0 ? earnedPoints : 0,
        pointsSpent: points < 0 ? Math.abs(points) : 0,
        newBalance: loyalty.points + (points > 0 ? earnedPoints : points),
        newTier: finalTier.name,
        newTierLabel: finalTier.label,
        tierUpgraded: tierChanged,
        previousTier: loyalty.tier,
        multiplier: points > 0 ? (loyalty.tier === 'platine' ? 3 : loyalty.tier === 'or' ? 2 : loyalty.tier === 'argent' ? 1.5 : 1) : 1,
        message: tierChanged
          ? `Félicitations ! Vous êtes passé au niveau ${finalTier.label} !`
          : points > 0
          ? `+${earnedPoints} points gagnés !`
          : `${Math.abs(points)} points dépensés.`,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: `Erreur lors de la mise à jour des points de fidélité: ${message}` },
      { status: 500 }
    );
  }
}
