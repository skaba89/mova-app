'use client';

import { useAppStore } from '@/lib/mova/store';
import { useLoyalty, type LoyaltyData, type LoyaltyTier } from '@/lib/mova/api-hooks';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Award,
  Star,
  Trophy,
  Gift,
  ChevronRight,
  Zap,
  Crown,
  TrendingUp,
  ArrowUpRight,
  Clock,
  Check,
  Flame,
} from 'lucide-react';

// ─── Tier icon helper ────────────────────────────────────────────────

function TierIcon({ tier, className }: { tier: string; className?: string }) {
  const iconClass = className || 'h-5 w-5';
  switch (tier) {
    case 'platine':
      return <Crown className={`${iconClass} text-gray-400`} />;
    case 'or':
      return <Star className={`${iconClass} text-amber-400`} />;
    case 'argent':
      return <Award className={`${iconClass} text-gray-300`} />;
    default:
      return <Trophy className={`${iconClass} text-amber-700`} />;
  }
}

function TierBadge({ tierLabel, tierColor }: { tierLabel: string; tierColor: string }) {
  return (
    <Badge
      className="text-xs font-bold px-3 py-1 border-0"
      style={{ backgroundColor: `${tierColor}20`, color: tierColor }}
    >
      {tierLabel}
    </Badge>
  );
}

// ─── Tier card ───────────────────────────────────────────────────────

function TierCard({ tier, isActive, isUnlocked }: { tier: LoyaltyTier; isActive: boolean; isUnlocked: boolean }) {
  return (
    <div
      className={`relative flex items-center gap-3 p-3 rounded-xl border transition-all ${
        isActive
          ? 'border-emerald-300 bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-900/20 shadow-sm'
          : isUnlocked
          ? 'border-border bg-card'
          : 'border-border/50 bg-muted/30 opacity-60'
      }`}
    >
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: `${tier.color}20` }}
      >
        <TierIcon tier={tier.name} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">{tier.label}</span>
          {isActive && (
            <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 text-[10px] border-0 px-1.5">
              Actuel
            </Badge>
          )}
          {isUnlocked && !isActive && (
            <Check className="h-3.5 w-3.5 text-emerald-500" />
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">
          {tier.min === 0 ? 'Dès l\'inscription' : `${tier.min.toLocaleString('fr-FR')} pts minimum`}
        </p>
      </div>
      {!isUnlocked && (
        <ArrowUpRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />
      )}
    </div>
  );
}

// ─── Transaction item ────────────────────────────────────────────────

