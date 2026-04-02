export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type LoyaltyTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

interface TierConfig {
  name: string
  minPoints: number
  maxPoints: number
  cashbackMultiplier: number
  benefits: string[]
}

interface LoyaltyTransaction {
  id: string
  type: 'earned' | 'spent' | 'bonus'
  points: number
  description: string
  timestamp: string
}

interface Reward {
  id: string
  name: string
  pointsCost: number
  value: string
  description: string
  available: boolean
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const TIERS: Record<LoyaltyTier, TierConfig> = {
  bronze: {
    name: 'Bronze',
    minPoints: 0,
    maxPoints: 999,
    cashbackMultiplier: 1,
    benefits: ['Cashback x1'],
  },
  silver: {
    name: 'Argent',
    minPoints: 1000,
    maxPoints: 4999,
    cashbackMultiplier: 1.5,
    benefits: ['Cashback x1.5', 'Matching prioritaire'],
  },
  gold: {
    name: 'Or',
    minPoints: 5000,
    maxPoints: 14999,
    cashbackMultiplier: 2,
    benefits: ['Cashback x2', 'Annulation gratuite', 'Matching prioritaire'],
  },
  platinum: {
    name: 'Platine',
    minPoints: 15000,
    maxPoints: 49999,
    cashbackMultiplier: 3,
    benefits: ['Cashback x3', 'Annulation gratuite', 'Matching prioritaire', 'Support dédié'],
  },
  diamond: {
    name: 'Diamant',
    minPoints: 50000,
    maxPoints: Infinity,
    cashbackMultiplier: 5,
    benefits: ['Cashback x5', 'Annulation gratuite', 'Matching prioritaire', 'Support dédié', 'Course mensuelle gratuite'],
  },
};

const TIER_ORDER: LoyaltyTier[] = ['bronze', 'silver', 'gold', 'platinum', 'diamond'];

const ACTION_POINTS: Record<string, number> = {
  ride_completed: 10,     // per 1000 GNF
  referral_made: 500,
  review_given: 50,
  streak_bonus: 200,
};

const REWARDS: Reward[] = [
  { id: 'r1', name: 'Reduction 2,500 GNF', pointsCost: 500, value: '2,500 GNF', description: 'Reduction sur votre prochaine course', available: true },
  { id: 'r2', name: 'Reduction 5,000 GNF', pointsCost: 1000, value: '5,000 GNF', description: 'Reduction sur votre prochaine course', available: true },
  { id: 'r3', name: 'Course gratuite (8,000 GNF)', pointsCost: 2000, value: '8,000 GNF', description: 'Course gratuite jusqu\'a 8,000 GNF', available: true },
  { id: 'r4', name: 'Pass Journee 15,000 GNF', pointsCost: 5000, value: '15,000 GNF', description: '3 courses gratuites dans la meme journee', available: true },
  { id: 'r5', name: 'Premium 1 mois', pointsCost: 10000, value: 'Premium', description: 'Statut Gold pendant 30 jours', available: true },
  { id: 'r6', name: 'Course mensuelle gratuite', pointsCost: 8000, value: 'Gratuite', description: '1 course offerte par mois pendant 3 mois', available: false },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getTierForPoints(points: number): LoyaltyTier {
  if (points >= 50000) return 'diamond';
  if (points >= 15000) return 'platinum';
  if (points >= 5000) return 'gold';
  if (points >= 1000) return 'silver';
  return 'bronze';
}

function getNextTier(currentTier: LoyaltyTier): LoyaltyTier | null {
  const idx = TIER_ORDER.indexOf(currentTier);
  return idx < TIER_ORDER.length - 1 ? TIER_ORDER[idx + 1] : null;
}

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
}

// In-memory loyalty store (demo — in production use Prisma)
const loyaltyProfiles = new Map<string, {
  userId: string
  points: number
  tier: LoyaltyTier
  transactions: LoyaltyTransaction[]
  streak: number
  lastRideDate: string | null
  totalEarned: number
  totalSpent: number
}>();

function getOrCreateProfile(userId: string) {
  let profile = loyaltyProfiles.get(userId);
  if (!profile) {
    profile = {
      userId,
      points: 1250,
      tier: 'silver' as LoyaltyTier,
      transactions: [
        { id: 'lt-001', type: 'earned', points: 150, description: 'Course Kaloum → Matoto', timestamp: '2025-01-15T09:12:00Z' },
        { id: 'lt-002', type: 'earned', points: 100, description: 'Course Kipe → Madina', timestamp: '2025-01-14T14:22:00Z' },
        { id: 'lt-003', type: 'bonus', points: 500, description: 'Bonus parrainage Fatou', timestamp: '2025-01-13T10:00:00Z' },
        { id: 'lt-004', type: 'earned', points: 80, description: 'Course Dixinn → Ratoma', timestamp: '2025-01-12T10:38:00Z' },
        { id: 'lt-005', type: 'bonus', points: 200, description: 'Bonus serie 5 courses', timestamp: '2025-01-11T20:30:00Z' },
        { id: 'lt-006', type: 'spent', points: 300, description: 'Reduction 3,000 GNF', timestamp: '2025-01-10T12:00:00Z' },
      ],
      streak: 5,
      lastRideDate: '2025-01-15',
      totalEarned: 1030,
      totalSpent: 300,
    };
    loyaltyProfiles.set(userId, profile);
  }
  return profile;
}

// ---------------------------------------------------------------------------
// POST — Earn/spend points
// ---------------------------------------------------------------------------

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { userId, action, rideAmount } = body as {
      userId?: string
      action?: string
      rideAmount?: number
    };

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'L\'identifiant utilisateur est requis' },
        { status: 400 }
      );
    }

    if (!action || !ACTION_POINTS[action]) {
      return NextResponse.json(
        { success: false, error: `Action invalide. Actions possibles : ${Object.keys(ACTION_POINTS).join(', ')}` },
        { status: 400 }
      );
    }

    const profile = getOrCreateProfile(userId);

    // Calculate points for this action
    let pointsEarned = ACTION_POINTS[action];
    let description = '';

    switch (action) {
      case 'ride_completed': {
        if (!rideAmount || rideAmount <= 0) {
          return NextResponse.json(
            { success: false, error: 'Le montant de la course est requis pour l\'action ride_completed' },
            { status: 400 }
          );
        }
        // 10 pts per 1000 GNF spent on ride
        pointsEarned = Math.floor((rideAmount / 1000) * ACTION_POINTS.ride_completed);
        if (pointsEarned <= 0) pointsEarned = 5; // minimum 5 pts
        description = `Course terminée (${(rideAmount / 1000).toFixed(0)}k GNF)`;

        // Update streak
        const today = new Date().toISOString().split('T')[0];
        const lastRide = profile.lastRideDate;
        if (lastRide) {
          const lastDate = new Date(lastRide);
          const todayDate = new Date(today);
          const diffDays = Math.floor((todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays === 1) {
            profile.streak += 1;
            // Streak bonus every 5 rides
            if (profile.streak % 5 === 0) {
              const streakBonusPoints = ACTION_POINTS.streak_bonus;
              const streakTx: LoyaltyTransaction = {
                id: generateId('streak'),
                type: 'bonus',
                points: streakBonusPoints,
                description: `Bonus serie ${profile.streak} courses`,
                timestamp: new Date().toISOString(),
              };
              profile.transactions.unshift(streakTx);
              profile.points += streakBonusPoints;
              profile.totalEarned += streakBonusPoints;
            }
          } else if (diffDays > 1) {
            profile.streak = 1;
          }
        } else {
          profile.streak = 1;
        }
        profile.lastRideDate = today;
        break;
      }
      case 'referral_made':
        description = 'Bonus parrainage ami inscrit';
        break;
      case 'review_given':
        description = 'Avis laisse sur une course';
        break;
      default:
        description = `Action: ${action}`;
    }

    // Apply tier cashback multiplier
    const tierConfig = TIERS[profile.tier];
    const bonusMultiplier = tierConfig.cashbackMultiplier;
    const bonusPoints = Math.floor(pointsEarned * (bonusMultiplier - 1));
    const totalPoints = pointsEarned + bonusPoints;

    // Create transaction
    const tx: LoyaltyTransaction = {
      id: generateId('lt'),
      type: action === 'ride_completed' ? 'earned' : 'bonus',
      points: totalPoints,
      description,
      timestamp: new Date().toISOString(),
    };

    // Update profile
    profile.points += totalPoints;
    profile.totalEarned += totalPoints;
    profile.transactions.unshift(tx);

    // Keep only last 50 transactions
    if (profile.transactions.length > 50) {
      profile.transactions = profile.transactions.slice(0, 50);
    }

    // Check tier upgrade
    const oldTier = profile.tier;
    const newTier = getTierForPoints(profile.points);
    let tierUpgraded = false;
    if (TIER_ORDER.indexOf(newTier) > TIER_ORDER.indexOf(oldTier)) {
      tierUpgraded = true;
      profile.tier = newTier;
    }

    return NextResponse.json({
      success: true,
      data: {
        pointsEarned: totalPoints,
        bonusPoints,
        totalPoints: profile.points,
        oldTier,
        newTier: profile.tier,
        tierUpgraded,
        tierConfig: TIERS[profile.tier],
        nextTier: getNextTier(profile.tier),
        streak: profile.streak,
        transaction: tx,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: `Erreur lors du traitement de la fidélité: ${message}` },
      { status: 500 }
    );
  }
}

