'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppStore } from '@/lib/mova/store'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import MobileMoneyTopup from '@/components/mova/mobile-money-topup'
import {
  ArrowLeft,
  Plus,
  ArrowUpRight,
  Send,
  Clock,
  Wallet,
  Gift,
  Users,
  Crown,
  CreditCard,
  Smartphone,
  Building2,
  Copy,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Car,
  Package,
  Star,
  Trophy,
  MessageCircle,
  Phone,
  Link2,
  TrendingUp,
  TrendingDown,
  XCircle,
  CircleDot,
  Sparkles,
  Zap,
  Check,
  ShieldCheck,
  MapPin,
  Banknote,
  ArrowDownLeft,
  ArrowUpLeft,
  Tag,
  Timer,
  UserPlus,
  Heart,
  History,
  Headphones,
  Info,
  BadgeCent,
} from 'lucide-react'

// ── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (amount: number) =>
  new Intl.NumberFormat('fr-GN').format(amount) + ' GNF'

// ── Demo data ────────────────────────────────────────────────────────────────
interface Transaction {
  id: string
  type: 'course' | 'recharge' | 'promo' | 'transfert' | 'cashback' | 'retrait'
  title: string
  description: string
  amount: number
  date: string
  status: 'Terminé' | 'En cours' | 'Échoué'
  ref: string
}

const recentTransactions: Transaction[] = [
  { id: 't1', type: 'course', title: 'Course Aéroport → Kipé', description: 'Trajet premium', amount: -8500, date: "Aujourd'hui, 14:32", status: 'Terminé', ref: 'MOV-2025-0147' },
  { id: 't2', type: 'promo', title: 'Promo: BIENVENUE50', description: 'Réduction 50% 1ère course', amount: 4250, date: "Aujourd'hui, 14:32", status: 'Terminé', ref: 'PROMO-BV50' },
  { id: 't3', type: 'recharge', title: 'Recharge Orange Money', description: 'Via Orange Money', amount: 50000, date: 'Hier, 18:15', status: 'Terminé', ref: 'MOV-2025-0146' },
  { id: 't4', type: 'cashback', title: 'Cashback parrainage', description: 'Ami Mamadi inscrit', amount: 5000, date: 'Hier, 10:00', status: 'Terminé', ref: 'REF-CB-008' },
  { id: 't5', type: 'course', title: 'Course Madina → Dixinn', description: 'Trajet standard', amount: -5000, date: '22 Jan, 09:45', status: 'Terminé', ref: 'MOV-2025-0145' },
  { id: 't6', type: 'transfert', title: 'Transfert à Fatoumata', description: 'Envoyé avec succès', amount: -15000, date: '21 Jan, 16:20', status: 'Terminé', ref: 'MOV-2025-0144' },
  { id: 't7', type: 'promo', title: 'Promo: MOVA10', description: 'Réduction 10%', amount: 1500, date: '20 Jan, 11:30', status: 'Terminé', ref: 'PROMO-M10' },
  { id: 't8', type: 'recharge', title: 'Recharge MTN Mobile Money', description: 'Via MTN', amount: 100000, date: '19 Jan, 08:00', status: 'Terminé', ref: 'MOV-2025-0143' },
  { id: 't9', type: 'course', title: 'Course Kipé → Almamya', description: 'Trajet van', amount: -12000, date: '18 Jan, 20:10', status: 'Terminé', ref: 'MOV-2025-0142' },
  { id: 't10', type: 'retrait', title: 'Retrait via Agent', description: 'Agent Kipé', amount: -30000, date: '17 Jan, 14:00', status: 'Échoué', ref: 'MOV-2025-0141' },
]

const allTransactions: Transaction[] = [
  ...recentTransactions,
  { id: 't11', type: 'course', title: 'Course Centre-ville → Ratoma', description: 'Trajet standard', amount: -6500, date: '16 Jan, 07:30', status: 'Terminé', ref: 'MOV-2025-0140' },
  { id: 't12', type: 'promo', title: 'Promo: RIDEFREE', description: 'Course gratuite', amount: 8000, date: '15 Jan, 19:45', status: 'Terminé', ref: 'PROMO-RF' },
  { id: 't13', type: 'transfert', title: 'Transfert de Ibrahima', description: 'Reçu avec succès', amount: 20000, date: '15 Jan, 12:00', status: 'Terminé', ref: 'MOV-2025-0139' },
  { id: 't14', type: 'recharge', title: 'Recharge Orange Money', description: 'Via Orange Money', amount: 25000, date: '14 Jan, 15:30', status: 'Terminé', ref: 'MOV-2025-0138' },
  { id: 't15', type: 'course', title: 'Course Taady → Hamdallaye', description: 'Trajet premium', amount: -9500, date: '14 Jan, 08:20', status: 'En cours', ref: 'MOV-2025-0137' },
  { id: 't16', type: 'cashback', title: 'Cashback abonnement', description: 'MOVA Essentiel 5%', amount: 2500, date: '13 Jan, 00:00', status: 'Terminé', ref: 'SUB-CB-01' },
  { id: 't17', type: 'course', title: 'Course Belle Vue → Cosa', description: 'Trajet standard', amount: -4500, date: '12 Jan, 17:10', status: 'Terminé', ref: 'MOV-2025-0136' },
  { id: 't18', type: 'transfert', title: 'Transfert à Sekou', description: 'Envoyé avec succès', amount: -10000, date: '11 Jan, 13:45', status: 'Terminé', ref: 'MOV-2025-0135' },
]

interface Promo {
  id: string
  code: string
  title: string
  description: string
  badge?: string
  progress?: { current: number; total: number }
  expiry?: string
  icon: React.ReactNode
}

const activePromos: Promo[] = [
  { id: 'p1', code: 'BIENVENUE50', title: '50% sur votre 1ère course', description: 'Bienvenue sur MOVA! Profitez de 50% de réduction sur votre première course.', badge: 'Nouveau', icon: <Sparkles className="size-5 text-amber-500" /> },
  { id: 'p2', code: 'RIDEFREE', title: 'Course gratuite après 5 courses', description: 'Complétez 5 courses et obtenez une course gratuite!', progress: { current: 3, total: 5 }, icon: <Car className="size-5 text-emerald-500" /> },
  { id: 'p3', code: 'MOVA10', title: '10% de réduction cette semaine', description: 'Valable sur toutes les courses cette semaine.', expiry: '2j 14h', icon: <Timer className="size-5 text-amber-500" /> },
  { id: 'p4', code: 'AMIGO15', title: "15% pour les ami(e)s référés", description: 'Partagez votre code et recevez 15% de réduction.', icon: <UserPlus className="size-5 text-emerald-500" /> },
]

