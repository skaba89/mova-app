'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAppStore } from '@/lib/mova/store'
import { formatGNF } from '@/lib/mova/api'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  ArrowLeft,
  UserPlus,
  Copy,
  Check,
  Share2,
  MessageCircle,
  Gift,
  Trophy,
  Users,
  Star,
  Crown,
  Medal,
  ChevronRight,
  Zap,
  Phone,
  TrendingUp,
  Clock,
  Loader2,
} from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────

interface ReferralStats {
  totalReferred: number
  earnedTotal: number
  paidTotal: number
  pendingTotal: number
  currency: string
}

interface ReferredUser {
  id: string
  referredUser: {
    id: string
    name: string
    phone: string
  }
  bonusAmount: number
  isPaid: boolean
  referredAt: string
}

interface LeaderboardEntry {
  rank: number
  user: {
    id: string
    name: string
    phone?: string
    avatar?: string | null
  } | null
  totalReferred: number
  totalEarned: number
  totalPaid: number
  referralCode: string | null
}

// ─── Helper Functions ─────────────────────────────────────────────────────

function generateReferralCode(name: string): string {
  const prefix = name.replace(/\s/g, '').slice(0, 4).toUpperCase()
  const digits = Math.floor(1000 + Math.random() * 9000)
  return `${prefix}${digits}`
}

function getRankIcon(rank: number) {
  if (rank === 1) return <Crown className="h-5 w-5 text-amber-500" />
  if (rank === 2) return <Medal className="h-5 w-5 text-gray-400" />
  if (rank === 3) return <Medal className="h-5 w-5 text-amber-700" />
  return <span className="text-sm font-bold text-muted-foreground w-5 text-center">{rank}</span>
}

function getRankBg(rank: number) {
  if (rank === 1) return 'bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800'
  if (rank === 2) return 'bg-gray-50 border-gray-200 dark:bg-gray-800/50 dark:border-gray-700'
  if (rank === 3) return 'bg-orange-50 border-orange-200 dark:bg-orange-900/20 dark:border-orange-800'
  return ''
}

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const days = Math.floor(diff / 86400000)
  if (days < 1) return "Aujourd'hui"
  if (days === 1) return 'Hier'
  if (days < 7) return `Il y a ${days} jours`
  if (days < 30) return `Il y a ${Math.floor(days / 7)} semaine${Math.floor(days / 7) > 1 ? 's' : ''}`
  return `Il y a ${Math.floor(days / 30)} mois`
}

// ─── Step Card ────────────────────────────────────────────────────────────

