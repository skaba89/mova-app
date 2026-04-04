'use client'

import { useState } from 'react'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  ArrowLeft, Send, Clock, ArrowUpRight, ArrowDownLeft, History,
  Phone, Users, Gift, Wallet, TrendingUp, TrendingDown, CheckCircle2,
  AlertCircle, Loader2, Repeat, UserPlus,
} from 'lucide-react'

// ── Types ──────────────────────────────────────────────────

interface TransferRecord {
  id: string
  name: string
  phone: string
  amount: number
  date: string
  status: 'envoyé' | 'reçu' | 'en attente'
}

interface FrequentContact {
  id: string
  name: string
  phone: string
  initials: string
  color: string
}

// ── Constants ──────────────────────────────────────────────

const REASON_OPTIONS = [
  { value: 'cadeau', label: 'Cadeau' },
  { value: 'remboursement', label: 'Remboursement' },
  { value: 'loyer', label: 'Loyer' },
  { value: 'alimentation', label: 'Alimentation' },
  { value: 'autre', label: 'Autre' },
]

const MOCK_TRANSFERS: TransferRecord[] = [
  { id: 't1', name: 'Fatoumata Diallo', phone: '+224 621 55 00 01', amount: 50000, date: '2025-01-15', status: 'envoyé' },
  { id: 't2', name: 'Mamadou Bah', phone: '+224 622 33 00 02', amount: 25000, date: '2025-01-14', status: 'reçu' },
  { id: 't3', name: 'Aminata Soumah', phone: '+224 623 77 00 03', amount: 75000, date: '2025-01-13', status: 'envoyé' },
  { id: 't4', name: 'Ibrahima Condé', phone: '+224 624 11 00 04', amount: 50000, date: '2025-01-12', status: 'reçu' },
  { id: 't5', name: 'Kadiatou Touré', phone: '+224 625 55 00 05', amount: 100000, date: '2025-01-11', status: 'en attente' },
]