interface Package {
  id: string
  name: string
  description: string
  price: number
  originalPrice: number
  icon: React.ReactNode
  popular?: boolean
}

const packages: Package[] = [
  { id: 'pk1', name: 'Pack Essentiel', description: '5 courses standard', price: 12000, originalPrice: 15000, icon: <Car className="size-6 text-emerald-600" /> },
  { id: 'pk2', name: 'Pack Premium', description: '10 courses premium', price: 65000, originalPrice: 80000, icon: <Crown className="size-6 text-amber-500" />, popular: true },
  { id: 'pk3', name: 'Pack Livraison', description: '5 livraisons', price: 20000, originalPrice: 25000, icon: <Package className="size-6 text-emerald-600" /> },
  { id: 'pk4', name: 'Pack Complet', description: '10 courses + 3 livraisons', price: 85000, originalPrice: 115000, icon: <Zap className="size-6 text-amber-500" /> },
]

const usedPromos = [
  { code: 'NOEL2024', used: '25 Déc 2024', saved: 7500 },
  { code: 'WEEKEND20', used: '15 Jan 2025', saved: 3200 },
]

const leaderboard = [
  { name: 'Mamadou B.', referrals: 24, initials: 'MB' },
  { name: 'Aissatou D.', referrals: 18, initials: 'AD' },
  { name: 'Ibrahima S.', referrals: 15, initials: 'IS' },
  { name: 'Fatoumata C.', referrals: 12, initials: 'FC' },
  { name: 'Abdoulaye K.', referrals: 9, initials: 'AK' },
]

interface Subscription {
  id: string
  name: string
  price: number
  period: string
  features: string[]
  status: 'Actif' | 'Bientôt' | 'Expiré'
  badgeVariant: 'default' | 'secondary' | 'destructive'
}

const subscriptions: Subscription[] = [
  {
    id: 's1',
    name: 'MOVA Essentiel',
    price: 50000,
    period: '/mois',
    features: ['10 courses standard/mois', '5% cashback', 'Support prioritaire'],
    status: 'Actif',
    badgeVariant: 'default',
  },
  {
    id: 's2',
    name: 'MOVA Business',
    price: 150000,
    period: '/mois',
    features: ['Courses illimitées', '10% cashback', 'Priorité de réservation', 'Chauffeur premium', 'Support dédié'],
    status: 'Bientôt',
    badgeVariant: 'secondary',
  },
]

const paymentMethods = [
  { id: 'pm1', type: 'mobile', provider: 'Orange Money', number: '+224 621 00 00 00', isDefault: true, color: 'text-orange-500' },
  { id: 'pm2', type: 'mobile', provider: 'MTN Mobile Money', number: '+224 622 00 00 00', isDefault: false, color: 'text-amber-600' },
]

// ── Sub-components ───────────────────────────────────────────────────────────

function TransactionIcon({ type }: { type: Transaction['type'] }) {
  switch (type) {
    case 'course': return <Car className="size-4 text-emerald-600" />
    case 'recharge': return <ArrowDownLeft className="size-4 text-emerald-600" />
    case 'promo': return <Tag className="size-4 text-amber-500" />
    case 'transfert': return <Send className="size-4 text-emerald-600" />
    case 'cashback': return <Gift className="size-4 text-amber-500" />
    case 'retrait': return <ArrowUpRight className="size-4 text-red-500" />
    default: return <CircleDot className="size-4 text-muted-foreground" />
  }
}

function StatusBadge({ status }: { status: Transaction['status'] }) {
  if (status === 'Terminé') return <Badge variant="default" className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/40 dark:text-emerald-400 text-xs">{status}</Badge>
  if (status === 'En cours') return <Badge variant="secondary" className="bg-amber-100 text-amber-700 hover:bg-amber-100 dark:bg-amber-900/40 dark:text-amber-400 text-xs">{status}</Badge>
  return <Badge variant="destructive" className="text-xs">{status}</Badge>
}

function TransactionCard({ tx, compact = false }: { tx: Transaction; compact?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/50 transition-colors"
    >
      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center">
        <TransactionIcon type={tx.type} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{tx.title}</p>
        {!compact && (
          <p className="text-xs text-muted-foreground truncate">{tx.ref}</p>
        )}
        <p className="text-xs text-muted-foreground">{tx.date}</p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className={`text-sm font-semibold ${tx.amount >= 0 ? 'text-emerald-600' : 'text-red-500'}`}>
          {tx.amount >= 0 ? '+' : ''}{fmt(Math.abs(tx.amount))}
        </span>
        {!compact && <StatusBadge status={tx.status} />}
      </div>
    </motion.div>
  )
}

// ── Main Component ───────────────────────────────────────────────────────────