function StepCard({
  step,
  title,
  description,
  icon,
}: {
  step: number
  title: string
  description: string
  icon: React.ReactNode
}) {
  return (
    <div className="flex gap-3">
      <div className="flex flex-col items-center">
        <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
          {icon}
        </div>
        {step < 3 && (
          <div className="w-0.5 flex-1 bg-emerald-200 dark:bg-emerald-800 mt-2" />
        )}
      </div>
      <div className="pb-6">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Étape {step}</span>
        </div>
        <p className="text-sm font-semibold text-foreground">{title}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────

export default function ReferralView() {
  const { user, goBack } = useAppStore()
  const [mounted, setMounted] = useState(false)
  const [copied, setCopied] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  const [referralCode, setReferralCode] = useState('')
  const [stats, setStats] = useState<ReferralStats>({
    totalReferred: 0, earnedTotal: 0, paidTotal: 0, pendingTotal: 0, currency: 'GNF',
  })
  const [referrals, setReferrals] = useState<ReferredUser[]>([])
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([])

  const [isLoadingStats, setIsLoadingStats] = useState(true)
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(true)

  useEffect(() => {
    queueMicrotask(() => setMounted(true))
  }, [])

  // Generate referral code from user name
  useEffect(() => {
    if (user?.name) {
      setReferralCode(generateReferralCode(user.name))
    }
  }, [user?.name])

  // Fetch user referral data
  const fetchReferralData = useCallback(async () => {
    if (!user?.id) return
    setIsLoadingStats(true)
    try {
      const res = await fetch(`/api/mova/referrals/${user.id}`)
      const json = await res.json()
      if (json.success && json.data) {
        setStats(json.data.stats || {
          totalReferred: 0, earnedTotal: 0, paidTotal: 0, pendingTotal: 0, currency: 'GNF',
        })
        setReferrals(json.data.referrals || [])
        // Use server-generated code if available
        if (json.data.referralCode) {
          setReferralCode(json.data.referralCode)
        }
      }
    } catch {
      // Silent fail - use defaults
    } finally {
      setIsLoadingStats(false)
    }
  }, [user?.id])

  // Fetch leaderboard
  const fetchLeaderboard = useCallback(async () => {
    setIsLoadingLeaderboard(true)
    try {
      const res = await fetch('/api/mova/referrals/leaderboard')
      const json = await res.json()
      if (json.success && json.data) {
        setLeaderboard(json.data)
      }
    } catch {
      // Silent fail
    } finally {
      setIsLoadingLeaderboard(false)
    }
  }, [])

  useEffect(() => {
    if (mounted) {
      fetchReferralData()
      fetchLeaderboard()
    }
  }, [mounted, fetchReferralData, fetchLeaderboard])

  // Copy code
  const handleCopyCode = () => {
    navigator.clipboard.writeText(referralCode).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  // Copy share link
  const handleCopyLink = () => {
    const link = `https://mova.gn/parrainage/${referralCode}`
    navigator.clipboard.writeText(link).then(() => {
      setCopiedLink(true)
      toast.success('Lien copié !', {
        description: 'Partagez-le avec vos amis.',
      })
      setTimeout(() => setCopiedLink(false), 2000)
    })
  }

  // WhatsApp share
  const handleWhatsAppShare = () => {
    const text = `🚗 Rejoins MOVA et gagne 5,000 GNF avec mon code ${referralCode} !\n\nTélécharge l'app : https://mova.gn`
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank')
  }

  if (!mounted) return null

  const referralLink = `https://mova.gn/parrainage/${referralCode}`

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 mova-glass border-b border-border/50">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" className="rounded-full" onClick={goBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
            <UserPlus className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h1 className="text-lg font-bold text-foreground">Parrainage</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-4 space-y-5">

        {/* Hero Card */}
        <Card className="mova-gradient text-white overflow-hidden shadow-xl shadow-emerald-500/20">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <Gift className="h-5 w-5 text-amber-300" />
              <span className="text-sm font-medium text-white/90">Programme de parrainage</span>
            </div>
            <h2 className="text-xl font-bold mb-1">
              Invitez vos amis, gagnez des récompenses !
            </h2>
            <p className="text-sm text-white/80">
              Chaque ami qui s&apos;inscrit avec votre code vous rapporte 5,000 GNF.
            </p>

            {/* Referral Code Display */}
            <div className="mt-4 flex items-center gap-3">
              <div className="flex-1 bg-white/20 backdrop-blur rounded-lg px-4 py-3 text-center">
                <p className="text-xs text-white/60 mb-0.5">Votre code de parrainage</p>
                <p className="text-2xl font-bold tracking-widest">{referralCode}</p>
              </div>
              <Button
                onClick={handleCopyCode}
                className="bg-white/20 hover:bg-white/30 text-white border border-white/30 backdrop-blur rounded-xl h-12 w-12 p-0 flex items-center justify-center"
              >
                {copied ? <Check className="h-5 w-5" /> : <Copy className="h-5 w-5" />}
              </Button>
            </div>

            {/* Share Buttons */}
            <div className="mt-3 flex gap-2">
              <Button
                variant="ghost"
                className="flex-1 bg-white/15 hover:bg-white/25 text-white border border-white/20 rounded-xl text-xs"
                onClick={handleCopyLink}
              >
                {copiedLink ? <Check className="h-4 w-4 mr-1.5" /> : <Share2 className="h-4 w-4 mr-1.5" />}
                Copier le lien
              </Button>
              <Button
                variant="ghost"
                className="flex-1 bg-[#25D366]/20 hover:bg-[#25D366]/30 text-white border border-[#25D366]/30 rounded-xl text-xs"
                onClick={handleWhatsAppShare}
              >
                <MessageCircle className="h-4 w-4 mr-1.5" />
                WhatsApp
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3">
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Users className="h-4 w-4 text-emerald-500" />
              <span className="text-xs text-muted-foreground">Amis invités</span>
            </div>
            {isLoadingStats ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{stats.totalReferred}</p>
            )}
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="h-4 w-4 text-amber-500" />
              <span className="text-xs text-muted-foreground">Gains totaux</span>
            </div>
            {isLoadingStats ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{formatGNF(stats.earnedTotal)}</p>
            )}
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Check className="h-4 w-4 text-emerald-500" />
              <span className="text-xs text-muted-foreground">Payé</span>
            </div>
            {isLoadingStats ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{formatGNF(stats.paidTotal)}</p>
            )}
          </Card>
          <Card className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Clock className="h-4 w-4 text-amber-500" />
              <span className="text-xs text-muted-foreground">En attente</span>
            </div>
            {isLoadingStats ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <p className="text-2xl font-bold text-amber-600 dark:text-amber-400">{formatGNF(stats.pendingTotal)}</p>
            )}
          </Card>
        </div>

        <Separator />

        {/* Comment ça marche */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <Zap className="h-4 w-4 text-amber-500" />
            <h2 className="text-base font-semibold">Comment ça marche ?</h2>
          </div>
          <Card className="p-4">
            <StepCard
              step={1}
              title="Partagez votre code"
              description="Envoyez votre code de parrainage à vos amis et proches via WhatsApp ou copiez le lien."
              icon={<Share2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />}
            />
            <StepCard
              step={2}
              title="Votre ami s'inscrit"
              description="Votre ami crée un compte MOVA et entre votre code lors de l'inscription."
              icon={<UserPlus className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />}
            />
            <StepCard
              step={3}
              title="Vous recevez 5,000 GNF chacun"
              description="Les deux recevez une récompense de 5,000 GNF une fois la première course terminée."
              icon={<Gift className="h-5 w-5 text-amber-600 dark:text-amber-400" />}
            />
          </Card>
        </section>

        <Separator />

        {/* My Referrals List */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <Users className="h-4 w-4 text-emerald-500" />
            <h2 className="text-base font-semibold">Mes filleuls</h2>
            {!isLoadingStats && referrals.length > 0 && (
              <Badge variant="secondary" className="text-xs ml-auto">
                {referrals.length} ami{referrals.length > 1 ? 's' : ''}
              </Badge>
            )}
          </div>

          {isLoadingStats ? (
            <div className="space-y-2">
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-14 w-full rounded-xl" />
            </div>
          ) : referrals.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-6 text-center">
                <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto mb-3">
                  <UserPlus className="h-7 w-7 text-emerald-500" />
                </div>
                <p className="text-sm font-medium text-foreground">Aucun filleul pour le moment</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Partagez votre code pour commencer à gagner !
                </p>
              </CardContent>
            </Card>
          ) : (
            <ScrollArea className="max-h-96">
              <div className="space-y-2">
                {referrals.map((ref) => (
                  <Card key={ref.id} className="p-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                        <AvatarFallback className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-xs font-bold">
                          {getInitials(ref.referredUser?.name || 'U')}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{ref.referredUser?.name || 'Utilisateur'}</p>
                        <p className="text-xs text-muted-foreground">{timeAgo(ref.referredAt)}</p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                          +{formatGNF(ref.bonusAmount)}
                        </p>
                        <Badge className={`text-[10px] ${ref.isPaid ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'}`}>
                          {ref.isPaid ? 'Payé' : 'En attente'}
                        </Badge>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </section>

        <Separator />

        {/* Leaderboard */}
        <section>
          <div className="flex items-center gap-2 mb-3">
            <Trophy className="h-4 w-4 text-amber-500" />
            <h2 className="text-base font-semibold">Classement des parrains</h2>
          </div>

          {isLoadingLeaderboard ? (
            <div className="space-y-2">
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : leaderboard.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-6 text-center">
                <Trophy className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">
                  Le classement sera bientôt disponible.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-2">
              {leaderboard.map((entry) => {
                const isCurrentUser = entry.user?.id === user?.id
                return (
                  <Card
                    key={entry.rank}
                    className={`p-3 transition-all ${getRankBg(entry.rank)} ${isCurrentUser ? 'ring-2 ring-emerald-500' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 flex items-center justify-center flex-shrink-0">
                        {getRankIcon(entry.rank)}
                      </div>
                      <Avatar className="h-9 w-9">
                        {entry.user?.avatar && <AvatarImage src={entry.user.avatar} />}
                        <AvatarFallback className={`text-xs font-bold ${
                          entry.rank === 1
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                            : entry.rank === 2
                            ? 'bg-gray-100 text-gray-700 dark:bg-gray-800/50 dark:text-gray-400'
                            : entry.rank === 3
                            ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                            : 'bg-muted text-muted-foreground'
                        }`}>
                          {getInitials(entry.user?.name || 'U')}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {entry.user?.name || 'Anonyme'}
                          {isCurrentUser && (
                            <Badge className="ml-1.5 text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                              Vous
                            </Badge>
                          )}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {entry.totalReferred} filleul{entry.totalReferred > 1 ? 's' : ''}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-sm font-bold text-amber-600 dark:text-amber-400">
                          {formatGNF(entry.totalEarned)}
                        </p>
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </section>

        {/* Bottom Info */}
        <Card className="bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center flex-shrink-0">
                <Star className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">
                  Conditions du programme
                </p>
                <ul className="text-xs text-amber-700 dark:text-amber-400 mt-2 space-y-1">
                  <li>• La récompense est créditée après la première course du filleul</li>
                  <li>• Chaque utilisateur peut utiliser un seul code de parrainage</li>
                  <li>• Vous ne pouvez pas utiliser votre propre code</li>
                  <li>• Le programme est limité à 50 parrainages par utilisateur</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