// ---------------------------------------------------------------------------
// GET — Retrieve loyalty profile
// ---------------------------------------------------------------------------

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'L\'identifiant utilisateur est requis' },
        { status: 400 }
      );
    }

    const profile = getOrCreateProfile(userId);
    const tierConfig = TIERS[profile.tier];
    const nextTier = getNextTier(profile.tier);
    const nextTierConfig = nextTier ? TIERS[nextTier] : null;

    // Calculate progress to next tier
    let progressPercent = 100;
    let pointsToNext = 0;

    if (nextTierConfig) {
      const rangeStart = tierConfig.minPoints;
      const rangeEnd = nextTierConfig.minPoints;
      const rangeTotal = rangeEnd - rangeStart;
      const currentInRange = profile.points - rangeStart;
      progressPercent = Math.min(Math.round((currentInRange / rangeTotal) * 100), 100);
      pointsToNext = rangeEnd - profile.points;
    }

    return NextResponse.json({
      success: true,
      data: {
        points: profile.points,
        tier: profile.tier,
        tierName: tierConfig.name,
        cashbackMultiplier: tierConfig.cashbackMultiplier,
        benefits: tierConfig.benefits,
        nextTier: nextTier ? {
          tier: nextTier,
          name: nextTierConfig!.name,
          minPoints: nextTierConfig!.minPoints,
          benefits: nextTierConfig!.benefits,
          pointsToNext,
        } : null,
        progressPercent,
        streak: profile.streak,
        totalEarned: profile.totalEarned,
        totalSpent: profile.totalSpent,
        recentTransactions: profile.transactions.slice(0, 10),
        rewards: REWARDS,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: `Erreur lors de la récupération du profil fidélité: ${message}` },
      { status: 500 }
    );
  }
}
