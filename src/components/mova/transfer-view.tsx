'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppStore } from '@/lib/mova/store'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Skeleton } from '@/components/ui/skeleton'
import { Progress } from '@/components/ui/progress'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  ArrowLeft, Send, Clock, ArrowUpRight, ArrowDownLeft, History,
  Phone, Users, Gift, Wallet, TrendingUp, TrendingDown, CheckCircle2,
  AlertCircle, Loader2, Repeat, UserPlus, Shield, Zap, CircleCheck,
  WalletCards, Smartphone, Building, Eye, EyeOff, Info, RefreshCw,
  ChevronRight, Star, MoreHorizontal,
} from 'lucide-react'

// ── Types ──────────────────────────────────────────────────

type TransferType = 'wallet' | 'mobile_money'
type MobileMoneyProvider = 'orange_money' | 'mtn'

interface WalletInfo {
  balance: number
  dailyLimit: number
  dailyUsed: number
  monthlyLimit: number
  monthlyUsed: number
}

interface TransferRecord {
  id: string
  recipientName: string
  recipientPhone: string
  amount: number
  fee: number
  type: TransferType
  provider?: MobileMoneyProvider
  note?: string
  status: 'completed' | 'pending' | 'failed'
  reference: string
  createdAt: string
}

interface FrequentContact {
  name: string
  phone: string
  initials: string
  color: string
  lastTransferDate: string
}

// ── Constants ──────────────────────────────────────────────

const QUICK_AMOUNTS = [5000, 10000, 25000, 50000, 100000]

const WALLET_FEE_RATE = 0
const MOBILE_MONEY_FEE_RATE = 0.015

const MOBILE_MONEY_PROVIDERS: {
  id: MobileMoneyProvider
  name: string
  color: string
  icon: React.ReactNode
}[] = [
  {
    id: 'orange_money',
    name: 'Orange Money',
    color: 'bg-orange-500',
    icon: <Smartphone className="h-4 w-4 text-orange-500" />,
  },
  {
    id: 'mtn',
    name: 'MTN Mobile Money',
    color: 'bg-yellow-500',
    icon: <Smartphone className="h-4 w-4 text-yellow-600" />,
  },
]

const REASON_OPTIONS = [
  { value: 'cadeau', label: 'Cadeau', emoji: '🎁' },
  { value: 'remboursement', label: 'Remboursement', emoji: '💰' },
  { value: 'loyer', label: 'Loyer', emoji: '🏠' },
  { value: 'alimentation', label: 'Alimentation', emoji: '🍽️' },
  { value: 'sante', label: 'Santé', emoji: '🏥' },
  { value: 'education', label: 'Éducation', emoji: '📚' },
  { value: 'famille', label: 'Famille', emoji: '👨‍👩‍👧‍👦' },
  { value: 'autre', label: 'Autre', emoji: '📝' },
]

const CONTACT_COLORS = [
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
  'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400',
  'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-400',
  'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-400',
  'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400',
  'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400',
  'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-400',
]

// ── Helpers ────────────────────────────────────────────────

function formatGNF(amount: number): string {
  return new Intl.NumberFormat('fr-FR').format(amount) + ' GNF'
}

function formatCompactGNF(amount: number): string {
  if (amount >= 1000000) return (amount / 1000000).toFixed(1) + 'M'
  if (amount >= 1000) return (amount / 1000).toFixed(0) + 'k'
  return String(amount)
}

function generateReference(): string {
  const prefix = 'MOV-TR'
  const ts = Date.now().toString(36).toUpperCase()
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `${prefix}-${ts}-${rand}`
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .substring(0, 2)
    .toUpperCase()
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\s/g, '')
  if (digits.length >= 9) {
    return `${digits.substring(0, 3)} ** ** ${digits.substring(7)}`
  }
  return phone
}

function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return "À l'instant"
  if (diffMins < 60) return `Il y a ${diffMins} min`
  if (diffHours < 24) return `Il y a ${diffHours}h`
  if (diffDays < 7) return `Il y a ${diffDays}j`
  return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
}

// ── Sub-components ─────────────────────────────────────────

