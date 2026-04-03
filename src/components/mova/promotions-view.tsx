'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAppStore } from '@/lib/mova/store'
import { formatGNF } from '@/lib/mova/api'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  ArrowLeft,
  Gift,
  Tag,
  Clock,
  Copy,
  Check,
  Percent,
  Banknote,
  Ticket,
  Sparkles,
  Loader2,
  CalendarDays,
  Users,
  AlertCircle,
} from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────

interface PromotionItem {
  id: string
  code: string
  title?: string
  description?: string
  discountType?: string
  discountValue?: number
  minAmount?: number | null
  maxDiscount?: number | null
  usageLimit?: number | null
  usageCount?: number
  remainingUses?: number | null
  startDate?: string | null
  endDate?: string | null
  isActive?: boolean
  totalRedemptions?: number
  // Redemption fields
  savings?: number
  redeemedAt?: string
}

interface RedemptionHistory {
  id: string
  code: string
  promotion: {
    id: string
    code: string
    description?: string
    discountType?: string
    discountValue?: number
  }
  savings: number
  redeemedAt: string
}

// ─── Helper Functions ─────────────────────────────────────────────────────

function getPromoStatus(promo: PromotionItem): 'active' | 'expired' | 'used' {
  if (promo.redeemedAt) return 'used'
  if (promo.endDate && new Date(promo.endDate) < new Date()) return 'expired'
  if (promo.isActive === false) return 'expired'
  return 'active'
}

function getStatusBadge(status: 'active' | 'expired' | 'used') {
  switch (status) {
    case 'active':
      return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800 text-xs">Active</Badge>
    case 'used':
      return <Badge className="bg-gray-100 text-gray-600 border-gray-200 dark:bg-gray-800/50 dark:text-gray-400 dark:border-gray-700 text-xs">Utilisé</Badge>
    case 'expired':
      return <Badge className="bg-red-100 text-red-600 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800 text-xs">Expiré</Badge>
  }
}