export default function WalletView() {
  const { user, setView, goBack } = useAppStore()
  const [activeTab, setActiveTab] = useState('wallet')
  const [balance] = useState(250000)
  const [recentChange] = useState({ amount: 15200, isPositive: true })

  // Add funds dialog
  const [addFundsOpen, setAddFundsOpen] = useState(false)
  const [fundAmount, setFundAmount] = useState('')
  const [fundMethod, setFundMethod] = useState('')
  const [fundProvider, setFundProvider] = useState('')

  // Withdraw dialog
  const [withdrawOpen, setWithdrawOpen] = useState(false)
  const [withdrawAmount, setWithdrawAmount] = useState('')

  // Transfer dialog
  const [transferOpen, setTransferOpen] = useState(false)
  const [transferPhone, setTransferPhone] = useState('')
  const [transferAmount, setTransferAmount] = useState('')

  // History filters
  const [historyFilter, setHistoryFilter] = useState('all')
  const [historyPage, setHistoryPage] = useState(1)
  const itemsPerPage = 6

  // Promotions
  const [promoCode, setPromoCode] = useState('')
  const [usedPromosOpen, setUsedPromosOpen] = useState(false)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [countdown, setCountdown] = useState({ days: 2, hours: 14, minutes: 32, seconds: 15 })

  // Referral
  const [referralCode] = useState('ABDO-2025')
  const [copiedReferral, setCopiedReferral] = useState(false)

  // Payment methods
  const [addMethodOpen, setAddMethodOpen] = useState(false)
  const [defaultMethod, setDefaultMethod] = useState('pm1')

  // Mobile Money topup
  const [showMobileMoney, setShowMobileMoney] = useState(false)

  // Countdown timer for MOVA10 promo
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        let { days, hours, minutes, seconds } = prev
        seconds--
        if (seconds < 0) { seconds = 59; minutes-- }
        if (minutes < 0) { minutes = 59; hours-- }
        if (hours < 0) { hours = 23; days-- }
        if (days < 0) return { days: 0, hours: 0, minutes: 0, seconds: 0 }
        return { days, hours, minutes, seconds }
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const handleCopyCode = useCallback((code: string) => {
    navigator.clipboard?.writeText(code).catch(() => { /* fallback */ })
    setCopiedCode(code)
    toast.success(`Code "${code}" copié!`)
    setTimeout(() => setCopiedCode(null), 2000)
  }, [])

  const handleCopyReferral = useCallback(() => {
    navigator.clipboard?.writeText(referralCode).catch(() => { /* fallback */ })
    setCopiedReferral(true)
    toast.success('Code de parrainage copié!')
    setTimeout(() => setCopiedReferral(false), 2000)
  }, [referralCode])

  const handleShareWhatsApp = useCallback(() => {
    const text = `Rejoins MOVA et obtiens 50% de réduction sur ta 1ère course! Utilise mon code: ${referralCode}`
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`
    window.open(url, '_blank')
    toast.success('Lien WhatsApp prêt!')
  }, [referralCode])

  const handleShareSMS = useCallback(() => {
    const text = `Rejoins MOVA et utilise mon code ${referralCode} pour 50% de réduction!`
    const url = `sms:?body=${encodeURIComponent(text)}`
    window.open(url, '_blank')
    toast.success('SMS prêt!')
  }, [referralCode])

  const handleShareLink = useCallback(() => {
    const link = `https://mova.gn/ref/${referralCode}`
    navigator.clipboard?.writeText(link).catch(() => { /* fallback */ })
    toast.success('Lien de parrainage copié!')
  }, [referralCode])

  const handleApplyPromo = useCallback(() => {
    if (!promoCode.trim()) {
      toast.error('Veuillez entrer un code promo')
      return
    }
    toast.success(`Code "${promoCode.toUpperCase()}" appliqué avec succès!`)
    setPromoCode('')
  }, [promoCode])

  const handleAddFunds = useCallback(() => {
    if (!fundAmount || Number(fundAmount) <= 0) {
      toast.error('Veuillez entrer un montant valide')
      return
    }
    if (!fundMethod) {
      toast.error('Veuillez sélectionner une méthode de paiement')
      return
    }
    toast.success(`Recharge de ${fmt(Number(fundAmount))} initiée!`)
    setAddFundsOpen(false)
    setFundAmount('')
    setFundMethod('')
    setFundProvider('')
  }, [fundAmount, fundMethod])

  const handleWithdraw = useCallback(() => {
    if (!withdrawAmount || Number(withdrawAmount) <= 0) {
      toast.error('Veuillez entrer un montant valide')
      return
    }
    if (Number(withdrawAmount) > balance) {
      toast.error('Solde insuffisant')
      return
    }
    toast.success(`Retrait de ${fmt(Number(withdrawAmount))} demandé!`)
    setWithdrawOpen(false)
    setWithdrawAmount('')
  }, [withdrawAmount, balance])

  const handleTransfer = useCallback(() => {
    if (!transferPhone || !transferAmount || Number(transferAmount) <= 0) {
      toast.error('Veuillez remplir tous les champs')
      return
    }
    if (Number(transferAmount) > balance) {
      toast.error('Solde insuffisant')
      return
    }
    toast.success(`Transfert de ${fmt(Number(transferAmount))} envoyé!`)
    setTransferOpen(false)
    setTransferPhone('')
    setTransferAmount('')
  }, [transferPhone, transferAmount, balance])

  const handleSetDefault = useCallback((methodId: string) => {
    setDefaultMethod(methodId)
    const method = paymentMethods.find((m) => m.id === methodId)
    toast.success(`${method?.provider} défini comme méthode par défaut`)
  }, [])

  // Filtered transactions
  const filteredTransactions = allTransactions.filter((tx) => {
    if (historyFilter === 'all') return true
    if (historyFilter === 'recharges') return tx.type === 'recharge'
    if (historyFilter === 'courses') return tx.type === 'course'
    if (historyFilter === 'promos') return tx.type === 'promo' || tx.type === 'cashback'
    if (historyFilter === 'transferts') return tx.type === 'transfert' || tx.type === 'retrait'
    return true
  })

  const totalPages = Math.ceil(filteredTransactions.length / itemsPerPage)
  const paginatedTransactions = filteredTransactions.slice(
    (historyPage - 1) * itemsPerPage,
    historyPage * itemsPerPage,
  )

  // Monthly summary
  const monthlySpent = allTransactions.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0)
  const monthlyReceived = allTransactions.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0)

  const initials = user?.name
    ? user.name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2)
    : 'U'

  return (
    <div className="min-h-screen bg-background">
      {/* ── Top Navigation Bar ──────────────────────────────────────── */}
      <div className="sticky top-0 z-50 mova-glass border-b">
        <div className="max-w-2xl mx-auto flex items-center justify-between px-4 py-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={goBack}
            className="rounded-full"
          >
            <ArrowLeft className="size-5" />
          </Button>
          <h1 className="text-lg font-bold flex items-center gap-2">
            <Wallet className="size-5 text-emerald-600" />
            <span className="mova-gradient-text">MOVA Wallet</span>
          </h1>
          <Avatar className="size-9 border-2 border-emerald-200 dark:border-emerald-800">
            <AvatarFallback className="bg-emerald-100 text-emerald-700 text-xs font-bold dark:bg-emerald-900/50 dark:text-emerald-400">
              {initials}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>

      {/* Mobile Money Top-up Modal */}
      {showMobileMoney && (
        <MobileMoneyTopup
          userId={user?.id || 'demo'}
          userPhone={user?.phone || undefined}
          onSuccess={() => setShowMobileMoney(false)}
          onClose={() => setShowMobileMoney(false)}
        />
      )}

      {/* ── Main Content ────────────────────────────────────────────── */}
      <div className="max-w-2xl mx-auto px-4 py-4 pb-8">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <ScrollArea className="w-full -mx-4 px-4">
            <TabsList className="w-full bg-muted/80 h-auto gap-1 p-1 flex-wrap">
              <TabsTrigger value="wallet" className="flex-1 min-w-[100px] text-xs sm:text-sm data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
                <Wallet className="size-4" />
                <span className="hidden sm:inline ml-1">Portefeuille</span>
                <span className="sm:hidden ml-1">Wallet</span>
              </TabsTrigger>
              <TabsTrigger value="history" className="flex-1 min-w-[100px] text-xs sm:text-sm data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
                <Clock className="size-4" />
                <span className="hidden sm:inline ml-1">Historique</span>
                <span className="sm:hidden ml-1">Historique</span>
              </TabsTrigger>
              <TabsTrigger value="promos" className="flex-1 min-w-[100px] text-xs sm:text-sm data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
                <Gift className="size-4" />
                <span className="hidden sm:inline ml-1">Promotions</span>
                <span className="sm:hidden ml-1">Promos</span>
              </TabsTrigger>
              <TabsTrigger value="referral" className="flex-1 min-w-[100px] text-xs sm:text-sm data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
                <Users className="size-4" />
                <span className="hidden sm:inline ml-1">Parrainage</span>
                <span className="sm:hidden ml-1">Parrainage</span>
              </TabsTrigger>
              <TabsTrigger value="subscriptions" className="flex-1 min-w-[100px] text-xs sm:text-sm data-[state=active]:bg-emerald-600 data-[state=active]:text-white">
                <Crown className="size-4" />
                <span className="hidden sm:inline ml-1">Abonnements</span>
                <span className="sm:hidden ml-1">Abonnements</span>
              </TabsTrigger>
            </TabsList>
          </ScrollArea>

          {/* ── Tab 1: Portefeuille (Wallet) ─────────────────────────── */}
          <TabsContent value="wallet">
            <AnimatePresence mode="wait">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="space-y-5"
              >
                {/* Mobile Money Card */}
                <Card className="overflow-hidden border-0 shadow-lg">
                  <div className="mova-gradient p-5 text-white">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                          <Smartphone className="size-6" />
                        </div>
                        <div>
                          <h3 className="font-bold text-base">Mobile Money</h3>
                          <p className="text-xs text-white/70">Orange Money • MTN MoMo</p>
                        </div>
                      </div>
                      <Button
                        onClick={() => setShowMobileMoney(true)}
                        className="bg-white/20 backdrop-blur-sm hover:bg-white/30 text-white border-0 font-semibold text-sm"
                      >
                        Recharger
                      </Button>
                    </div>
                  </div>
                </Card>

                {/* Retirer Section Placeholder */}
                <Card className="border-dashed border-2 border-amber-300/40 bg-amber-50/50 dark:bg-amber-950/20">
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                      <ArrowUpRight className="size-5 text-amber-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-amber-700 dark:text-amber-400">Retirer des fonds</p>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Info className="size-3" />
                        <span>Disponible via Orange Money et MTN MoMo</span>
                      </div>
                    </div>
                    <BadgeCent className="size-5 text-amber-500" />
                  </CardContent>
                </Card>

                {/* Balance Card */}
                <Card className="overflow-hidden border-0 shadow-lg">
                  <div className="mova-gradient p-6 text-white">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-white/80 flex items-center gap-1">
                        <Wallet className="size-4" />
                        Solde disponible
                      </span>
                      <span className={`text-xs flex items-center gap-1 px-2 py-0.5 rounded-full ${recentChange.isPositive ? 'bg-white/20 text-green-100' : 'bg-red-500/30 text-red-100'}`}>
                        {recentChange.isPositive ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
                        {recentChange.isPositive ? '+' : '-'}{fmt(recentChange.amount)}
                      </span>
                    </div>
                    <p className="text-4xl font-bold tracking-tight">
                      {fmt(balance)}
                    </p>
                    <p className="text-xs text-white/60 mt-2">
                      Dernière mise à jour: Aujourd&apos;hui, 14:32
                    </p>
                  </div>
                </Card>

                {/* Quick Actions */}
                <div className="grid grid-cols-4 gap-3">
                  <Dialog open={addFundsOpen} onOpenChange={setAddFundsOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="flex flex-col items-center gap-2 h-auto py-4 rounded-xl mova-card-hover border-emerald-200 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:border-emerald-300">
                        <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                          <Plus className="size-5 text-emerald-600" />
                        </div>
                        <span className="text-xs font-medium">Ajouter</span>
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <ArrowDownLeft className="size-5 text-emerald-600" />
                          Ajouter des fonds
                        </DialogTitle>
                        <DialogDescription>Rechargez votre portefeuille MOVA</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-2">
                        <div>
                          <label className="text-sm font-medium mb-1.5 block">Montant (GNF)</label>
                          <Input
                            type="number"
                            placeholder="Ex: 50000"
                            value={fundAmount}
                            onChange={(e) => setFundAmount(e.target.value)}
                            className="text-lg"
                          />
                          <div className="flex gap-2 mt-2">
                            {[10000, 25000, 50000, 100000].map((amt) => (
                              <Button
                                key={amt}
                                variant="outline"
                                size="sm"
                                className="text-xs flex-1"
                                onClick={() => setFundAmount(String(amt))}
                              >
                                {(amt / 1000)}K
                              </Button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1.5 block">Méthode de paiement</label>
                          <Select value={fundMethod} onValueChange={setFundMethod}>
                            <SelectTrigger>
                              <SelectValue placeholder="Choisir une méthode" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="mobile_money">
                                <span className="flex items-center gap-2">
                                  <Smartphone className="size-4" />
                                  Mobile Money
                                </span>
                              </SelectItem>
                              <SelectItem value="carte">
                                <span className="flex items-center gap-2">
                                  <CreditCard className="size-4" />
                                  Carte bancaire
                                </span>
                              </SelectItem>
                              <SelectItem value="agent">
                                <span className="flex items-center gap-2">
                                  <Building2 className="size-4" />
                                  Agent MOVA
                                </span>
                              </SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        {fundMethod === 'mobile_money' && (
                          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}>
                            <label className="text-sm font-medium mb-1.5 block">Opérateur</label>
                            <Select value={fundProvider} onValueChange={setFundProvider}>
                              <SelectTrigger>
                                <SelectValue placeholder="Choisir un opérateur" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="orange">Orange Money</SelectItem>
                                <SelectItem value="mtn">MTN Mobile Money</SelectItem>
                              </SelectContent>
                            </Select>
                          </motion.div>
                        )}
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setAddFundsOpen(false)}>Annuler</Button>
                        <Button onClick={handleAddFunds} className="bg-emerald-600 hover:bg-emerald-700">
                          Confirmer la recharge
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>

                  <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="flex flex-col items-center gap-2 h-auto py-4 rounded-xl mova-card-hover border-emerald-200 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:border-emerald-300">
                        <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center">
                          <ArrowUpRight className="size-5 text-amber-600" />
                        </div>
                        <span className="text-xs font-medium">Retirer</span>
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <ArrowUpRight className="size-5 text-amber-600" />
                          Retirer des fonds
                        </DialogTitle>
                        <DialogDescription>Retirez vers votre Mobile Money</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-2">
                        <div>
                          <label className="text-sm font-medium mb-1.5 block">Montant (GNF)</label>
                          <Input
                            type="number"
                            placeholder="Ex: 20000"
                            value={withdrawAmount}
                            onChange={(e) => setWithdrawAmount(e.target.value)}
                            className="text-lg"
                            max={balance}
                          />
                          <p className="text-xs text-muted-foreground mt-1">Solde disponible: {fmt(balance)}</p>
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1.5 block">Méthode de retrait</label>
                          <Select defaultValue="orange">
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="orange">Orange Money</SelectItem>
                              <SelectItem value="mtn">MTN Mobile Money</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setWithdrawOpen(false)}>Annuler</Button>
                        <Button onClick={handleWithdraw} className="bg-amber-600 hover:bg-amber-700">
                          Confirmer le retrait
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>

                  <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="flex flex-col items-center gap-2 h-auto py-4 rounded-xl mova-card-hover border-emerald-200 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:border-emerald-300">
                        <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                          <Send className="size-5 text-emerald-600" />
                        </div>
                        <span className="text-xs font-medium">Transférer</span>
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                          <Send className="size-5 text-emerald-600" />
                          Transférer à un utilisateur
                        </DialogTitle>
                        <DialogDescription>Envoyez de l&apos;argent à un autre utilisateur MOVA</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-2">
                        <div>
                          <label className="text-sm font-medium mb-1.5 block">Numéro du destinataire</label>
                          <Input
                            placeholder="+224 6XX XX XX XX"
                            value={transferPhone}
                            onChange={(e) => setTransferPhone(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-1.5 block">Montant (GNF)</label>
                          <Input
                            type="number"
                            placeholder="Ex: 10000"
                            value={transferAmount}
                            onChange={(e) => setTransferAmount(e.target.value)}
                            className="text-lg"
                          />
                          <p className="text-xs text-muted-foreground mt-1">Solde disponible: {fmt(balance)}</p>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setTransferOpen(false)}>Annuler</Button>
                        <Button onClick={handleTransfer} className="bg-emerald-600 hover:bg-emerald-700">
                          Envoyer
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>

                  <Button
                    variant="outline"
                    className="flex flex-col items-center gap-2 h-auto py-4 rounded-xl mova-card-hover border-emerald-200 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 hover:border-emerald-300"
                    onClick={() => setActiveTab('history')}
                  >
                    <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                      <Clock className="size-5 text-emerald-600" />
                    </div>
                    <span className="text-xs font-medium">Historique</span>
                  </Button>
                </div>

                {/* Recent Transactions */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Clock className="size-4 text-emerald-600" />
                      Transactions récentes
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-0 pb-2">
                    <ScrollArea className="max-h-[400px] mova-scrollbar">
                      <div className="divide-y">
                        {recentTransactions.map((tx) => (
                          <TransactionCard key={tx.id} tx={tx} compact />
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              </motion.div>
            </AnimatePresence>
          </TabsContent>

          {/* ── Tab 2: Historique (History) ──────────────────────────── */}
          <TabsContent value="history">
            <AnimatePresence mode="wait">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="space-y-5"
              >
                {/* Monthly Summary */}
                <div className="grid grid-cols-2 gap-3">
                  <Card className="border-emerald-200 dark:border-emerald-800">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <ArrowUpLeft className="size-4 text-red-500" />
                        <span className="text-xs text-muted-foreground">Dépensé ce mois</span>
                      </div>
                      <p className="text-lg font-bold text-red-600">{fmt(monthlySpent)}</p>
                    </CardContent>
                  </Card>
                  <Card className="border-emerald-200 dark:border-emerald-800">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-2 mb-1">
                        <ArrowDownLeft className="size-4 text-emerald-600" />
                        <span className="text-xs text-muted-foreground">Reçu ce mois</span>
                      </div>
                      <p className="text-lg font-bold text-emerald-600">{fmt(monthlyReceived)}</p>
                    </CardContent>
                  </Card>
                </div>

                {/* Filters */}
                <div className="flex gap-2 flex-wrap">
                  {[
                    { key: 'all', label: 'Tous' },
                    { key: 'recharges', label: 'Recharges' },
                    { key: 'courses', label: 'Courses' },
                    { key: 'promos', label: 'Promos' },
                    { key: 'transferts', label: 'Transferts' },
                  ].map((f) => (
                    <Button
                      key={f.key}
                      size="sm"
                      variant={historyFilter === f.key ? 'default' : 'outline'}
                      className={
                        historyFilter === f.key
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-xs'
                          : 'text-xs'
                      }
                      onClick={() => { setHistoryFilter(f.key); setHistoryPage(1) }}
                    >
                      {f.label}
                    </Button>
                  ))}
                </div>

                {/* Transaction List */}
                <Card>
                  <CardContent className="p-0">
                    {paginatedTransactions.length > 0 ? (
                      <div className="divide-y">
                        {paginatedTransactions.map((tx) => (
                          <TransactionCard key={tx.id} tx={tx} />
                        ))}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                        <Clock className="size-10 mb-2 opacity-40" />
                        <p className="text-sm">Aucune transaction trouvée</p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-8"
                      disabled={historyPage === 1}
                      onClick={() => setHistoryPage((p) => p - 1)}
                    >
                      <ChevronLeft className="size-4" />
                    </Button>
                    <span className="text-sm text-muted-foreground">
                      {historyPage} / {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-8"
                      disabled={historyPage === totalPages}
                      onClick={() => setHistoryPage((p) => p + 1)}
                    >
                      <ChevronRight className="size-4" />
                    </Button>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </TabsContent>

          {/* ── Tab 3: Promotions (Promotions) ──────────────────────── */}
          <TabsContent value="promos">
            <AnimatePresence mode="wait">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="space-y-5"
              >
                {/* Header */}
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center">
                    <motion.div
                      animate={{ rotate: [0, 15, -15, 0] }}
                      transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
                    >
                      <Gift className="size-6 text-amber-500" />
                    </motion.div>
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">Offres spéciales</h2>
                    <p className="text-sm text-muted-foreground">Profitez des meilleures offres MOVA</p>
                  </div>
                </div>

                {/* Active Promos — Horizontal Scroll */}
                <div>
                  <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <Sparkles className="size-4 text-amber-500" />
                    Codes actifs
                  </h3>
                  <ScrollArea className="w-full">
                    <div className="flex gap-3 pb-2" style={{ minWidth: 'max-content' }}>
                      {activePromos.map((promo) => (
                        <Card
                          key={promo.id}
                          className="w-[280px] flex-shrink-0 mova-card-hover border-emerald-200 dark:border-emerald-800"
                        >
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between mb-2">
                              <div className="flex items-center gap-2">
                                {promo.icon}
                                <Badge variant="outline" className="font-mono text-xs border-amber-300 text-amber-700 dark:border-amber-700 dark:text-amber-400">
                                  {promo.code}
                                </Badge>
                              </div>
                              {promo.badge && (
                                <Badge className="bg-amber-500 text-white text-xs hover:bg-amber-500">
                                  {promo.badge}
                                </Badge>
                              )}
                            </div>
                            <p className="font-semibold text-sm mb-1">{promo.title}</p>
                            <p className="text-xs text-muted-foreground mb-3">{promo.description}</p>

                            {promo.progress && (
                              <div className="space-y-1">
                                <div className="flex justify-between text-xs">
                                  <span className="text-muted-foreground">Progression</span>
                                  <span className="font-medium text-emerald-600">{promo.progress.current}/{promo.progress.total}</span>
                                </div>
                                <Progress value={(promo.progress.current / promo.progress.total) * 100} className="h-2 [&>[data-slot=progress-indicator]]:bg-gradient-to-r [&>[data-slot=progress-indicator]]:from-emerald-500 [&>[data-slot=progress-indicator]]:to-amber-500" />
                              </div>
                            )}

                            {promo.expiry && (
                              <div className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400 mt-2">
                                <Timer className="size-3" />
                                <span>
                                  {promo.code === 'MOVA10'
                                    ? `${countdown.days}j ${String(countdown.hours).padStart(2, '0')}h ${String(countdown.minutes).padStart(2, '0')}m ${String(countdown.seconds).padStart(2, '0')}s`
                                    : promo.expiry}
                                </span>
                              </div>
                            )}

                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full mt-3 text-xs border-emerald-200 hover:bg-emerald-50 dark:border-emerald-800 dark:hover:bg-emerald-900/20"
                              onClick={() => handleCopyCode(promo.code)}
                            >
                              {copiedCode === promo.code ? (
                                <>
                                  <Check className="size-3 mr-1" />
                                  Copié!
                                </>
                              ) : (
                                <>
                                  <Copy className="size-3 mr-1" />
                                  Copier le code
                                </>
                              )}
                            </Button>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </ScrollArea>
                </div>

                {/* Promo Code Input */}
                <Card>
                  <CardContent className="p-4">
                    <label className="text-sm font-semibold mb-2 block">Entrer un code promo</label>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Ex: PROMO2025"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                        className="flex-1 uppercase"
                      />
                      <Button
                        onClick={handleApplyPromo}
                        className="bg-emerald-600 hover:bg-emerald-700 whitespace-nowrap"
                      >
                        Appliquer
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Available Packages */}
                <div>
                  <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <Package className="size-4 text-emerald-600" />
                    Packs disponibles
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {packages.map((pkg) => (
                      <Card
                        key={pkg.id}
                        className="mova-card-hover border-emerald-200 dark:border-emerald-800 relative overflow-hidden"
                      >
                        {pkg.popular && (
                          <div className="absolute top-0 right-0 bg-amber-500 text-white text-xs px-3 py-1 rounded-bl-xl font-medium">
                            Populaire
                          </div>
                        )}
                        <CardContent className="p-4">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center">
                              {pkg.icon}
                            </div>
                            <div>
                              <p className="font-semibold text-sm">{pkg.name}</p>
                              <p className="text-xs text-muted-foreground">{pkg.description}</p>
                            </div>
                          </div>
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-lg font-bold text-emerald-600">{fmt(pkg.price)}</span>
                              <span className="text-xs text-muted-foreground line-through ml-2">{fmt(pkg.originalPrice)}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 text-xs dark:bg-emerald-900/40 dark:text-emerald-400">
                                -{Math.round(((pkg.originalPrice - pkg.price) / pkg.originalPrice) * 100)}%
                              </Badge>
                            </div>
                          </div>
                          <Button
                            className="w-full mt-3 text-xs bg-emerald-600 hover:bg-emerald-700"
                            onClick={() => toast.success(`Pack "${pkg.name}" ajouté!`)}
                          >
                            Acheter
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>

                {/* Used Promos */}
                <Collapsible open={usedPromosOpen} onOpenChange={setUsedPromosOpen}>
                  <CollapsibleTrigger asChild>
                    <Button
                      variant="ghost"
                      className="w-full flex items-center justify-between text-sm font-medium py-3"
                    >
                      <span className="flex items-center gap-2">
                        <History className="size-4 text-muted-foreground" />
                        Mes codes promo utilisés
                        <Badge variant="secondary" className="text-xs">{usedPromos.length}</Badge>
                      </span>
                      <ChevronDown className={`size-4 transition-transform ${usedPromosOpen ? 'rotate-180' : ''}`} />
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <Card>
                      <CardContent className="p-0">
                        <div className="divide-y">
                          {usedPromos.map((promo) => (
                            <div key={promo.code} className="flex items-center justify-between px-4 py-3">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                                  <Tag className="size-4 text-muted-foreground" />
                                </div>
                                <div>
                                  <p className="text-sm font-medium font-mono">{promo.code}</p>
                                  <p className="text-xs text-muted-foreground">Utilisé le {promo.used}</p>
                                </div>
                              </div>
                              <Badge variant="secondary" className="text-xs text-emerald-600">
                                Économisé {fmt(promo.saved)}
                              </Badge>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  </CollapsibleContent>
                </Collapsible>
              </motion.div>
            </AnimatePresence>
          </TabsContent>

          {/* ── Tab 4: Parrainage (Referral) ─────────────────────────── */}
          <TabsContent value="referral">
            <AnimatePresence mode="wait">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="space-y-5"
              >
                {/* Referral Hero Card */}
                <Card className="overflow-hidden border-0 shadow-lg">
                  <div className="mova-gradient p-6 text-white">
                    <div className="flex items-center gap-2 mb-3">
                      <Users className="size-5" />
                      <h2 className="text-lg font-bold">Invitez vos amis</h2>
                    </div>
                    <p className="text-white/90 mb-4 text-sm">
                      Gagnez des courses gratuites pour chaque ami(e) qui rejoint MOVA!
                    </p>

                    <div className="bg-white/15 rounded-xl p-4 backdrop-blur-sm">
                      <p className="text-xs text-white/70 mb-1">Votre code de parrainage</p>
                      <div className="flex items-center gap-3">
                        <p className="text-2xl font-bold font-mono tracking-wider flex-1">
                          {referralCode}
                        </p>
                        <Button
                          size="icon"
                          variant="secondary"
                          className="rounded-full size-10 bg-white/20 hover:bg-white/30 border-0 text-white"
                          onClick={handleCopyReferral}
                        >
                          {copiedReferral ? <Check className="size-4" /> : <Copy className="size-4" />}
                        </Button>
                      </div>
                    </div>

                    <div className="mt-4">
                      <p className="text-xs text-white/70 mb-2">Partager via</p>
                      <div className="flex gap-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="bg-white/15 border-white/30 text-white hover:bg-white/25 hover:text-white"
                          onClick={handleShareWhatsApp}
                        >
                          <MessageCircle className="size-4 mr-1.5" />
                          WhatsApp
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="bg-white/15 border-white/30 text-white hover:bg-white/25 hover:text-white"
                          onClick={handleShareSMS}
                        >
                          <Phone className="size-4 mr-1.5" />
                          SMS
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="bg-white/15 border-white/30 text-white hover:bg-white/25 hover:text-white"
                          onClick={handleShareLink}
                        >
                          <Link2 className="size-4 mr-1.5" />
                          Copier
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>

                {/* Referral Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: 'Amis invités', value: '8', icon: <UserPlus className="size-4 text-emerald-600" />, color: 'text-emerald-600' },
                    { label: 'Amis inscrits', value: '5', icon: <CheckCircle2 className="size-4 text-amber-500" />, color: 'text-amber-500' },
                    { label: 'Courses gagnées', value: '3', icon: <Car className="size-4 text-emerald-600" />, color: 'text-emerald-600' },
                    { label: 'Gains totaux', value: '45,000 GNF', icon: <Banknote className="size-4 text-amber-500" />, color: 'text-amber-500' },
                  ].map((stat) => (
                    <Card key={stat.label} className="mova-card-hover">
                      <CardContent className="p-3 text-center">
                        <div className="flex justify-center mb-1">{stat.icon}</div>
                        <p className={`text-lg font-bold ${stat.color}`}>{stat.value}</p>
                        <p className="text-xs text-muted-foreground">{stat.label}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* How It Works */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Sparkles className="size-4 text-amber-500" />
                      Comment ça marche?
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {[
                      {
                        step: 1,
                        title: 'Invitez vos ami(e)s',
                        desc: 'Partagez votre code de parrainage via WhatsApp, SMS ou lien.',
                        icon: <Send className="size-5 text-emerald-600" />,
                      },
                      {
                        step: 2,
                        title: "Ils s'inscrivent",
                        desc: "Votre ami(e) reçoit 50% de réduction sur sa 1ère course.",
                        icon: <UserPlus className="size-5 text-amber-500" />,
                      },
                      {
                        step: 3,
                        title: 'Vous gagnez tous les deux',
                        desc: 'Vous recevez 1 course gratuite pour chaque ami(e) qui complète 3 courses.',
                        icon: <Gift className="size-5 text-emerald-600" />,
                      },
                    ].map((item, idx) => (
                      <div key={item.step} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
                            {item.icon}
                          </div>
                          {idx < 2 && (
                            <div className="w-0.5 flex-1 bg-emerald-200 dark:bg-emerald-800 mt-1" />
                          )}
                        </div>
                        <div className="pb-4">
                          <p className="font-semibold text-sm">{item.title}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* Referral Leaderboard */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Trophy className="size-4 text-amber-500" />
                      Classement parrains — ce mois
                    </CardTitle>
                    <CardDescription>Top 5 des meilleurs parrains</CardDescription>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="divide-y">
                      {leaderboard.map((user, idx) => (
                        <motion.div
                          key={user.name}
                          initial={{ opacity: 0, x: -12 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className="flex items-center gap-3 px-4 py-3"
                        >
                          <span className={`text-sm font-bold w-6 text-center ${idx === 0 ? 'text-amber-500' : idx === 1 ? 'text-gray-400' : idx === 2 ? 'text-amber-700' : 'text-muted-foreground'}`}>
                            #{idx + 1}
                          </span>
                          <Avatar className="size-8">
                            <AvatarFallback className={`text-xs font-bold ${idx === 0 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400' : idx === 1 ? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400' : idx === 2 ? 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-500' : 'bg-muted text-muted-foreground'}`}>
                              {user.initials}
                            </AvatarFallback>
                          </Avatar>
                          <span className="flex-1 text-sm font-medium">{user.name}</span>
                          <div className="flex items-center gap-1">
                            <Users className="size-3.5 text-muted-foreground" />
                            <span className="text-sm font-semibold">{user.referrals}</span>
                          </div>
                          {idx === 0 && <Trophy className="size-4 text-amber-500" />}
                        </motion.div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </AnimatePresence>
          </TabsContent>

          {/* ── Tab 5: Abonnements (Subscriptions) ───────────────────── */}
          <TabsContent value="subscriptions">
            <AnimatePresence mode="wait">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="space-y-5"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                    <Crown className="size-6 text-emerald-600" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">Abonnements</h2>
                    <p className="text-sm text-muted-foreground">Gérez vos forfaits MOVA</p>
                  </div>
                </div>

                {/* Current Subscriptions */}
                <div className="space-y-3">
                  {subscriptions.map((sub) => (
                    <Card
                      key={sub.id}
                      className="mova-card-hover border-emerald-200 dark:border-emerald-800 overflow-hidden"
                    >
                      <CardContent className="p-0">
                        <div className="flex items-center justify-between p-4 pb-2">
                          <div className="flex items-center gap-3">
                            <div className="w-11 h-11 rounded-xl mova-gradient flex items-center justify-center">
                              <Crown className="size-5 text-white" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-semibold">{sub.name}</p>
                                <Badge
                                  variant={sub.badgeVariant === 'default' ? 'default' : 'secondary'}
                                  className={
                                    sub.badgeVariant === 'default'
                                      ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/40 dark:text-emerald-400 text-xs'
                                      : 'text-xs'
                                  }
                                >
                                  {sub.status}
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                {fmt(sub.price)}<span className="text-muted-foreground">{sub.period}</span>
                              </p>
                            </div>
                          </div>
                          <span className="text-xl font-bold text-emerald-600">{fmt(sub.price)}</span>
                        </div>
                        <Separator />
                        <div className="p-4 pt-3">
                          <ul className="space-y-1.5">
                            {sub.features.map((feat) => (
                              <li key={feat} className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Check className="size-3.5 text-emerald-500 flex-shrink-0" />
                                {feat}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {/* Plans Comparison */}
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Comparaison des forfaits</CardTitle>
                  </CardHeader>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b bg-muted/50">
                            <th className="text-left p-3 font-medium text-muted-foreground">Fonctionnalité</th>
                            <th className="text-center p-3 font-medium">Essentiel</th>
                            <th className="text-center p-3 font-medium">Business</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {[
                            { feature: 'Courses/mois', essentiel: '10', business: 'Illimité' },
                            { feature: 'Cashback', essentiel: '5%', business: '10%' },
                            { feature: 'Priorité réservation', essentiel: false, business: true },
                            { feature: 'Chauffeur premium', essentiel: false, business: true },
                            { feature: 'Support prioritaire', essentiel: true, business: true },
                            { feature: 'Support dédié', essentiel: false, business: true },
                            { feature: 'Livraison incluse', essentiel: false, business: '3/mois' },
                          ].map((row) => (
                            <tr key={row.feature}>
                              <td className="p-3 text-muted-foreground">{row.feature}</td>
                              <td className="p-3 text-center">
                                {typeof row.essentiel === 'boolean' ? (
                                  row.essentiel
                                    ? <Check className="size-4 text-emerald-500 mx-auto" />
                                    : <XCircle className="size-4 text-muted-foreground/40 mx-auto" />
                                ) : (
                                  <span className="font-medium">{row.essentiel}</span>
                                )}
                              </td>
                              <td className="p-3 text-center">
                                {typeof row.business === 'boolean' ? (
                                  row.business
                                    ? <Check className="size-4 text-emerald-500 mx-auto" />
                                    : <XCircle className="size-4 text-muted-foreground/40 mx-auto" />
                                ) : (
                                  <span className="font-medium">{row.business}</span>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>

                {/* Mes Avantages */}
                <Card className="border-emerald-200 dark:border-emerald-800">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base flex items-center gap-2">
                      <ShieldCheck className="size-4 text-emerald-600" />
                      Mes avantages — MOVA Essentiel
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        { icon: <Car className="size-4 text-emerald-600" />, label: '10 courses standard/mois', active: true },
                        { icon: <Star className="size-4 text-amber-500" />, label: '5% cashback', active: true },
                        { icon: <Headphones className="size-4 text-emerald-600" />, label: 'Support prioritaire', active: true },
                        { icon: <Crown className="size-4 text-muted-foreground" />, label: 'Accès premium', active: false },
                        { icon: <Package className="size-4 text-muted-foreground" />, label: 'Livraison incluse', active: false },
                        { icon: <Heart className="size-4 text-muted-foreground" />, label: 'Surprise mensuelle', active: false },
                      ].map((benefit) => (
                        <div
                          key={benefit.label}
                          className={`flex items-center gap-2.5 p-2.5 rounded-lg ${benefit.active ? 'bg-emerald-50 dark:bg-emerald-900/20' : 'bg-muted/50 opacity-50'}`}
                        >
                          {benefit.icon}
                          <span className="text-sm">{benefit.label}</span>
                          {benefit.active && <Check className="size-3.5 text-emerald-500 ml-auto" />}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </AnimatePresence>
          </TabsContent>
        </Tabs>

        {/* ── Payment Methods Section ─────────────────────────────────── */}
        <Separator className="my-6" />
        <div className="space-y-4">
          <h3 className="text-base font-bold flex items-center gap-2">
            <CreditCard className="size-4 text-emerald-600" />
            Méthodes de paiement
          </h3>

          <div className="space-y-2">
            {paymentMethods.map((method) => (
              <Card
                key={method.id}
                className={`mova-card-hover cursor-pointer ${defaultMethod === method.id ? 'border-emerald-500 ring-1 ring-emerald-500/30' : ''}`}
                onClick={() => handleSetDefault(method.id)}
              >
                <CardContent className="flex items-center gap-3 p-4">
                  <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-900/30 flex items-center justify-center">
                    <Smartphone className={`size-5 ${method.color}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold">{method.provider}</p>
                      {defaultMethod === method.id && (
                        <Badge className="bg-emerald-100 text-emerald-700 text-xs hover:bg-emerald-100 dark:bg-emerald-900/40 dark:text-emerald-400">
                          Par défaut
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{method.number}</p>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${defaultMethod === method.id ? 'border-emerald-500' : 'border-muted-foreground/30'}`}
                  >
                    {defaultMethod === method.id && (
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Dialog open={addMethodOpen} onOpenChange={setAddMethodOpen}>
            <DialogTrigger asChild>
              <Button
                variant="outline"
                className="w-full border-dashed border-2 border-emerald-300 dark:border-emerald-700 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
              >
                <Plus className="size-4 mr-2" />
                Ajouter une méthode de paiement
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Ajouter une méthode de paiement</DialogTitle>
                <DialogDescription>Associez un nouveau moyen de paiement</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Type</label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Choisir le type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="orange">Orange Money</SelectItem>
                      <SelectItem value="mtn">MTN Mobile Money</SelectItem>
                      <SelectItem value="carte">Carte bancaire</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Numéro de téléphone</label>
                  <Input placeholder="+224 6XX XX XX XX" />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setAddMethodOpen(false)}>Annuler</Button>
                <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => { toast.success('Méthode de paiement ajoutée!'); setAddMethodOpen(false) }}>
                  Ajouter
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </div>
  )
}