function TransactionItem({ transaction }: { transaction: LoyaltyData['recentTransactions'][number] }) {
  const isEarn = transaction.points > 0;
  const date = new Date(transaction.createdAt);
  const timeStr = date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

  return (
    <div className="flex items-center gap-3 py-2">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
        isEarn ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-red-100 dark:bg-red-900/30'
      }`}>
        {isEarn
          ? <ArrowUpRight className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          : <Gift className="h-4 w-4 text-red-500" />
        }
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{transaction.description}</p>
        <p className="text-xs text-muted-foreground">{timeStr}</p>
      </div>
      <span className={`text-sm font-bold flex-shrink-0 ${
        isEarn ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
      }`}>
        {isEarn ? '+' : ''}{transaction.points} pts
      </span>
    </div>
  );
}

// ─── Main loyalty panel ─────────────────────────────────────────────

export default function LoyaltyPanel() {
  const { user } = useAppStore();
  const { data, isLoading, error, refetch, earnPoints } = useLoyalty(user?.id || null);

  if (isLoading) {
    return <LoyaltyPanelSkeleton />;
  }

  if (!data) return null;

  const tierData = data.allTiers;
  const currentTierIndex = tierData.findIndex((t) => t.name === data.tier);

  const handleDemoEarn = async () => {
    const result = await earnPoints(
      25,
      'Course de démonstration complétée',
      'ride',
      `demo-${Date.now()}`
    );
    if (result) {
      // Parent component handles toast via earnPoints result
    }
  };

  return (
    <div className="space-y-5">
      {/* Tier Hero Card */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="overflow-hidden border-0 shadow-xl">
          <div className="mova-gradient p-5 text-white relative">
            {/* Decorative circles */}
            <div className="absolute top-0 right-0 w-32 h-32 rounded-full bg-white/5 -translate-y-1/2 translate-x-1/2" />
            <div className="absolute bottom-0 left-0 w-20 h-20 rounded-full bg-white/5 translate-y-1/2 -translate-x-1/2" />

            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Flame className="h-5 w-5 text-amber-300" />
                  <span className="text-sm font-medium text-white/80">Programme Fidélité</span>
                </div>
                <TierBadge tierLabel={data.tierLabel} tierColor={data.tierColor} />
              </div>

              <div className="flex items-end gap-2 mb-1">
                <span className="text-4xl font-black">{data.points.toLocaleString('fr-FR')}</span>
                <span className="text-sm text-white/70 mb-1">points</span>
              </div>

              <p className="text-sm text-white/70">
                Membre depuis{' '}
                {new Date(data.memberSince).toLocaleDateString('fr-FR', {
                  month: 'long',
                  year: 'numeric',
                })}
              </p>

              {/* Quick stats */}
              <div className="grid grid-cols-3 gap-3 mt-4">
                <div className="text-center">
                  <p className="text-lg font-bold">{data.totalEarned.toLocaleString('fr-FR')}</p>
                  <p className="text-[10px] text-white/60 uppercase tracking-wide">Gagnés</p>
                </div>
                <div className="text-center border-x border-white/20">
                  <p className="text-lg font-bold">{data.ridesCount}</p>
                  <p className="text-[10px] text-white/60 uppercase tracking-wide">Courses</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold">{data.totalSpent.toLocaleString('fr-FR')}</p>
                  <p className="text-[10px] text-white/60 uppercase tracking-wide">Dépensés</p>
                </div>
              </div>
            </div>
          </div>

          {/* Progress to next tier */}
          {data.progressToNext && (
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Prochain palier : <span className="text-foreground font-semibold">{data.nextTier}</span>
                </span>
                <span className="text-xs font-bold text-emerald-600">
                  {data.progressToNext.percentage}%
                </span>
              </div>
              <Progress value={data.progressToNext.percentage} className="h-2.5" />
              <p className="text-[11px] text-muted-foreground mt-1.5">
                Encore <span className="font-semibold text-foreground">
                  {(data.progressToNext.required - data.progressToNext.current).toLocaleString('fr-FR')}
                </span> points pour passer au niveau {data.nextTier}
              </p>
            </CardContent>
          )}

          {/* Platine (max tier) message */}
          {!data.progressToNext && (
            <CardContent className="p-4">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <Crown className="h-5 w-5" />
                <span className="text-sm font-semibold">Niveau maximum atteint !</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Vous profitez de tous les avantages exclusifs MOVA Platine.
              </p>
            </CardContent>
          )}
        </Card>
      </motion.div>

      {/* Tier Benefits */}
      <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <h3 className="text-sm font-semibold flex items-center gap-2 mb-3">
          <TrendingUp className="h-4 w-4 text-emerald-500" />
          Vos avantages {data.tierLabel}
        </h3>
        <Card>
          <CardContent className="p-4 space-y-2">
            {data.tierBenefits.map((benefit, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                </div>
                <p className="text-sm text-foreground">{benefit}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </motion.section>

      {/* All Tiers Overview */}
      <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <h3 className="text-sm font-semibold flex items-center gap-2 mb-3">
          <Zap className="h-4 w-4 text-amber-500" />
          Niveaux de fidélité
        </h3>
        <div className="space-y-2">
          {tierData.map((tier) => (
            <TierCard
              key={tier.name}
              tier={tier}
              isActive={tier.name === data.tier}
              isUnlocked={tierData.indexOf(tier) <= currentTierIndex}
            />
          ))}
        </div>
      </motion.section>

      {/* Recent Transactions */}
      <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Clock className="h-4 w-4 text-emerald-500" />
            Historique des points
          </h3>
          <Button variant="ghost" size="sm" className="text-xs text-muted-foreground h-7 px-2" onClick={refetch}>
            Actualiser
          </Button>
        </div>
        <Card>
          <CardContent className="p-4">
            {data.recentTransactions.length > 0 ? (
              <ScrollArea className="max-h-64 mova-scrollbar">
                <div className="divide-y divide-border">
                  {data.recentTransactions.map((tx) => (
                    <TransactionItem key={tx.id} transaction={tx} />
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <Gift className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">Aucune transaction</p>
                <p className="text-xs mt-1">Complétez des courses pour gagner des points !</p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.section>

      {/* Demo earn button (dev mode) */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
        <Button
          variant="outline"
          className="w-full border-dashed"
          onClick={handleDemoEarn}
        >
          <Zap className="h-4 w-4 mr-2" />
          Simuler +25 points (démo)
        </Button>
      </motion.div>

      {/* Fallback indicator */}
      {error && (
        <p className="text-xs text-muted-foreground text-center">
          {error}
        </p>
      )}
    </div>
  );
}

// ─── Loading skeleton ────────────────────────────────────────────────

function LoyaltyPanelSkeleton() {
  return (
    <div className="space-y-5">
      <Card className="overflow-hidden border-0 shadow-xl">
        <div className="mova-gradient p-5 text-white">
          <Skeleton className="h-4 w-28 bg-white/20 mb-4" />
          <Skeleton className="h-10 w-40 bg-white/20 mb-2" />
          <Skeleton className="h-3 w-48 bg-white/10" />
          <div className="grid grid-cols-3 gap-3 mt-4">
            <Skeleton className="h-8 w-full bg-white/10" />
            <Skeleton className="h-8 w-full bg-white/10" />
            <Skeleton className="h-8 w-full bg-white/10" />
          </div>
        </div>
        <CardContent className="p-4">
          <Skeleton className="h-2.5 w-full mb-2" />
          <Skeleton className="h-3 w-40" />
        </CardContent>
      </Card>

      {[1, 2, 3].map((i) => (
        <Card key={i}>
          <CardContent className="p-4 space-y-2">
            <Skeleton className="h-4 w-32" />
            {[1, 2, 3].map((j) => (
              <div key={j} className="flex items-center gap-2.5">
                <Skeleton className="h-5 w-5 rounded-full" />
                <Skeleton className="h-4 flex-1" />
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