const FREQUENT_CONTACTS: FrequentContact[] = [
  { id: 'c1', name: 'Fatoumata D.', phone: '+224 621 55 00 01', initials: 'FD', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400' },
  { id: 'c2', name: 'Mamadou B.', phone: '+224 622 33 00 02', initials: 'MB', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400' },
  { id: 'c3', name: 'Aminata S.', phone: '+224 623 77 00 03', initials: 'AS', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400' },
  { id: 'c4', name: 'Ibrahima C.', phone: '+224 624 11 00 04', initials: 'IC', color: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-400' },
]

// ── Helpers ────────────────────────────────────────────────

function formatGNF(amount: number): string {
  return new Intl.NumberFormat('fr-FR').format(amount) + ' GNF'
}

function getStatusConfig(status: TransferRecord['status']) {
  switch (status) {
    case 'envoyé':
      return {
        icon: <ArrowUpRight className="h-3 w-3" />,
        label: 'Envoyé',
        className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
        amountColor: 'text-red-500',
        sign: '-',
      }
    case 'reçu':
      return {
        icon: <ArrowDownLeft className="h-3 w-3" />,
        label: 'Reçu',
        className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400',
        amountColor: 'text-emerald-600',
        sign: '+',
      }
    case 'en attente':
      return {
        icon: <Clock className="h-3 w-3" />,
        label: 'En attente',
        className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
        amountColor: 'text-amber-600',
        sign: '',
      }
  }
}

function formatPhoneDisplay(phone: string): string {
  // Mask middle digits for privacy display
  return phone
}

// ── Main Component ─────────────────────────────────────────

export default function TransferView() {
  const { goBack } = useAppStore()

  // Form state
  const [phone, setPhone] = useState('')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [activeTab, setActiveTab] = useState<'transfer' | 'history'>('transfer')

  // Form validation
  const phoneValid = /^\d{9}$/.test(phone.replace(/\s/g, ''))
  const amountValid = Number(amount) > 0 && Number(amount) <= 5000000
  const formValid = phoneValid && amountValid

  function handlePhoneChange(value: string) {
    // Only allow digits and spaces
    const cleaned = value.replace(/[^\d\s]/g, '')
    // Auto-format: 6XX XX XX XX
    const digits = cleaned.replace(/\s/g, '').slice(0, 9)
    if (digits.length <= 3) {
      setPhone(digits)
    } else if (digits.length <= 5) {
      setPhone(digits.slice(0, 3) + ' ' + digits.slice(3))
    } else if (digits.length <= 7) {
      setPhone(digits.slice(0, 3) + ' ' + digits.slice(3, 5) + ' ' + digits.slice(5))
    } else {
      setPhone(digits.slice(0, 3) + ' ' + digits.slice(3, 5) + ' ' + digits.slice(5, 7) + ' ' + digits.slice(7))
    }
  }

  async function handleSubmit() {
    if (!formValid) {
      if (!phoneValid) toast.error('Numéro de téléphone invalide (9 chiffres requis)')
      else if (!amountValid) toast.error('Montant invalide (max 5 000 000 GNF)')
      return
    }

    setIsSubmitting(true)

    // Simulate delay
    await new Promise((resolve) => setTimeout(resolve, 1500))

    toast.success(`Transfert de ${formatGNF(Number(amount))} à +224 ${phone} en cours`, {
      description: reason ? `Motif : ${REASON_OPTIONS.find(r => r.value === reason)?.label || reason}` : undefined,
      duration: 4000,
    })

    setIsSubmitting(false)
    setPhone('')
    setAmount('')
    setReason('')
  }

  function handleQuickSend(contact: FrequentContact) {
    setPhone(contact.phone.replace('+224 ', '').replace(/\s/g, ''))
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
          <Button variant="ghost" size="icon" className="rounded-full" onClick={goBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center">
              <Send className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Transfert d&apos;Argent</h1>
              <p className="text-xs text-muted-foreground">Envoyez et recevez facilement</p>
            </div>
          </div>
        </div>
      </header>

      <ScrollArea className="h-[calc(100vh-64px)]">
        <div className="max-w-4xl mx-auto px-4 py-4 space-y-5 pb-24">
          {/* ── Summary Cards ── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-3 gap-3"
          >
            <Card className="mova-card-hover">
              <CardContent className="p-3 text-center">
                <TrendingUp className="h-5 w-5 text-red-400 mx-auto mb-1" />
                <p className="text-[10px] text-muted-foreground">Envoyé ce mois</p>
                <p className="text-sm font-bold text-red-500">150 000</p>
                <p className="text-[9px] text-muted-foreground">GNF</p>
              </CardContent>
            </Card>
            <Card className="mova-card-hover">
              <CardContent className="p-3 text-center">
                <TrendingDown className="h-5 w-5 text-emerald-500 mx-auto mb-1" />
                <p className="text-[10px] text-muted-foreground">Reçu ce mois</p>
                <p className="text-sm font-bold text-emerald-600">75 000</p>
                <p className="text-[9px] text-muted-foreground">GNF</p>
              </CardContent>
            </Card>
            <Card className="mova-card-hover">
              <CardContent className="p-3 text-center">
                <Users className="h-5 w-5 text-amber-500 mx-auto mb-1" />
                <p className="text-[10px] text-muted-foreground">Contacts fréquents</p>
                <p className="text-sm font-bold text-amber-600">4</p>
                <p className="text-[9px] text-muted-foreground">personnes</p>
              </CardContent>
            </Card>
          </motion.div>

          {/* ── Frequent Contacts ── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <Card>
              <CardContent className="p-4">
                <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                  <Repeat className="h-4 w-4 text-emerald-600" />
                  Contacts fréquents
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {FREQUENT_CONTACTS.map((contact) => (
                    <button
                      key={contact.id}
                      onClick={() => handleQuickSend(contact)}
                      className="flex flex-col items-center gap-2 p-3 rounded-xl border border-border hover:border-emerald-300 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 transition-all group"
                    >
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className={`${contact.color} text-xs font-bold`}>
                          {contact.initials}
                        </AvatarFallback>
                      </Avatar>
                      <div className="text-center">
                        <p className="text-xs font-medium truncate max-w-[80px]">{contact.name}</p>
                        <p className="text-[10px] text-muted-foreground">{contact.phone.replace('+224 ', '')}</p>
                      </div>
                      <div className="flex items-center gap-1 text-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Send className="h-3 w-3" />
                        <span className="text-[10px] font-medium">Envoyer</span>
                      </div>
                    </button>
                  ))}
                  {/* Add Contact */}
                  <button
                    onClick={() => toast.info('Ajouter un contact bientôt disponible')}
                    className="flex flex-col items-center gap-2 p-3 rounded-xl border border-dashed border-border hover:border-emerald-300 transition-all"
                  >
                    <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
                      <UserPlus className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <p className="text-xs text-muted-foreground">Ajouter</p>
                  </button>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* ── Tabs: Transfer / History ── */}
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'transfer' | 'history')}>
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="transfer" className="text-xs gap-1.5">
                <Send className="h-3.5 w-3.5" />
                Nouveau Transfert
              </TabsTrigger>
              <TabsTrigger value="history" className="text-xs gap-1.5">
                <History className="h-3.5 w-3.5" />
                Historique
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
                      <Wallet className="h-5 w-5 text-emerald-600" />
                      Envoyer de l&apos;argent
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Phone number */}
                    <div className="space-y-2">
                      <Label className="text-xs font-medium flex items-center gap-1">
                        <Phone className="h-3 w-3 text-emerald-600" />
                        Numéro du destinataire
                      </Label>
                      <div className="relative">
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center gap-1 pointer-events-none">
                          <span className="text-sm text-muted-foreground font-medium">+224</span>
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
                    </div>

                    {/* Amount */}
                    <div className="space-y-2">
                      <Label className="text-xs font-medium flex items-center gap-1">
                        <Gift className="h-3 w-3 text-emerald-600" />
                        Montant
                      </Label>
                      <div className="relative">
                        <Input
                          type="number"
                          placeholder="0"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          className="h-11 rounded-xl text-lg font-semibold pr-20"
                          min={0}
                          max={5000000}
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                          <span className="text-sm text-muted-foreground font-medium">GNF</span>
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
                        {[5000, 10000, 25000, 50000, 100000].map((amt) => (
                          <button
                            key={amt}
                            onClick={() => setAmount(String(amt))}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-medium border transition-all ${
                              Number(amount) === amt
                                ? 'bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-900/30 dark:text-emerald-400'
                                : 'border-border hover:border-emerald-300 text-muted-foreground'
                            }`}
                          >
                            {amt >= 1000 ? `${amt / 1000}k` : amt}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Reason */}
                    <div className="space-y-2">
                      <Label className="text-xs font-medium flex items-center gap-1">
                        <Gift className="h-3 w-3 text-emerald-600" />
                        Motif (optionnel)
                      </Label>
                      <Select value={reason} onValueChange={setReason}>
                        <SelectTrigger className="h-10 rounded-xl">
                          <SelectValue placeholder="Choisir un motif" />
                        </SelectTrigger>
                        <SelectContent>
                          {REASON_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Submit */}
                    <Button
                      className="w-full bg-emerald-600 hover:bg-emerald-700 h-12 text-base font-semibold mova-gradient"
                      onClick={handleSubmit}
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
                          Envoyer {amount ? formatGNF(Number(amount)) : ''}
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            </TabsContent>

            {/* ── History ── */}
            <TabsContent value="history" className="mt-4 space-y-3">
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-3"
              >
                {MOCK_TRANSFERS.map((transfer, idx) => {
                  const config = getStatusConfig(transfer.status)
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
                            <Avatar className="h-10 w-10 border">
                              <AvatarFallback className="bg-emerald-100 text-emerald-700 text-xs font-bold dark:bg-emerald-900/30 dark:text-emerald-400">
                                {transfer.name.split(' ').map(n => n[0]).join('')}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-medium truncate">{transfer.name}</p>
                                <Badge variant="secondary" className={`text-[9px] font-medium border-0 shrink-0 ${config.className}`}>
                                  <span className="flex items-center gap-0.5">
                                    {config.icon}
                                    {config.label}
                                  </span>
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground">{transfer.phone}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className={`text-sm font-bold ${config.amountColor}`}>
                                {config.sign}{formatGNF(transfer.amount)}
                              </p>
                              <p className="text-[10px] text-muted-foreground">{transfer.date}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  )
                })}
              </motion.div>
            </TabsContent>
          </Tabs>

          {/* ── Security Info ── */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="border-emerald-200 bg-emerald-50/30 dark:bg-emerald-950/10">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold">Transfert sécurisé</p>
                    <p className="text-xs text-muted-foreground">
                      Vos transactions sont protégées par un cryptage de bout en bout. 
                      MOVA ne conserve aucune donnée bancaire. Disponible 24h/7j.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </ScrollArea>
    </div>
  )
}