function BalanceCard({ wallet, isLoading }: { wallet: WalletInfo | null; isLoading: boolean }) {
  if (isLoading) {
    return (
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 p-5">
          <Skeleton className="h-3 w-20 mb-3" />
          <Skeleton className="h-8 w-40" />
        </div>
      </Card>
    )
  }

  const balance = wallet?.balance ?? 0
  const dailyPercent = wallet ? Math.min((wallet.dailyUsed / wallet.dailyLimit) * 100, 100) : 0
  const monthlyPercent = wallet ? Math.min((wallet.monthlyUsed / wallet.monthlyLimit) * 100, 100) : 0

  return (
    <Card className="overflow-hidden">
      <div className="bg-gradient-to-r from-emerald-600 via-emerald-600 to-teal-600 p-5 text-white">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            <span className="text-sm font-medium text-emerald-100">Mon solde</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-emerald-100 hover:text-white hover:bg-white/10 h-8 px-2"
            onClick={() => {
              // Refresh balance
              window.location.reload()
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </Button>
        </div>
        <motion.p
          key={balance}
          initial={{ scale: 1.05, opacity: 0.8 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-3xl font-bold tracking-tight"
        >
          {formatGNF(balance)}
        </motion.p>
        <p className="text-xs text-emerald-200 mt-1">Portefeuille MOVA</p>
      </div>

      {/* Limits */}
      {wallet && (
        <CardContent className="p-4 space-y-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Limite journalière</span>
              <span className="font-medium text-amber-600 dark:text-amber-400">
                {formatGNF(wallet.dailyUsed)} / {formatGNF(wallet.dailyLimit)}
              </span>
            </div>
            <Progress value={dailyPercent} className="h-1.5" />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Limite mensuelle</span>
              <span className="font-medium text-blue-600 dark:text-blue-400">
                {formatGNF(wallet.monthlyUsed)} / {formatGNF(wallet.monthlyLimit)}
              </span>
            </div>
            <Progress value={monthlyPercent} className="h-1.5" />
          </div>
        </CardContent>
      )}
    </Card>
  )
}

function ContactsList({
  contacts,
  onSelect,
}: {
  contacts: FrequentContact[]
  onSelect: (contact: FrequentContact) => void
}) {
  if (contacts.length === 0) {
    return null
  }

  return (
    <Card>
      <CardContent className="p-4">
        <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
          <Repeat className="h-4 w-4 text-emerald-600" />
          Contacts fréquents
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {contacts.slice(0, 6).map((contact, idx) => (
            <motion.button
              key={`${contact.phone}-${idx}`}
              whileTap={{ scale: 0.95 }}
              onClick={() => onSelect(contact)}
              className="flex flex-col items-center gap-2 p-3 rounded-xl border border-border hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 transition-all group"
            >
              <Avatar className="h-10 w-10">
                <AvatarFallback
                  className={`${CONTACT_COLORS[idx % CONTACT_COLORS.length]} text-xs font-bold`}
                >
                  {contact.initials}
                </AvatarFallback>
              </Avatar>
              <div className="text-center">
                <p className="text-xs font-medium truncate max-w-[80px]">
                  {contact.name}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {maskPhone(contact.phone)}
                </p>
              </div>
              <div className="flex items-center gap-1 text-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity">
                <Send className="h-3 w-3" />
                <span className="text-[10px] font-medium">Envoyer</span>
              </div>
            </motion.button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function TransferHistoryList({
  transfers,
  isLoading,
}: {
  transfers: TransferRecord[]
  isLoading: boolean
}) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Skeleton className="h-10 w-10 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-4 w-24" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  if (transfers.length === 0) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-muted mx-auto mb-3 flex items-center justify-center">
            <History className="h-7 w-7 text-muted-foreground" />
          </div>
          <h3 className="font-semibold text-sm mb-1">Aucun transfert</h3>
          <p className="text-xs text-muted-foreground max-w-[250px] mx-auto">
            Vos transferts apparaîtront ici une fois effectués.
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      {transfers.map((transfer, idx) => {
        const isCompleted = transfer.status === 'completed'
        const isPending = transfer.status === 'pending'
        const isFailed = transfer.status === 'failed'

        return (
          <motion.div
            key={transfer.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.04 }}
          >
            <Card className="mova-card-hover">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      isFailed
                        ? 'bg-red-100 dark:bg-red-900/30'
                        : 'bg-emerald-100 dark:bg-emerald-900/30'
                    }`}
                  >
                    {isFailed ? (
                      <AlertCircle className="h-5 w-5 text-red-500" />
                    ) : (
                      <ArrowUpRight
                        className={`h-5 w-5 ${
                          isPending
                            ? 'text-amber-500'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium truncate">
                        {transfer.recipientName}
                      </p>
                      <Badge
                        variant="secondary"
                        className={`text-[9px] font-medium border-0 shrink-0 ${
                          isCompleted
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400'
                            : isPending
                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400'
                            : 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400'
                        }`}
                      >
                        {isCompleted
                          ? 'Envoyé'
                          : isPending
                          ? 'En attente'
                          : 'Échoué'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {transfer.recipientPhone}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-[10px] text-muted-foreground">
                        {formatRelativeDate(transfer.createdAt)}
                      </p>
                      {transfer.type === 'mobile_money' && (
                        <Badge
                          variant="outline"
                          className="text-[9px] h-4 px-1.5"
                        >
                          {transfer.provider === 'orange_money'
                            ? 'OM'
                            : 'MTN'}
                        </Badge>
                      )}
                      {transfer.note && (
                        <span className="text-[10px] text-muted-foreground">
                          • {transfer.note}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-sm font-bold ${
                        isFailed
                          ? 'text-muted-foreground line-through'
                          : 'text-foreground'
                      }`}
                    >
                      -{formatGNF(transfer.amount)}
                    </p>
                    {transfer.fee > 0 && (
                      <p className="text-[10px] text-muted-foreground">
                        Frais: {formatGNF(transfer.fee)}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )
      })}
    </div>
  )
}

function SuccessAnimation({
  reference,
  onDone,
}: {
  reference: string
  onDone: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center justify-center py-12 text-center"
    >
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{
          type: 'spring',
          stiffness: 200,
          damping: 15,
          delay: 0.1,
        }}
      >
        <div className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mb-4">
          <CircleCheck className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="space-y-2"
      >
        <h2 className="text-xl font-bold">Transfert réussi !</h2>
        <p className="text-sm text-muted-foreground">
          L&apos;argent a été envoyé avec succès
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="mt-6 p-4 rounded-xl bg-muted w-full max-w-xs"
      >
        <p className="text-xs text-muted-foreground">Référence</p>
        <p className="text-lg font-mono font-bold text-emerald-600 dark:text-emerald-400">
          {reference}
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="mt-6 w-full max-w-xs space-y-3"
      >
        <Button
          className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700"
          onClick={onDone}
        >
          Nouveau transfert
        </Button>
        <Button
          variant="outline"
          className="w-full h-11 rounded-xl"
          onClick={onDone}
        >
          Voir l&apos;historique
        </Button>
      </motion.div>

      {/* Confetti dots */}
      {[...Array(8)].map((_, i) => (
        <motion.div
          key={i}
          initial={{
            opacity: 0,
            x: 0,
            y: 0,
          }}
          animate={{
            opacity: [0, 1, 0],
            x: (Math.random() - 0.5) * 200,
            y: -(Math.random() * 150 + 50),
          }}
          transition={{
            delay: 0.5 + i * 0.08,
            duration: 1.2,
            ease: 'easeOut',
          }}
          className="absolute w-2 h-2 rounded-full"
          style={{
            backgroundColor:
              i % 3 === 0
                ? '#10b981'
                : i % 3 === 1
                ? '#f59e0b'
                : '#3b82f6',
          }}
        />
      ))}
    </motion.div>
  )
}

// ── Main Component ─────────────────────────────────────────

export default function TransferView() {
  const { goBack } = useAppStore()

  // Form state
  const [phone, setPhone] = useState('')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [transferType, setTransferType] = useState<TransferType>('wallet')
  const [mobileProvider, setMobileProvider] = useState<MobileMoneyProvider>('orange_money')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState<'transfer' | 'history'>('transfer')

  // API data
  const [wallet, setWallet] = useState<WalletInfo | null>(null)
  const [transfers, setTransfers] = useState<TransferRecord[]>([])
  const [isLoadingWallet, setIsLoadingWallet] = useState(true)
  const [isLoadingHistory, setIsLoadingHistory] = useState(true)

  // Success state
  const [showSuccess, setShowSuccess] = useState(false)
  const [successRef, setSuccessRef] = useState('')
  const [lastTransferAmount, setLastTransferAmount] = useState(0)

  // Confirmation dialog
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)
  const [recipientName, setRecipientName] = useState('')

  // Computed values
  const phoneDigits = phone.replace(/\s/g, '')
  const phoneValid = /^\d{9}$/.test(phoneDigits)
  const amountNum = Number(amount) || 0
  const amountValid = amountNum > 0 && amountNum <= 5000000
  const feeRate = transferType === 'mobile_money' ? MOBILE_MONEY_FEE_RATE : WALLET_FEE_RATE
  const fee = Math.ceil(amountNum * feeRate)
  const total = amountNum + fee
  const formValid = phoneValid && amountValid

  // Extracted frequent contacts from history
  const frequentContacts: FrequentContact[] = useMemo(() => {
    const contactMap = new Map<string, FrequentContact>()
    transfers.forEach((t) => {
      if (t.status !== 'failed') {
        const existing = contactMap.get(t.recipientPhone)
        if (!existing || new Date(t.createdAt) > new Date(existing.lastTransferDate)) {
          contactMap.set(t.recipientPhone, {
            name: t.recipientName,
            phone: t.recipientPhone,
            initials: getInitials(t.recipientName),
            color: '',
            lastTransferDate: t.createdAt,
          })
        }
      }
    })
    return Array.from(contactMap.values())
      .sort(
        (a, b) =>
          new Date(b.lastTransferDate).getTime() -
          new Date(a.lastTransferDate).getTime()
      )
      .slice(0, 6)
  }, [transfers])

  // Stats from transfer history
  const monthlyStats = useMemo(() => {
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const monthlyTransfers = transfers.filter(
      (t) =>
        t.status === 'completed' &&
        new Date(t.createdAt) >= monthStart
    )
    const sent = monthlyTransfers.reduce((s, t) => s + t.amount, 0)
    const received = 0 // Would come from API
    return { sent, received, count: monthlyTransfers.length }
  }, [transfers])

  // Fetch wallet and history on mount
  useEffect(() => {
    async function fetchWallet() {
      setIsLoadingWallet(true)
      try {
        const res = await fetch('/api/mova/wallet')
        if (res.ok) {
          const data = await res.json()
          setWallet({
            balance: data.balance ?? data.amount ?? 0,
            dailyLimit: data.dailyLimit ?? 2000000,
            dailyUsed: data.dailyUsed ?? 0,
            monthlyLimit: data.monthlyLimit ?? 10000000,
            monthlyUsed: data.monthlyUsed ?? 0,
          })
        }
      } catch {
        // Silent fail
      } finally {
        setIsLoadingWallet(false)
      }
    }

    async function fetchHistory() {
      setIsLoadingHistory(true)
      try {
        const res = await fetch('/api/mova/wallet')
        if (res.ok) {
          const data = await res.json()
          const txList = data.transactions ?? data.history ?? []
          setTransfers(
            txList
              .filter(
                (tx: Record<string, unknown>) =>
                  tx.type === 'transfer' || tx.category === 'transfer' || tx.direction === 'outgoing'
              )
              .slice(0, 20)
              .map((tx: Record<string, unknown>, i: number) => ({
                id: tx.id || `tx-${i}`,
                recipientName:
                  tx.recipientName ||
                  tx.counterpartyName ||
                  tx.name ||
                  'Destinataire',
                recipientPhone:
                  tx.recipientPhone ||
                  tx.counterpartyPhone ||
                  tx.phone ||
                  '',
                amount: tx.amount ?? tx.total ?? 0,
                fee: tx.fee ?? 0,
                type:
                  tx.transferType === 'mobile_money'
                    ? 'mobile_money'
                    : 'wallet',
                provider: tx.provider ?? null,
                note: tx.note ?? tx.reason ?? '',
                status: tx.status === 'completed' || tx.status === 'success'
                  ? 'completed'
                  : tx.status === 'pending'
                  ? 'pending'
                  : tx.status === 'failed'
                  ? 'failed'
                  : 'completed',
                reference: tx.reference || '',
                createdAt:
                  tx.created_at || tx.createdAt || new Date().toISOString(),
              }))
          )
        }
      } catch {
        // Silent fail
      } finally {
        setIsLoadingHistory(false)
      }
    }

    fetchWallet()
    fetchHistory()
  }, [])

  // Phone formatting
  function handlePhoneChange(value: string) {
    const cleaned = value.replace(/[^\d\s]/g, '')
    const digits = cleaned.replace(/\s/g, '').slice(0, 9)
    let formatted = ''
    if (digits.length <= 3) {
      formatted = digits
    } else if (digits.length <= 5) {
      formatted = digits.slice(0, 3) + ' ' + digits.slice(3)
    } else if (digits.length <= 7) {
      formatted =
        digits.slice(0, 3) + ' ' + digits.slice(3, 5) + ' ' + digits.slice(5)
    } else {
      formatted =
        digits.slice(0, 3) +
        ' ' +
        digits.slice(3, 5) +
        ' ' +
        digits.slice(5, 7) +
        ' ' +
        digits.slice(7)
    }
    setPhone(formatted)

    // Check if this contact exists in frequent contacts
    const fullPhone = `+224${digits}`
    const match = frequentContacts.find(
      (c) => c.phone === fullPhone || c.phone === digits
    )
    if (match) {
      setRecipientName(match.name)
    } else {
      setRecipientName('')
    }
  }

  // Open confirmation dialog
  function handleOpenConfirm() {
    if (!formValid) {
      if (!phoneValid)
        toast.error('Numéro de téléphone invalide (9 chiffres requis)')
      else if (!amountValid) toast.error('Montant invalide (max 5 000 000 GNF)')
      return
    }

    if (wallet && total > wallet.balance) {
      toast.error('Solde insuffisant', {
        description: `Votre solde est de ${formatGNF(wallet.balance)} mais vous souhaitez envoyer ${formatGNF(total)}`,
      })
      return
    }

    setShowConfirmDialog(true)
  }

  // Execute transfer
  async function handleConfirmTransfer() {
    setIsSubmitting(true)
    setShowConfirmDialog(false)

    try {
      const res = await fetch('/api/mova/wallet/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientPhone: `+224${phoneDigits}`,
          recipientName: recipientName || 'Destinataire',
          amount: amountNum,
          fee,
          type: transferType,
          provider: transferType === 'mobile_money' ? mobileProvider : null,
          note: note || null,
          total,
        }),
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        const msg = data.error || data.message || 'Erreur lors du transfert'
        if (msg.toLowerCase().includes('solde') || msg.toLowerCase().includes('insuffisant')) {
          throw new Error('Solde insuffisant pour effectuer ce transfert')
        }
        throw new Error(msg)
      }

      const ref = generateReference()
      setSuccessRef(ref)
      setLastTransferAmount(amountNum)
      setShowSuccess(true)

      // Refresh wallet balance
      try {
        const walletRes = await fetch('/api/mova/wallet')
        if (walletRes.ok) {
          const data = await walletRes.json()
          setWallet((prev) => {
            if (!prev) return prev
            return {
              ...prev,
              balance: data.balance ?? prev.balance ?? 0,
              dailyUsed: (prev.dailyUsed ?? 0) + total,
              monthlyUsed: (prev.monthlyUsed ?? 0) + total,
            }
          })
        }
      } catch {
        // Silent
      }

      // Add to local transfers
      setTransfers((prev) => [
        {
          id: `local-${Date.now()}`,
          recipientName: recipientName || 'Destinataire',
          recipientPhone: `+224 ${phone}`,
          amount: amountNum,
          fee,
          type: transferType,
          provider: transferType === 'mobile_money' ? mobileProvider : undefined,
          note: note || undefined,
          status: 'completed',
          reference: ref,
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ])

      toast.success('Transfert effectué avec succès !')
    } catch (err) {
      toast.error('Transfert échoué', {
        description:
          err instanceof Error ? err.message : 'Veuillez réessayer',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Reset form
  function resetForm() {
    setShowSuccess(false)
    setSuccessRef('')
    setPhone('')
    setAmount('')
    setNote('')
    setRecipientName('')
    setTransferType('wallet')
  }

  // Quick send from contact
  function handleQuickSend(contact: FrequentContact) {
    setPhone(contact.phone.replace('+224 ', '').replace(/\s/g, ''))
    setRecipientName(contact.name)
    setActiveTab('transfer')
    toast.info(`Numéro de ${contact.name} sélectionné`, {
      description: 'Entrez le montant à envoyer',
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-background">
      {/* ── Header ── */}
      <header className="sticky top-0 z-50 mova-glass border-b border-border/50">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            onClick={goBack}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center">
              <Send className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Transfert d&apos;Argent</h1>
              <p className="text-xs text-muted-foreground">
                Envoyez et recevez facilement
              </p>
            </div>
          </div>
        </div>
      </header>

      <ScrollArea className="h-[calc(100vh-64px)]">
        <div className="max-w-4xl mx-auto px-4 py-4 space-y-5 pb-24">
          {/* ── Balance Card ── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <BalanceCard wallet={wallet} isLoading={isLoadingWallet} />
          </motion.div>

          {/* ── Success Animation ── */}
          {showSuccess && (
            <SuccessAnimation
              reference={successRef}
              onDone={resetForm}
            />
          )}

          {/* ── Main Transfer UI ── */}
          {!showSuccess && (
            <>
              {/* ── Monthly Stats ── */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 }}
                className="grid grid-cols-3 gap-3"
              >
                <Card className="mova-card-hover">
                  <CardContent className="p-3 text-center">
                    <TrendingUp className="h-4 w-4 text-red-400 mx-auto mb-1" />
                    <p className="text-[10px] text-muted-foreground">
                      Envoyé ce mois
                    </p>
                    <p className="text-sm font-bold text-red-500">
                      {formatCompactGNF(monthlyStats.sent)}
                    </p>
                  </CardContent>
                </Card>
                <Card className="mova-card-hover">
                  <CardContent className="p-3 text-center">
                    <History className="h-4 w-4 text-blue-400 mx-auto mb-1" />
                    <p className="text-[10px] text-muted-foreground">
                      Transferts
                    </p>
                    <p className="text-sm font-bold text-blue-500">
                      {monthlyStats.count}
                    </p>
                  </CardContent>
                </Card>
                <Card className="mova-card-hover">
                  <CardContent className="p-3 text-center">
                    <Users className="h-4 w-4 text-amber-500 mx-auto mb-1" />
                    <p className="text-[10px] text-muted-foreground">Contacts</p>
                    <p className="text-sm font-bold text-amber-600">
                      {frequentContacts.length}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>

              {/* ── Frequent Contacts ── */}
              {frequentContacts.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <ContactsList
                    contacts={frequentContacts}
                    onSelect={handleQuickSend}
                  />
                </motion.div>
              )}

              {/* ── Tabs: Transfer / History ── */}
              <Tabs
                value={activeTab}
                onValueChange={(v) => setActiveTab(v as 'transfer' | 'history')}
              >
                <TabsList className="w-full grid grid-cols-2">
                  <TabsTrigger
                    value="transfer"
                    className="text-xs gap-1.5"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Nouveau Transfert
                  </TabsTrigger>
                  <TabsTrigger value="history" className="text-xs gap-1.5">
                    <History className="h-3.5 w-3.5" />
                    Historique
                    {transfers.length > 0 && (
                      <Badge
                        variant="secondary"
                        className="text-[9px] h-4 px-1.5 ml-1"
                      >
                        {transfers.length}
                      </Badge>
                    )}
                  </TabsTrigger>
                </TabsList>

                {/* ── Transfer Form ── */}
                <TabsContent value="transfer" className="mt-4 space-y-4">
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2">
                          <WalletCards className="h-5 w-5 text-emerald-600" />
                          Envoyer de l&apos;argent
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {/* Transfer Type Selector */}
                        <div className="space-y-2">
                          <Label className="text-xs font-medium">
                            Type de transfert
                          </Label>
                          <div className="grid grid-cols-2 gap-3">
                            <button
                              onClick={() => setTransferType('wallet')}
                              className={`p-3 rounded-xl border text-left transition-all ${
                                transferType === 'wallet'
                                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 ring-1 ring-emerald-500'
                                  : 'border-border hover:border-emerald-300'
                              }`}
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <Wallet className="h-4 w-4 text-emerald-600" />
                                <span className="text-sm font-semibold">
                                  Portefeuille MOVA
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge
                                  variant="secondary"
                                  className="text-[9px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 border-0"
                                >
                                  <Zap className="h-2.5 w-2.5 mr-0.5" />
                                  Instant
                                </Badge>
                                <span className="text-[10px] text-muted-foreground">
                                  0% frais
                                </span>
                              </div>
                            </button>
                            <button
                              onClick={() => setTransferType('mobile_money')}
                              className={`p-3 rounded-xl border text-left transition-all ${
                                transferType === 'mobile_money'
                                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 ring-1 ring-emerald-500'
                                  : 'border-border hover:border-emerald-300'
                              }`}
                            >
                              <div className="flex items-center gap-2 mb-1">
                                <Smartphone className="h-4 w-4 text-amber-500" />
                                <span className="text-sm font-semibold">
                                  Mobile Money
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge
                                  variant="secondary"
                                  className="text-[9px] bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 border-0"
                                >
                                  1.5% frais
                                </Badge>
                                <span className="text-[10px] text-muted-foreground">
                                  OM / MTN
                                </span>
                              </div>
                            </button>
                          </div>
                        </div>

                        {/* Mobile Money Provider */}
                        {transferType === 'mobile_money' && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="space-y-2">
                              <Label className="text-xs font-medium">
                                Opérateur Mobile Money
                              </Label>
                              <div className="grid grid-cols-2 gap-3">
                                {MOBILE_MONEY_PROVIDERS.map((provider) => (
                                  <button
                                    key={provider.id}
                                    onClick={() =>
                                      setMobileProvider(provider.id)
                                    }
                                    className={`flex items-center gap-2 p-3 rounded-xl border text-sm font-medium transition-all ${
                                      mobileProvider === provider.id
                                        ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 ring-1 ring-emerald-500'
                                        : 'border-border hover:border-emerald-300'
                                    }`}
                                  >
                                    {provider.icon}
                                    <span className="text-xs">
                                      {provider.name}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          </motion.div>
                        )}

                        <Separator />

                        {/* Phone number */}
                        <div className="space-y-2">
                          <Label className="text-xs font-medium flex items-center gap-1">
                            <Phone className="h-3 w-3 text-emerald-600" />
                            Numéro du destinataire (+224)
                          </Label>
                          <div className="relative">
                            <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                              <span className="text-sm text-muted-foreground font-medium">
                                +224
                              </span>
                            </div>
                            <Input
                              placeholder="6XX XX XX XX"
                              value={phone}
                              onChange={(e) => handlePhoneChange(e.target.value)}
                              className="pl-16 h-11 rounded-xl"
                              maxLength={13}
                            />
                          </div>
                          {phone && !phoneValid && (
                            <p className="text-[10px] text-red-500 flex items-center gap-1">
                              <AlertCircle className="h-3 w-3" />
                              9 chiffres requis
                            </p>
                          )}
                          {recipientName && phoneValid && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400"
                            >
                              <CircleCheck className="h-3.5 w-3.5" />
                              <span className="font-medium">
                                {recipientName}
                              </span>
                            </motion.div>
                          )}
                        </div>

                        {/* Amount */}
                        <div className="space-y-2">
                          <Label className="text-xs font-medium flex items-center gap-1">
                            <Gift className="h-3 w-3 text-emerald-600" />
                            Montant à envoyer
                          </Label>
                          <div className="relative">
                            <Input
                              type="number"
                              placeholder="0"
                              value={amount}
                              onChange={(e) => setAmount(e.target.value)}
                              className="h-12 rounded-xl text-lg font-semibold pr-20"
                              min={0}
                              max={5000000}
                            />
                            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                              <span className="text-sm text-muted-foreground font-medium">
                                GNF
                              </span>
                            </div>
                          </div>
                          {amount && Number(amount) > 5000000 && (
                            <p className="text-[10px] text-red-500 flex items-center gap-1">
                              <AlertCircle className="h-3 w-3" />
                              Montant maximum : 5 000 000 GNF
                            </p>
                          )}
                          {/* Quick amounts */}
                          <div className="flex gap-2 flex-wrap">
                            {QUICK_AMOUNTS.map((amt) => (
                              <button
                                key={amt}
                                onClick={() => setAmount(String(amt))}
                                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                                  Number(amount) === amt
                                    ? 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-900/30 dark:text-emerald-400'
                                    : 'border-border hover:border-emerald-300 text-muted-foreground'
                                }`}
                              >
                                {formatCompactGNF(amt)}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Fee display */}
                        {amountValid && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            className="p-3 rounded-xl bg-muted space-y-2"
                          >
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">
                                Montant
                              </span>
                              <span className="font-medium">
                                {formatGNF(amountNum)}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">
                                Frais{' '}
                                <span className="text-[10px]">
                                  ({transferType === 'mobile_money' ? '1.5%' : '0%'})
                                </span>
                              </span>
                              <span className="font-medium">
                                {fee > 0 ? formatGNF(fee) : 'Gratuit'}
                              </span>
                            </div>
                            <Separator />
                            <div className="flex justify-between text-sm font-bold">
                              <span>Total</span>
                              <span className="text-emerald-600 dark:text-emerald-400">
                                {formatGNF(total)}
                              </span>
                            </div>
                            {wallet && total > wallet.balance && (
                              <p className="text-[10px] text-red-500 flex items-center gap-1 pt-1">
                                <AlertCircle className="h-3 w-3" />
                                Solde insuffisant (solde : {formatGNF(wallet.balance)})
                              </p>
                            )}
                          </motion.div>
                        )}

                        {/* Note / Reason */}
                        <div className="space-y-2">
                          <Label className="text-xs font-medium">
                            Motif (optionnel)
                          </Label>
                          <Select value={note} onValueChange={setNote}>
                            <SelectTrigger className="h-10 rounded-xl">
                              <SelectValue placeholder="Choisir un motif" />
                            </SelectTrigger>
                            <SelectContent>
                              {REASON_OPTIONS.map((opt) => (
                                <SelectItem key={opt.value} value={opt.label}>
                                  {opt.emoji} {opt.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        {/* Submit */}
                        <Button
                          className="w-full bg-emerald-600 hover:bg-emerald-700 h-12 text-base font-semibold mova-gradient"
                          onClick={handleOpenConfirm}
                          disabled={!formValid || isSubmitting}
                        >
                          {isSubmitting ? (
                            <>
                              <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                              Envoi en cours...
                            </>
                          ) : (
                            <>
                              <Send className="h-5 w-5 mr-2" />
                              Envoyer{' '}
                              {amountValid ? formatGNF(amountNum) : ''}
                            </>
                          )}
                        </Button>
                      </CardContent>
                    </Card>
                  </motion.div>
                </TabsContent>

                {/* ── History ── */}
                <TabsContent value="history" className="mt-4">
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                  >
                    <TransferHistoryList
                      transfers={transfers}
                      isLoading={isLoadingHistory}
                    />
                  </motion.div>
                </TabsContent>
              </Tabs>

              {/* ── Security Info ── */}
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <Card className="border-emerald-200/50 bg-emerald-50/30 dark:bg-emerald-950/10">
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <Shield className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                      <div className="space-y-1.5">
                        <p className="text-sm font-semibold">
                          Transfert sécurisé MOVA
                        </p>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          Vos transactions sont protégées par un cryptage de bout
                          en bout. MOVA ne conserve aucune donnée bancaire.
                          Disponible 24h/7j. En cas de problème, contactez notre
                          support.
                        </p>
                        <div className="flex items-center gap-4 pt-1">
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                            <span>100% sécurisé</span>
                          </div>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Clock className="h-3 w-3 text-emerald-500" />
                            <span>24h/7j</span>
                          </div>
                          <div className="flex items-center gap-1 text-xs text-muted-foreground">
                            <Zap className="h-3 w-3 text-emerald-500" />
                            <span>Instantané</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </>
          )}
        </div>
      </ScrollArea>

      {/* ── Confirmation Dialog ── */}
      <Dialog
        open={showConfirmDialog}
        onOpenChange={setShowConfirmDialog}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <AlertCircle className="h-4 w-4 text-amber-600" />
              </div>
              Confirmer le transfert
            </DialogTitle>
            <DialogDescription>
              Vérifiez les informations avant de confirmer
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 p-3 rounded-xl bg-muted">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Destinataire</span>
              <span className="font-medium">
                {recipientName || 'Destinataire'}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Téléphone</span>
              <span className="font-medium">+224 {phone}</span>
            </div>
            {transferType === 'mobile_money' && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Opérateur</span>
                <span className="font-medium">
                  {MOBILE_MONEY_PROVIDERS.find((p) => p.id === mobileProvider)
                    ?.name}
                </span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Montant</span>
              <span className="font-medium">{formatGNF(amountNum)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Frais</span>
              <span className="font-medium">
                {fee > 0 ? formatGNF(fee) : 'Gratuit'}
              </span>
            </div>
            <Separator />
            <div className="flex justify-between text-base font-bold">
              <span>Total</span>
              <span className="text-emerald-600 dark:text-emerald-400">
                {formatGNF(total)}
              </span>
            </div>
            {note && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Motif</span>
                <span className="font-medium">{note}</span>
              </div>
            )}
          </div>

          {wallet && total > wallet.balance && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
              <p className="text-xs text-red-600 dark:text-red-400 flex items-center gap-1.5">
                <AlertCircle className="h-3.5 w-3.5" />
                <span className="font-medium">Solde insuffisant</span>
              </p>
              <p className="text-[10px] text-red-500 dark:text-red-400 mt-0.5">
                Votre solde ({formatGNF(wallet.balance)}) est inférieur au
                montant total ({formatGNF(total)})
              </p>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              className="flex-1 rounded-xl"
              onClick={() => setShowConfirmDialog(false)}
            >
              Annuler
            </Button>
            <Button
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 rounded-xl"
              onClick={handleConfirmTransfer}
              disabled={wallet ? total > wallet.balance : false}
            >
              <Send className="h-4 w-4 mr-1" />
              Confirmer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