function formatDate(dateStr?: string | null) {
  if (!dateStr) return null
  return new Date(dateStr).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function getDiscountLabel(promo: PromotionItem) {
  const type = promo.discountType || promo.type
  const value = promo.discountValue ?? promo.value
  if (type === 'percentage') return `-${value}%`
  if (type === 'fixed' || type === 'free_ride') return formatGNF(value)
  return formatGNF(value)
}

// ─── Promo Card ───────────────────────────────────────────────────────────

function PromoCard({ promo, type }: { promo: PromotionItem; type: 'available' | 'used' }) {
  const [copied, setCopied] = useState(false)
  const status = type === 'used' ? 'used' : getPromoStatus(promo)
  const discountLabel = getDiscountLabel(promo)
  const endDate = promo.endDate || promo.expiresAt

  const handleCopy = () => {
    navigator.clipboard.writeText(promo.code).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  const isExpired = status === 'expired'
  const isUsed = status === 'used'

  return (
    <Card className={`overflow-hidden border transition-all ${isExpired || isUsed ? 'opacity-60' : 'mova-card-hover border-emerald-200 dark:border-emerald-800'}`}>
      <CardContent className="p-0">
        <div className="flex">
          {/* Left: discount value */}
          <div className={`w-24 flex flex-col items-center justify-center p-3 ${
            isUsed
              ? 'bg-gray-100 dark:bg-gray-800/50'
              : isExpired
              ? 'bg-red-50 dark:bg-red-900/20'
              : 'mova-gradient'
          }`}>
            {isUsed ? (
              <Check className="h-5 w-5 text-gray-500 mb-1" />
            ) : isExpired ? (
              <AlertCircle className="h-5 w-5 text-red-400 mb-1" />
            ) : (
              <Sparkles className="h-5 w-5 text-white mb-1" />
            )}
            <span className={`text-lg font-bold leading-tight text-center ${isUsed || isExpired ? 'text-gray-500 dark:text-gray-400' : 'text-white'}`}>
              {discountLabel}
            </span>
          </div>

          {/* Right: info */}
          <div className="flex-1 p-3 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <div className="min-w-0">
                <p className="font-semibold text-sm truncate">{promo.title || promo.code}</p>
                <p className="text-xs text-muted-foreground truncate">{promo.description || `Code: ${promo.code}`}</p>
              </div>
              {getStatusBadge(status)}
            </div>

            <div className="flex items-center gap-3 mt-2">
              {endDate && (
                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <CalendarDays className="h-3 w-3" />
                  Expire le {formatDate(endDate)}
                </span>
              )}
              {promo.remainingUses !== null && promo.remainingUses !== undefined && type === 'available' && (
                <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {promo.remainingUses} restantes
                </span>
              )}
              {type === 'used' && promo.savings !== undefined && (
                <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                  Économisé: {formatGNF(promo.savings)}
                </span>
              )}
            </div>

            {/* Copy button for available promos */}
            {!isUsed && !isExpired && (
              <Button
                variant="ghost"
                size="sm"
                className="mt-2 h-7 text-xs text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-900/30 px-2"
                onClick={handleCopy}
              >
                {copied ? <Check className="h-3 w-3 mr-1" /> : <Copy className="h-3 w-3 mr-1" />}
                {copied ? 'Copié !' : promo.code}
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────

export default function PromotionsView() {
  const { user, goBack } = useAppStore()
  const [mounted, setMounted] = useState(false)
  const [promoCode, setPromoCode] = useState('')
  const [isRedeeming, setIsRedeeming] = useState(false)
  const [activePromos, setActivePromos] = useState<PromotionItem[]>([])
  const [usedPromos, setUsedPromos] = useState<RedemptionHistory[]>([])
  const [totalSavings, setTotalSavings] = useState(0)
  const [isLoadingActive, setIsLoadingActive] = useState(true)
  const [isLoadingUsed, setIsLoadingUsed] = useState(true)

  useEffect(() => {
    queueMicrotask(() => setMounted(true))
  }, [])

  // Fetch active promotions
  const fetchActivePromos = useCallback(async () => {
    setIsLoadingActive(true)
    try {
      const res = await fetch('/api/mova/promotions?active=true')
      const json = await res.json()
      if (json.success && json.data) {
        setActivePromos(json.data)
      }
    } catch {
      // Silent fail - use empty state
    } finally {
      setIsLoadingActive(false)
    }
  }, [])

  // Fetch user's redemption history
  const fetchUserRedemptions = useCallback(async () => {
    if (!user?.id) return
    setIsLoadingUsed(true)
    try {
      const res = await fetch(`/api/mova/promotions/user/${user.id}`)
      const json = await res.json()
      if (json.success && json.data) {
        setUsedPromos(json.data.redemptions || [])
        setTotalSavings(json.data.totalSavings || 0)
      }
    } catch {
      // Silent fail
    } finally {
      setIsLoadingUsed(false)
    }
  }, [user?.id])

  useEffect(() => {
    if (mounted) {
      fetchActivePromos()
      fetchUserRedemptions()
    }
  }, [mounted, fetchActivePromos, fetchUserRedemptions])

  // Redeem promo code
  const handleRedeem = useCallback(async () => {
    if (!promoCode.trim() || !user?.id) {
      toast.error('Veuillez entrer un code promotionnel.')
      return
    }

    setIsRedeeming(true)
    try {
      const res = await fetch('/api/mova/promotions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: promoCode.trim().toUpperCase(), userId: user.id }),
      })
      const json = await res.json()

      if (json.success) {
        toast.success('Promotion appliquée !', {
          description: json.data?.message || `Code ${promoCode.toUpperCase()} activé avec succès.`,
        })
        setPromoCode('')
        // Refresh both lists
        fetchActivePromos()
        fetchUserRedemptions()
      } else {
        toast.error('Code invalide', {
          description: json.error || 'Impossible d\'appliquer ce code promotionnel.',
        })
      }
    } catch {
      toast.error('Erreur de connexion. Veuillez réessayer.')
    } finally {
      setIsRedeeming(false)
    }
  }, [promoCode, user?.id, fetchActivePromos, fetchUserRedemptions])

  if (!mounted) return null

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 mova-glass border-b border-border/50">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" className="rounded-full" onClick={goBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
            <Gift className="h-5 w-5 text-amber-600 dark:text-amber-400" />
          </div>
          <h1 className="text-lg font-bold text-foreground">Promotions</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-4 space-y-5">

        {/* Promo Code Input */}
        <Card className="border-emerald-200 dark:border-emerald-800 overflow-hidden">
          <CardContent className="p-4">
            <Label className="text-sm font-semibold mb-2 block">Code promotionnel</Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Ex: BIENVENUE50"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  className="pl-9 h-10 text-sm font-mono uppercase"
                  maxLength={20}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleRedeem()
                  }}
                />
              </div>
              <Button
                className="mova-gradient text-white font-semibold h-10 px-5 shadow-md"
                onClick={handleRedeem}
                disabled={isRedeeming || !promoCode.trim()}
              >
                {isRedeeming ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4 mr-1" />
                )}
                Appliquer
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Savings Summary (if user has redemptions) */}
        {!isLoadingUsed && usedPromos.length > 0 && (
          <Card className="mova-gradient text-white overflow-hidden shadow-lg shadow-emerald-500/20">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                  <Banknote className="h-6 w-6 text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-sm text-white/80">Total économisé</p>
                  <p className="text-2xl font-bold text-white">{formatGNF(totalSavings)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-white/70">Codes utilisés</p>
                  <p className="text-xl font-bold text-white">{usedPromos.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Active Promotions Section */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="h-4 w-4 text-amber-500" />
            <h2 className="text-base font-semibold">Promotions actives</h2>
            {!isLoadingActive && activePromos.length > 0 && (
              <Badge variant="secondary" className="text-xs ml-auto">
                {activePromos.length} disponible{activePromos.length > 1 ? 's' : ''}
              </Badge>
            )}
          </div>

          {isLoadingActive ? (
            <div className="space-y-3">
              <Skeleton className="h-28 w-full rounded-xl" />
              <Skeleton className="h-28 w-full rounded-xl" />
              <Skeleton className="h-28 w-full rounded-xl" />
            </div>
          ) : activePromos.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-8 text-center">
                <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mx-auto mb-3">
                  <Gift className="h-8 w-8 text-amber-500" />
                </div>
                <p className="text-sm font-medium text-foreground">Aucune promotion active</p>
                <p className="text-xs text-muted-foreground mt-1">
                  De nouvelles offres arrivent bientôt !
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {activePromos.map((promo) => (
                <PromoCard key={promo.id} promo={promo} type="available" />
              ))}
            </div>
          )}
        </section>

        <Separator />

        {/* My Used Promotions */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <Ticket className="h-4 w-4 text-emerald-500" />
            <h2 className="text-base font-semibold">Mes codes utilisés</h2>
          </div>

          {isLoadingUsed ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
          ) : usedPromos.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-6 text-center">
                <Clock className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">
                  Vous n&apos;avez pas encore utilisé de code promo.
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Entrez un code ci-dessus pour économiser !
                </p>
              </CardContent>
            </Card>
          ) : (
            <ScrollArea className="max-h-96">
              <div className="space-y-3">
                {usedPromos.map((redemption) => (
                  <PromoCard
                    key={redemption.id}
                    promo={{
                      id: redemption.id,
                      code: redemption.code,
                      title: redemption.promotion?.description || redemption.code,
                      description: `Code: ${redemption.code}`,
                      discountType: redemption.promotion?.discountType,
                      discountValue: redemption.promotion?.discountValue,
                      savings: redemption.savings,
                      redeemedAt: redemption.redeemedAt,
                    }}
                    type="used"
                  />
                ))}
              </div>
            </ScrollArea>
          )}
        </section>

        {/* Info Card */}
        <Card className="bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0">
                <Percent className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  Comment utiliser un code promo ?
                </p>
                <ol className="text-xs text-emerald-600 dark:text-emerald-400 mt-2 space-y-1 list-decimal list-inside">
                  <li>Entrez votre code promotionnel ci-dessus</li>
                  <li>Cliquez sur &quot;Appliquer&quot; pour l&apos;activer</li>
                  <li>La réduction sera appliquée automatiquement</li>
                  <li>Économisez sur vos prochaines courses !</li>
                </ol>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
