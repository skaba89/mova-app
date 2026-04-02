'use client'

import { useEffect, useState } from 'react'
import { useAppStore } from '@/lib/mova/store'
import { useNotifications } from '@/lib/mova/use-notifications'
import { toast } from 'sonner'
import { useTheme } from 'next-themes'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Car, Bike, Package, Users, MapPinned, Calendar,
  Wallet, Gift, UserPlus, Building2, GraduationCap,
  Headphones, Home, Building, Bell, Shield, MapPin,
  ChevronRight, Clock, ArrowRight, Star, Zap,
  Plane, Phone, Moon, Sun, Download,
  Tag, Copy, CopyCheck, Share2, Mail, MessageCircle,
  ArrowUpDown, Route, Check, Loader2, X, Minus, Plus,
  ShoppingBag
} from 'lucide-react'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import NotificationPanel from "@/components/mova/notification-panel"
import LoyaltyPanel from "@/components/mova/loyalty-panel"
import { LoyaltyBadge } from "@/components/mova/loyalty-badge"
import AssistantPanel from "@/components/mova/assistant-panel"
import { Trophy, Flame, Sparkles } from 'lucide-react'
import { usePwaInstall } from "@/lib/mova/use-pwa-install"
import { LanguageSelector } from "@/components/mova/language-selector"
import { useAnalytics, usePromotions, useCreateBooking } from '@/lib/mova/api-hooks'

interface ServiceItem {
  id: string
  name: string
  icon: React.ReactNode
  color: string
  view?: string
  badge?: string
  badgeColor?: string
  comingSoon?: boolean
  action?: () => void
}

export default function HubView() {
  const { user, setView, loginAs, logout, loyaltyPoints, loyaltyTier, loyaltyStreak, setPendingViewTab, setSelectedVehicleType, setPickupAddress } = useAppStore()
  const { unreadCount } = useNotifications()
  const { theme, setTheme } = useTheme()
  const { isInstallable, install } = usePwaInstall()
  const [mounted, setMounted] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [showLoyalty, setShowLoyalty] = useState(false)
  const [showAssistant, setShowAssistant] = useState(false)
  const [showReferral, setShowReferral] = useState(false)
  const [showSupport, setShowSupport] = useState(false)
  const [showInterurban, setShowInterurban] = useState(false)
  const [showSchoolTransport, setShowSchoolTransport] = useState(false)
  const [referralCopied, setReferralCopied] = useState(false)
  const [tripSharingEnabled, setTripSharingEnabled] = useState(false)

  useEffect(() => { queueMicrotask(() => setMounted(true)) }, [])

  const firstName = user?.name?.split(' ')[0] || 'Utilisateur'

  // ─── Live API Data ───────────────────────────────────────────────
  const { data: analyticsData, isLoading: analyticsLoading } = useAnalytics()
  const { data: promotionsData, isLoading: promosLoading } = usePromotions(true)

  const stats = analyticsData?.stats
  const recentRides = analyticsData?.recentRides ?? []
  const promotions = promotionsData ?? []

  // ─── Helpers ─────────────────────────────────────────────────────
  const formatGNF = (amount: number) => {
    return new Intl.NumberFormat('fr-FR').format(amount) + ' GNF'
  }

  const formatRelativeTime = (dateStr: Date | string) => {
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMin = Math.floor(diffMs / 60_000)
    const diffH = Math.floor(diffMs / 3_600_000)
    const diffD = Math.floor(diffMs / 86_400_000)
    if (diffMin < 1) return 'A l\'instant'
    if (diffMin < 60) return `il y a ${diffMin} min`
    if (diffH < 24) return `il y a ${diffH}h`
    if (diffD < 7) return `il y a ${diffD}j`
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
  }

  // Gradient styles for promotion cards
  const promoGradients = [
    'mova-gradient',
    'bg-gradient-to-br from-amber-500 to-emerald-600',
    'bg-gradient-to-br from-emerald-600 to-emerald-800',
    'bg-gradient-to-br from-amber-400 to-amber-600',
    'bg-gradient-to-br from-emerald-500 to-teal-600',
  ]

  const promoBtnStyles = [
    'bg-white text-emerald-700 hover:bg-white/90',
    'bg-white text-amber-700 hover:bg-white/90',
    'bg-white text-emerald-700 hover:bg-white/90',
    'bg-white text-amber-800 hover:bg-white/90',
    'bg-white text-teal-700 hover:bg-white/90',
  ]

  const services: ServiceItem[] = [
    { id: 'vtc', name: 'VTC / Course', icon: <Car className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', view: 'passenger' },
    { id: 'moto', name: 'Moto-Taxi', icon: <Bike className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', badge: 'Nouveau', badgeColor: 'bg-emerald-100 text-emerald-700', action: () => { setSelectedVehicleType('moto'); setView('passenger') } },
    { id: 'delivery', name: 'Livraison', icon: <Package className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', view: 'delivery', badge: 'Populaire', badgeColor: 'bg-emerald-100 text-emerald-700' },
    { id: 'carpool', name: 'Covoiturage', icon: <Users className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', view: 'carpool', badge: 'Nouveau', badgeColor: 'bg-emerald-100 text-emerald-700' },
    { id: 'intercity', name: 'Interurbain', icon: <Plane className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', badge: 'Nouveau', badgeColor: 'bg-emerald-100 text-emerald-700', action: () => setShowInterurban(true) },
    { id: 'scheduled', name: 'Reservation', icon: <Calendar className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', badge: 'Nouveau', badgeColor: 'bg-emerald-100 text-emerald-700', action: () => { setPendingViewTab('scheduled'); setView('passenger') } },
    { id: 'wallet', name: 'Mon Wallet', icon: <Wallet className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', view: 'wallet' },
    { id: 'promos', name: 'Promotions', icon: <Gift className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', action: () => toast.success('3 promotions actives !') },
    { id: 'corporate', name: 'Mon Entreprise', icon: <Building2 className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', view: 'corporate' },
    { id: 'referral', name: 'Parrainage', icon: <UserPlus className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', action: () => setShowReferral(true) },
    { id: 'school', name: 'Transport Scolaire', icon: <GraduationCap className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', badge: 'Nouveau', badgeColor: 'bg-emerald-100 text-emerald-700', action: () => setShowSchoolTransport(true) },
    { id: 'marketplace', name: 'Marketplace', icon: <ShoppingBag className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', view: 'marketplace', badge: 'Nouveau', badgeColor: 'bg-emerald-100 text-emerald-700' },
    { id: 'help', name: 'Aide & Support', icon: <Headphones className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', action: () => setShowSupport(true) },
  ]

  const handleServiceClick = (service: ServiceItem) => {
    if (service.comingSoon) {
      toast.info(`${service.name} sera disponible prochainement. Restez connecte pour etre parmi les premiers informs.`)
      return
    }
    if (service.view) {
      setView(service.view as 'passenger' | 'driver' | 'admin' | 'wallet' | 'corporate' | 'delivery' | 'marketplace')
      return
    }
    if (service.action) {
      service.action()
    }
  }

  if (!mounted) return null

  return (
    <div className="min-h-screen pb-20 sm:pb-8">
      {/* HEADER */}
      <header className="sticky top-0 z-50 mova-glass border-b border-border/50">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl mova-gradient flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <svg width="20" height="20" viewBox="0 0 32 32" fill="none">
                <path d="M6 22L16 6L26 22H6Z" fill="white" fillOpacity="0.95" />
                <circle cx="16" cy="20" r="3" fill="white" fillOpacity="0.7" />
              </svg>
            </div>
            <div>
              <h1 className="text-lg font-bold text-foreground">Bonjour, {firstName}</h1>
              <button className="text-xs text-muted-foreground flex items-center gap-1 hover:text-emerald-600 transition-colors">
                <MapPin className="h-3 w-3 text-emerald-500" />
                {user?.zone || 'Kaloum'}, Conakry
                <ChevronRight className="h-3 w-3" />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowLoyalty(true)} aria-label="Fidelite MOVA">
              <LoyaltyBadge tier={loyaltyTier} points={loyaltyPoints} showPoints={false} compact />
            </button>
            <LanguageSelector />
            {isInstallable && (
              <Button variant="outline" size="sm" className="gap-1.5 text-xs border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-300 rounded-lg" onClick={() => { install(); toast.success('MOVA installee sur votre appareil !'); }}>
                <Download className="size-3.5" />
                Installer
              </Button>
            )}
            <button onClick={() => setShowNotifications(true)} className="relative">
              <Bell className="size-5" />
              {unreadCount > 0 && <span className="absolute -top-1 -right-1 size-4 rounded-full bg-red-500 text-[10px] text-white flex items-center justify-center font-bold">{unreadCount > 9 ? '9+' : unreadCount}</span>}
            </button>
            {mounted && (
              <button
                onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                className="p-2 rounded-lg hover:bg-accent transition-colors"
                aria-label="Changer de theme"
              >
                {theme === 'dark' ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4 text-slate-600" />}
              </button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full bg-emerald-100 text-emerald-700 hover:bg-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400"
              onClick={() => logout()}
            >
              <span className="text-xs font-bold">{firstName[0]}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-4 space-y-5">

        {/* QUICK RIDE CTA */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card className="mova-gradient text-white overflow-hidden shadow-xl shadow-emerald-500/20 cursor-pointer hover:shadow-2xl transition-shadow"
            onClick={() => setView('passenger')}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
                  <MapPin className="h-6 w-6 text-white" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-white/80">Où allez-vous ?</p>
                  <p className="text-white/60 text-xs mt-0.5">Réservez en quelques secondes</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" className="text-white/90 hover:bg-white/20 hover:text-white rounded-lg"
                    onClick={(e) => { e.stopPropagation(); setPickupAddress('Cite des Enseignants, Ratoma'); toast.success('Depart : Maison'); setView('passenger') }}>
                    <Home className="h-4 w-4 mr-1" /> Maison
                  </Button>
                  <Button variant="ghost" size="sm" className="text-white/90 hover:bg-white/20 hover:text-white rounded-lg"
                    onClick={(e) => { e.stopPropagation(); setPickupAddress('Centre-ville, Kaloum'); toast.success('Depart : Bureau'); setView('passenger') }}>
                    <Building className="h-4 w-4 mr-1" /> Bureau
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* SERVICES GRID */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {services.map((service, i) => (
              <motion.button
                key={service.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.1 + i * 0.03 }}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleServiceClick(service)}
                className={`relative flex flex-col items-center gap-2 p-3 rounded-2xl transition-colors ${
                  service.comingSoon
                    ? 'bg-muted/50 opacity-80'
                    : 'bg-card hover:bg-accent border border-border shadow-sm'
                }`}
              >
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${service.color}`}>
                  {service.icon}
                </div>
                <span className="text-xs font-medium text-center leading-tight text-foreground">
                  {service.name}
                </span>
                {service.badge && (
                  <span className={`absolute -top-1 -right-1 text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${service.badgeColor || 'bg-emerald-100 text-emerald-700'}`}>
                    {service.badge}
                  </span>
                )}
                {service.comingSoon && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-400" />
                )}
              </motion.button>
            ))}
          </div>
        </motion.section>

        {/* OFFERS CAROUSEL */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-500" />
              Offres du moment
              {!promosLoading && promotions.length > 0 && (
                <Badge variant="secondary" className="text-xs font-normal ml-1">{promotions.length}</Badge>
              )}
            </h2>
            <button className="text-xs text-emerald-600 font-medium hover:underline" onClick={() => setView('promotions')}>Voir tout</button>
          </div>
          {promosLoading ? (
            <div className="flex gap-3 pb-3 overflow-x-auto">
              {[0, 1, 2].map((i) => (
                <Card key={i} className="min-w-[280px] flex-shrink-0 overflow-hidden border-0 shadow-lg">
                  <div className="p-4 space-y-3">
                    <Skeleton className="h-5 w-24 bg-white/20" />
                    <Skeleton className="h-6 w-48 bg-white/20" />
                    <Skeleton className="h-4 w-full bg-white/20" />
                    <Skeleton className="h-9 w-28 rounded-xl bg-white/20" />
                  </div>
                </Card>
              ))}
            </div>
          ) : promotions.length > 0 ? (
            <ScrollArea className="w-full">
              <div className="flex gap-3 pb-3">
                {promotions.map((promo, i) => {
                  const gradientIdx = i % promoGradients.length
                  const discountLabel = promo.discountType === 'percentage'
                    ? `${promo.discountValue}% de reduction`
                    : `${formatGNF(promo.discountValue)} de reduction`
                  return (
                    <Card key={promo.id} className="min-w-[280px] flex-shrink-0 overflow-hidden border-0 shadow-lg">
                      <div className={`${promoGradients[gradientIdx]} p-4 text-white`}>
                        <Badge className="bg-white/20 text-white border-0 mb-2">{promo.code}</Badge>
                        <h3 className="font-bold text-lg">{discountLabel}</h3>
                        <p className="text-sm text-white/80 mt-1">{promo.description}</p>
                        {promo.remainingUses !== null && (
                          <p className="text-xs text-white/60 mt-1">
                            {promo.remainingUses > 0 ? `${promo.remainingUses} utilisation${promo.remainingUses > 1 ? 's' : ''} restante${promo.remainingUses > 1 ? 's' : ''}` : 'Utilisations illimitees'}
                          </p>
                        )}
                        <Button className={`mt-3 ${promoBtnStyles[gradientIdx]} font-semibold rounded-xl shadow-lg`}>
                          <Tag className="h-3.5 w-3.5 mr-1" />
                          Utiliser <ArrowRight className="h-4 w-4 ml-1" />
                        </Button>
                      </div>
                    </Card>
                  )
                })}
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          ) : (
            <Card className="p-6 text-center">
              <Gift className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Aucune promotion active pour le moment</p>
              <p className="text-xs text-muted-foreground mt-1">Revenez bientot pour decouvrir de nouvelles offres</p>
            </Card>
          )}
        </motion.section>

        {/* RECENT ACTIVITY */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Clock className="h-4 w-4 text-emerald-500" />
              Activite recente
            </h2>
            <button className="text-xs text-emerald-600 font-medium hover:underline" onClick={() => setView('passenger')}>Tout voir</button>
          </div>
          {analyticsLoading ? (
            <Card className="divide-y divide-border">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center gap-3 px-4 py-3">
                  <Skeleton className="h-9 w-9 rounded-lg" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <Skeleton className="h-4 w-20" />
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              ))}
            </Card>
          ) : recentRides.length > 0 ? (
            <Card className="divide-y divide-border">
              {recentRides.slice(0, 5).map((ride, i) => {
                const isCompleted = ride.status === 'completed'
                const isCancelled = ride.status === 'cancelled'
                const fare = ride.actualFare ?? ride.estimatedFare ?? 0
                const rideTitle = ride.dropoffAddress
                  ? `Course vers ${ride.dropoffAddress.length > 25 ? ride.dropoffAddress.slice(0, 25) + '...' : ride.dropoffAddress}`
                  : `Course #${ride.id.slice(-6)}`
                return (
                  <motion.div
                    key={ride.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.3 + i * 0.05 }}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-accent/50 transition-colors cursor-pointer"
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                      isCompleted ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-muted'
                    }`}>
                      <Car className={`h-4 w-4 ${isCompleted ? 'text-emerald-600' : 'text-muted-foreground'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{rideTitle}</p>
                      <p className="text-xs text-muted-foreground">{formatRelativeTime(ride.createdAt)}</p>
                    </div>
                    <div className="text-right">
                      <span className={`text-sm font-semibold ${isCompleted ? 'text-foreground' : isCancelled ? 'text-red-500' : 'text-amber-600'}`}>
                        {isCompleted ? `-${formatGNF(fare)}` : isCancelled ? 'Annulee' : `${formatGNF(fare)}`}
                      </span>
                      {isCompleted && (
                        <p className="text-[10px] text-muted-foreground">{ride.pickupZone} → {ride.dropoffZone}</p>
                      )}
                    </div>
                    <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  </motion.div>
                )
              })}
            </Card>
          ) : (
            <Card className="p-6 text-center">
              <Clock className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Aucune activite recente</p>
              <p className="text-xs text-muted-foreground mt-1">Vos courses et livraisons apparaitront ici</p>
            </Card>
          )}
        </motion.section>

        {/* LOYALTY CARD */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.38 }}>
          <Card className="cursor-pointer hover:shadow-md transition-shadow mova-card-hover overflow-hidden"
            onClick={() => setShowLoyalty(true)}>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center flex-shrink-0 shadow-sm">
                  <Trophy className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold">Fidelite MOVA</p>
                    <LoyaltyBadge tier={loyaltyTier} points={loyaltyPoints} showPoints={false} compact />
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {loyaltyPoints.toLocaleString('fr-FR')} points
                    {loyaltyStreak > 0 && (
                      <span className="inline-flex items-center gap-1 ml-2">
                        <Flame className="h-3 w-3 text-orange-500" />
                        Serie {loyaltyStreak} jour{loyaltyStreak > 1 ? 's' : ''}
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex-shrink-0">
                  <p className="text-lg font-bold text-emerald-600">{loyaltyPoints.toLocaleString('fr-FR')}</p>
                  <p className="text-[10px] text-muted-foreground text-right">points</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.section>

        {/* SAFETY STRIP */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
          <Card className="bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800">
            <CardContent className="p-3 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0">
                <Shield className="h-5 w-5 text-emerald-600" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                  Partagez votre trajet en direct
                </p>
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  Vos proches peuvent suivre votre position en temps réel
                </p>
              </div>
              <Button variant="outline" size="sm" className="border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-300 rounded-xl flex-shrink-0" onClick={() => {
                setTripSharingEnabled(!tripSharingEnabled)
                if (!tripSharingEnabled) {
                  toast.success('Partage de trajet active. Vos contacts proches peuvent suivre votre position.')
                } else {
                  toast.success('Partage de trajet desactive.')
                }
              }}>
                {tripSharingEnabled ? 'Desactiver' : 'Activer'}
              </Button>
            </CardContent>
          </Card>
        </motion.section>

        {/* STATS MINI */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
          {analyticsLoading ? (
            <div className="grid grid-cols-3 gap-3">
              {[0, 1, 2].map((i) => (
                <Card key={i} className="text-center p-3 space-y-2">
                  <Skeleton className="h-8 w-16 mx-auto" />
                  <Skeleton className="h-3 w-14 mx-auto" />
                </Card>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              <Card className="text-center p-3">
                <p className="text-2xl font-bold text-emerald-600">{stats?.totalRides ?? 0}</p>
                <p className="text-xs text-muted-foreground">Courses</p>
              </Card>
              <Card className="text-center p-3">
                <div className="flex items-center justify-center gap-1">
                  <p className="text-2xl font-bold text-amber-600">{stats?.averageRating ? stats.averageRating.toFixed(1) : '0.0'}</p>
                  <Star className="h-4 w-4 text-amber-500" />
                </div>
                <p className="text-xs text-muted-foreground">Note</p>
              </Card>
              <Card className="text-center p-3">
                <p className="text-2xl font-bold text-emerald-600">
                  {stats?.totalRevenue != null
                    ? stats.totalRevenue >= 1_000_000
                      ? `${(stats.totalRevenue / 1_000_000).toFixed(1)}M`
                      : stats.totalRevenue >= 1_000
                        ? `${Math.round(stats.totalRevenue / 1_000)}K`
                        : String(stats.totalRevenue)
                    : '0'}
                </p>
                <p className="text-xs text-muted-foreground">GNF Revenus</p>
              </Card>
            </div>
          )}
        </motion.section>
      </main>

      {/* MOBILE BOTTOM NAV */}
      <nav className="fixed bottom-0 left-0 right-0 sm:hidden mova-glass border-t border-border/50 z-50">
        <div className="flex items-center justify-around py-2 px-4">
          {[
            { icon: <Home className="h-5 w-5" />, label: 'Accueil', active: true },
            { icon: <Car className="h-5 w-5" />, label: 'Courses', action: () => setView('passenger') },
            { icon: <Wallet className="h-5 w-5" />, label: 'Wallet', action: () => setView('wallet') },
            { icon: <Phone className="h-5 w-5" />, label: 'Support', action: () => setShowSupport(true) },
          ].map((tab, i) => (
            <button
              key={i}
              onClick={tab.action}
              className="flex flex-col items-center gap-1 px-3 py-1 relative min-h-[44px]"
            >
              <span className={tab.active ? 'text-emerald-600' : 'text-muted-foreground'}>
                {tab.icon}
              </span>
              <span className={`text-[10px] font-medium ${tab.active ? 'text-emerald-600' : 'text-muted-foreground'}`}>
                {tab.label}
              </span>
              {tab.active && (
                <motion.div layoutId="tab-indicator" className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-emerald-500" />
              )}
            </button>
          ))}
        </div>
      </nav>

      {/* REFERRAL DIALOG */}
      <Dialog open={showReferral} onOpenChange={setShowReferral}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-emerald-600" />
              Parrainez vos amis
            </DialogTitle>
            <DialogDescription>
              Partagez votre code et gagnez des credits de course pour chaque ami qui rejoint MOVA.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex flex-col items-center gap-3 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
              <p className="text-sm text-muted-foreground">Votre code de parrainage</p>
              <p className="text-3xl font-bold tracking-widest text-emerald-700 dark:text-emerald-300">
                {user?.id ? `MOVA-${user.id.toUpperCase().slice(0, 6)}` : 'MOVA-DEMO01'}
              </p>
              <p className="text-xs text-emerald-600 dark:text-emerald-400 text-center">
                Chaque ami inscrit = 2 000 GNF de credit pour vous et votre ami
              </p>
            </div>
            <Button
              className="w-full mova-gradient font-semibold rounded-xl"
              onClick={async () => {
                const code = user?.id ? `MOVA-${user.id.toUpperCase().slice(0, 6)}` : 'MOVA-DEMO01'
                const link = `https://mova.gn/parrainage/${code}`
                if (navigator.share) {
                  try {
                    await navigator.share({
                      title: 'Rejoignez MOVA',
                      text: `Utilisez mon code ${code} sur MOVA pour obtenir 2 000 GNF de credit !`,
                      url: link,
                    })
                  } catch {
                    // User cancelled share
                  }
                } else {
                  await navigator.clipboard.writeText(`${link}\nCode: ${code}`)
                  toast.success('Lien copie dans le presse-papier !')
                }
              }}
            >
              <Share2 className="h-4 w-4 mr-2" />
              Partager le lien
            </Button>
            <Button
              variant="outline"
              className="w-full rounded-xl"
              onClick={async () => {
                const code = user?.id ? `MOVA-${user.id.toUpperCase().slice(0, 6)}` : 'MOVA-DEMO01'
                await navigator.clipboard.writeText(code)
                setReferralCopied(true)
                toast.success('Code copie !')
                setTimeout(() => setReferralCopied(false), 2000)
              }}
            >
              {referralCopied ? <CopyCheck className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
              {referralCopied ? 'Copie' : 'Copier le code'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* SUPPORT DIALOG */}
      <Dialog open={showSupport} onOpenChange={setShowSupport}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Headphones className="h-5 w-5 text-emerald-600" />
              Aide & Support
            </DialogTitle>
            <DialogDescription>
              Notre equipe est disponible 24h/24 et 7j/7 pour vous aider.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Card className="mova-card-hover cursor-pointer" onClick={() => window.open('tel:+224620000000') }>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
                  <Phone className="h-5 w-5 text-emerald-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold">Appeler le support</p>
                  <p className="text-xs text-muted-foreground">+224 620 00 00 00</p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
            <Card className="mova-card-hover cursor-pointer" onClick={() => window.open('mailto:support@mova.gn') }>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
                  <Mail className="h-5 w-5 text-amber-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold">Envoyer un email</p>
                  <p className="text-xs text-muted-foreground">support@mova.gn</p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
            <Card className="mova-card-hover cursor-pointer" onClick={() => window.open('https://wa.me/224620000000', '_blank') }>
              <CardContent className="flex items-center gap-3 p-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
                  <MessageCircle className="h-5 w-5 text-emerald-600" />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold">WhatsApp</p>
                  <p className="text-xs text-muted-foreground">Ecrivez-nous sur WhatsApp</p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </div>
        </DialogContent>
      </Dialog>

      {/* ASSISTANT FAB */}
      {!showAssistant && (
        <motion.button
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 20, delay: 0.5 }}
          onClick={() => setShowAssistant(true)}
          className="fixed bottom-20 right-4 sm:bottom-6 sm:right-6 z-50 size-14 rounded-full bg-gradient-to-br from-emerald-500 to-emerald-600 text-white shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/40 hover:scale-105 active:scale-95 transition-all flex items-center justify-center"
        >
          <MessageCircle className="size-6" />
          <span className="absolute -top-0.5 -right-0.5 size-3 rounded-full bg-emerald-300 animate-pulse" />
        </motion.button>
      )}

      <NotificationPanel open={showNotifications} onOpenChange={setShowNotifications} />
      <LoyaltyPanel open={showLoyalty} onOpenChange={setShowLoyalty} />
      <AssistantPanel open={showAssistant} onOpenChange={setShowAssistant} />

      {/* SCHOOL TRANSPORT DIALOG */}
      <Dialog open={showSchoolTransport} onOpenChange={setShowSchoolTransport}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto mova-scrollbar">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5 text-emerald-600" />
              Transport scolaire
            </DialogTitle>
            <DialogDescription>
              Reservez un transport regulier pour vos enfants vers leur ecole.
            </DialogDescription>
          </DialogHeader>
          <SchoolTransportForm onClose={() => setShowSchoolTransport(false)} />
        </DialogContent>
      </Dialog>

      {/* INTERURBAN DIALOG */}
      <Dialog open={showInterurban} onOpenChange={setShowInterurban}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto mova-scrollbar">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Plane className="h-5 w-5 text-emerald-600" />
              Transport interurbain
            </DialogTitle>
            <DialogDescription>
              Reservez un trajet entre les principales villes de Guinée.
            </DialogDescription>
          </DialogHeader>
          <InterurbanBookingForm onClose={() => setShowInterurban(false)} />
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ─── Interurban Booking Form ───────────────────────────────────────────────────

const INTERURBAN_CITIES = [
  'Conakry', 'Kindia', 'Labe', 'Kankan', 'Nzerekore', 'Boke', 'Mamou', 'Kissidougou'
]

// Approximate distance matrix (km) from Conakry
// Distances reelles entre villes guineennes (en km)
const DISTANCE_MATRIX: Record<string, Record<string, number>> = {
  Conakry:     { Kindia: 135, Labe: 450, Kankan: 590, Nzerekore: 970, Boke: 250, Mamou: 310, Kissidougou: 515 },
  Kindia:      { Conakry: 135, Labe: 315, Kankan: 455, Nzerekore: 835, Boke: 310, Mamou: 175, Kissidougou: 380 },
  Labe:        { Conakry: 450, Kindia: 315, Kankan: 200, Nzerekore: 520, Boke: 200, Mamou: 140, Kissidougou: 300 },
  Kankan:      { Conakry: 590, Kindia: 455, Labe: 200, Nzerekore: 380, Boke: 400, Mamou: 280, Kissidougou: 200 },
  Nzerekore:   { Conakry: 970, Kindia: 835, Labe: 520, Kankan: 380, Boke: 780, Mamou: 660, Kissidougou: 310 },
  Boke:        { Conakry: 250, Kindia: 310, Labe: 200, Kankan: 400, Nzerekore: 780, Mamou: 310, Kissidougou: 500 },
  Mamou:       { Conakry: 310, Kindia: 175, Labe: 140, Kankan: 280, Nzerekore: 660, Boke: 310, Kissidougou: 260 },
  Kissidougou: { Conakry: 515, Kindia: 380, Labe: 300, Kankan: 200, Nzerekore: 310, Boke: 500, Mamou: 260 },
}

const VEHICLE_OPTIONS = [
  { type: 'standard', name: 'Standard', icon: <Car className="size-4" />, pricePerKm: 800 },
  { type: 'premium', name: 'Premium', icon: <Sparkles className="size-4" />, pricePerKm: 1200 },
  { type: 'van', name: 'Van (6 places)', icon: <Users className="size-4" />, pricePerKm: 1800 },
]

function InterurbanBookingForm({ onClose }: { onClose: () => void }) {
  const { user } = useAppStore()
  const createBooking = useCreateBooking()
  const [departure, setDeparture] = useState('')
  const [destination, setDestination] = useState('')
  const [travelDate, setTravelDate] = useState('')
  const [travelTime, setTravelTime] = useState('')
  const [passengers, setPassengers] = useState(1)
  const [vehicleType, setVehicleType] = useState('standard')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const distance = departure && destination && departure !== destination
    ? DISTANCE_MATRIX[departure]?.[destination] ?? 0
    : 0

  const selectedVehicle = VEHICLE_OPTIONS.find(v => v.type === vehicleType)
  const estimatedFare = Math.round(distance * (selectedVehicle?.pricePerKm ?? 800))
  const estimatedDuration = Math.round(distance / 60 * 60) // ~60 km/h average

  const formatGNF = (amount: number) => new Intl.NumberFormat('fr-FR').format(amount) + ' GNF'

  const handleSwap = () => {
    const temp = departure
    setDeparture(destination)
    setDestination(temp)
  }

  const getMinDate = () => {
    const today = new Date()
    return today.toISOString().split('T')[0]
  }

  const handleSubmit = async () => {
    if (!departure || !destination || departure === destination) {
      toast.error('Veuillez selectionner des villes de depart et d\'arrivee differentes.')
      return
    }
    if (!travelDate || !travelTime) {
      toast.error('Veuillez selectionner une date et une heure de depart.')
      return
    }

    setIsSubmitting(true)
    try {
      const scheduledFor = `${travelDate}T${travelTime}:00`
      await createBooking.mutateAsync({
        passengerId: user?.id || 'demo',
        pickupAddress: departure,
        pickupLat: 0,
        pickupLng: 0,
        pickupZone: departure,
        dropoffAddress: destination,
        dropoffLat: 0,
        dropoffLng: 0,
        dropoffZone: destination,
        scheduledFor,
        vehicleType,
        notes: `Interurbain - ${passengers} passager${passengers > 1 ? 's' : ''} - ~${distance}km`,
      })
      toast.success('Reservation interurbain confirmee !', {
        description: `${departure} → ${destination} le ${new Date(travelDate).toLocaleDateString('fr-FR')}`,
      })
      onClose()
    } catch {
      toast.error('Erreur lors de la reservation. Veuillez reessayer.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-4 py-2">
      {/* City Selection */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Ville de depart</Label>
        <Select value={departure} onValueChange={setDeparture}>
          <SelectTrigger>
            <MapPin className="size-4 text-emerald-500 mr-1 shrink-0" />
            <SelectValue placeholder="Choisir la ville de depart" />
          </SelectTrigger>
          <SelectContent>
            {INTERURBAN_CITIES.map((city) => (
              <SelectItem key={city} value={city} disabled={city === destination}>
                {city}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex justify-center">
        <Button variant="outline" size="icon" className="rounded-full" onClick={handleSwap} title="Inverser">
          <ArrowUpDown className="size-4" />
        </Button>
      </div>

      <div className="space-y-2">
        <Label className="text-xs font-medium">Ville de destination</Label>
        <Select value={destination} onValueChange={setDestination}>
          <SelectTrigger>
            <MapPinned className="size-4 text-amber-500 mr-1 shrink-0" />
            <SelectValue placeholder="Choisir la destination" />
          </SelectTrigger>
          <SelectContent>
            {INTERURBAN_CITIES.map((city) => (
              <SelectItem key={city} value={city} disabled={city === departure}>
                {city}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Route indicator */}
      {departure && destination && departure !== destination && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2">
          <Route className="size-3.5 text-emerald-500" />
          <span>{departure}</span>
          <ChevronRight className="size-3" />
          <span>{destination}</span>
          <Badge variant="secondary" className="ml-auto text-[10px]">{distance} km</Badge>
        </div>
      )}

      {/* Date & Time */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label className="text-xs font-medium">Date de depart</Label>
          <Input
            type="date"
            min={getMinDate()}
            value={travelDate}
            onChange={(e) => setTravelDate(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label className="text-xs font-medium">Heure de depart</Label>
          <Input
            type="time"
            value={travelTime}
            onChange={(e) => setTravelTime(e.target.value)}
          />
        </div>
      </div>

      {/* Passengers */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Nombre de passagers</Label>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9"
            onClick={() => setPassengers(Math.max(1, passengers - 1))}
            disabled={passengers <= 1}
          >
            <Minus className="size-4" />
          </Button>
          <span className="text-lg font-bold w-8 text-center">{passengers}</span>
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9"
            onClick={() => setPassengers(Math.min(6, passengers + 1))}
            disabled={passengers >= 6}
          >
            <Plus className="size-4" />
          </Button>
          <span className="text-xs text-muted-foreground ml-2">
            {passengers > 4 ? 'Van recommande' : ''}
          </span>
        </div>
      </div>

      {/* Vehicle Type */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Type de vehicule</Label>
        <div className="grid grid-cols-3 gap-2">
          {VEHICLE_OPTIONS.map((v) => (
            <Card
              key={v.type}
              className={`cursor-pointer transition-all ${
                vehicleType === v.type
                  ? 'ring-2 ring-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                  : 'mova-card-hover'
              }`}
              onClick={() => setVehicleType(v.type)}
            >
              <CardContent className="p-3 text-center space-y-1">
                <div className={vehicleType === v.type ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}>
                  {v.icon}
                </div>
                <p className={`text-xs font-semibold ${vehicleType === v.type ? 'text-emerald-700 dark:text-emerald-300' : ''}`}>
                  {v.name}
                </p>
                <p className="text-[10px] text-muted-foreground">{formatGNF(v.pricePerKm)}/km</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Estimated Fare */}
      {distance > 0 && (
        <Card className="border-emerald-200 dark:border-emerald-800 overflow-hidden">
          <div className="mova-gradient px-4 py-3">
            <p className="text-center text-sm font-medium text-white/80">Tarif estime</p>
            <p className="text-center text-2xl font-bold text-white">{formatGNF(estimatedFare)}</p>
          </div>
          <CardContent className="p-3">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-[10px] text-muted-foreground">Distance</p>
                <p className="text-sm font-semibold">{distance} km</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground">Duree est.</p>
                <p className="text-sm font-semibold">~{estimatedDuration} min</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground">Passagers</p>
                <p className="text-sm font-semibold">{passengers}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Info banner */}
      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
        <div className="flex items-start gap-2">
          <Clock className="size-4 text-amber-600 mt-0.5 shrink-0" />
          <div>
            <p className="text-xs font-medium text-amber-800 dark:text-amber-300">Trajet programme</p>
            <p className="text-[10px] text-amber-600 dark:text-amber-400 mt-0.5">
              Les trajets interurbains sont planifies a l&apos;avance. Votre reservation sera confirmee par le chauffeur 24h avant le depart.
            </p>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-2">
        <Button variant="outline" className="flex-1" onClick={onClose}>
          <X className="size-4 mr-1.5" />
          Annuler
        </Button>
        <Button
          className="flex-[2] mova-gradient text-white font-semibold"
          onClick={handleSubmit}
          disabled={!departure || !destination || departure === destination || !travelDate || !travelTime || isSubmitting}
        >
          {isSubmitting ? (
            <Loader2 className="size-4 mr-2 animate-spin" />
          ) : (
            <Check className="size-4 mr-2" />
          )}
          {isSubmitting ? 'Reservation...' : 'Reserver'}
        </Button>
      </div>
    </div>
  )
}

// ─── School Transport Booking Form ───────────────────────────────────────────

const POPULAR_SCHOOLS = [
  'Lycee Kipe',
  'Lycee Donka',
  'Lycee Matakan',
  'Lycee Sainte-Marie',
  'CEG Almamya',
  'Ecole Primaire Almamya',
  'Ecole Primaire Kipe',
  'Groupe Scolaire Lansana Conte',
]

const WEEK_DAYS = [
  { key: 'lun', label: 'Lun' },
  { key: 'mar', label: 'Mar' },
  { key: 'mer', label: 'Mer' },
  { key: 'jeu', label: 'Jeu' },
  { key: 'ven', label: 'Ven' },
]

const SCHOOL_VEHICLE_OPTIONS = [
  { type: 'standard', name: 'Standard', icon: <Car className="size-4" />, pricePerTrip: 2500 },
  { type: 'van', name: 'Van', icon: <Users className="size-4" />, pricePerTrip: 4000 },
]

function SchoolTransportForm({ onClose }: { onClose: () => void }) {
  const { user } = useAppStore()
  const createBooking = useCreateBooking()
  const [childName, setChildName] = useState('')
  const [schoolName, setSchoolName] = useState('')
  const [schoolSuggestions, setSchoolSuggestions] = useState<string[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [homeAddress, setHomeAddress] = useState('')
  const [selectedDays, setSelectedDays] = useState<string[]>(['lun', 'mar', 'mer', 'jeu', 'ven'])
  const [pickupTime, setPickupTime] = useState('07:00')
  const [returnTime, setReturnTime] = useState('16:00')
  const [numChildren, setNumChildren] = useState(1)
  const [vehicleType, setVehicleType] = useState('standard')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const formatGNF = (amount: number) => new Intl.NumberFormat('fr-FR').format(amount) + ' GNF'

  const selectedVehicle = SCHOOL_VEHICLE_OPTIONS.find(v => v.type === vehicleType)
  const pricePerTrip = (selectedVehicle?.pricePerTrip ?? 2500) * numChildren
  const monthlyFare = pricePerTrip * selectedDays.length * 4 // ~4 weeks per month

  const handleSchoolInput = (value: string) => {
    setSchoolName(value)
    if (value.length >= 2) {
      const filtered = POPULAR_SCHOOLS.filter(s =>
        s.toLowerCase().includes(value.toLowerCase())
      )
      setSchoolSuggestions(filtered)
      setShowSuggestions(filtered.length > 0)
    } else {
      setSchoolSuggestions([])
      setShowSuggestions(false)
    }
  }

  const handleSelectSchool = (school: string) => {
    setSchoolName(school)
    setShowSuggestions(false)
  }

  const toggleDay = (day: string) => {
    setSelectedDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    )
  }

  const handleSubmit = async () => {
    if (!childName.trim()) {
      toast.error('Veuillez saisir le nom de l\'enfant.')
      return
    }
    if (!schoolName.trim()) {
      toast.error('Veuillez saisir le nom de l\'ecole.')
      return
    }
    if (!homeAddress.trim()) {
      toast.error('Veuillez saisir l\'adresse domicile.')
      return
    }
    if (selectedDays.length === 0) {
      toast.error('Veuillez selectionner au moins un jour de la semaine.')
      return
    }

    setIsSubmitting(true)
    try {
      const daysLabel = selectedDays.map(d => WEEK_DAYS.find(w => w.key === d)?.label).join(', ')
      await createBooking.mutateAsync({
        passengerId: user?.id || 'demo',
        pickupAddress: homeAddress,
        pickupLat: 0,
        pickupLng: 0,
        pickupZone: 'Conakry',
        dropoffAddress: schoolName,
        dropoffLat: 0,
        dropoffLng: 0,
        dropoffZone: 'Conakry',
        vehicleType,
        scheduledFor: new Date().toISOString(),
        notes: `Transport scolaire - Enfant: ${childName} - Ecole: ${schoolName} - Jours: ${daysLabel} - Aller: ${pickupTime} - Retour: ${returnTime} - ${numChildren} enfant${numChildren > 1 ? 's' : ''} - Tarif mensuel: ${formatGNF(monthlyFare)}`,
      })
      toast.success('Reservation transport scolaire confirmee !', {
        description: `${childName} - ${schoolName} - ${formatGNF(monthlyFare)}/mois`,
      })
      onClose()
    } catch {
      toast.error('Erreur lors de la reservation. Veuillez reessayer.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-4 py-2">
      {/* Child Name */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Nom de l&apos;enfant</Label>
        <Input
          placeholder="Ex: Aminata Diallo"
          value={childName}
          onChange={(e) => setChildName(e.target.value)}
        />
      </div>

      {/* School Name with Autocomplete */}
      <div className="space-y-2 relative">
        <Label className="text-xs font-medium">Nom de l&apos;ecole</Label>
        <div className="relative">
          <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-emerald-500" />
          <Input
            placeholder="Rechercher une ecole..."
            value={schoolName}
            onChange={(e) => handleSchoolInput(e.target.value)}
            onFocus={() => {
              if (schoolSuggestions.length > 0) setShowSuggestions(true)
            }}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
            className="pl-9"
          />
        </div>
        {showSuggestions && (
          <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-popover border border-border rounded-lg shadow-lg overflow-hidden">
            {schoolSuggestions.map((school) => (
              <button
                key={school}
                className="w-full text-left px-3 py-2 text-sm hover:bg-accent transition-colors flex items-center gap-2"
                onMouseDown={() => handleSelectSchool(school)}
              >
                <GraduationCap className="size-3.5 text-emerald-500 shrink-0" />
                {school}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Home Address */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Adresse domicile</Label>
        <div className="relative">
          <Home className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-amber-500" />
          <Input
            placeholder="Ex: Cite des Enseignants, Ratoma"
            value={homeAddress}
            onChange={(e) => setHomeAddress(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Schedule Days */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Jours de cours</Label>
        <div className="flex gap-2">
          {WEEK_DAYS.map((day) => {
            const isSelected = selectedDays.includes(day.key)
            return (
              <button
                key={day.key}
                onClick={() => toggleDay(day.key)}
                className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-all ${
                  isSelected
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-muted text-muted-foreground hover:bg-accent'
                }`}
              >
                {day.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Times */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label className="text-xs font-medium">Heure aller</Label>
          <Input
            type="time"
            value={pickupTime}
            onChange={(e) => setPickupTime(e.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label className="text-xs font-medium">Heure retour</Label>
          <Input
            type="time"
            value={returnTime}
            onChange={(e) => setReturnTime(e.target.value)}
          />
        </div>
      </div>

      {/* Number of Children */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Nombre d&apos;enfants</Label>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => setNumChildren(Math.max(1, numChildren - 1))}
            disabled={numChildren <= 1}
          >
            <Minus className="size-3" />
          </Button>
          <span className="text-lg font-bold w-8 text-center">{numChildren}</span>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => setNumChildren(Math.min(5, numChildren + 1))}
            disabled={numChildren >= 5}
          >
            <Plus className="size-3" />
          </Button>
          <span className="text-xs text-muted-foreground ml-2">Maximum 5</span>
        </div>
      </div>

      {/* Vehicle Type */}
      <div className="space-y-2">
        <Label className="text-xs font-medium">Type de vehicule</Label>
        <div className="grid grid-cols-2 gap-2">
          {SCHOOL_VEHICLE_OPTIONS.map((v) => {
            const isSelected = vehicleType === v.type
            return (
              <Card
                key={v.type}
                className={`cursor-pointer transition-all ${
                  isSelected
                    ? 'ring-2 ring-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                    : 'mova-card-hover'
                }`}
                onClick={() => setVehicleType(v.type)}
              >
                <CardContent className="p-3 text-center space-y-1">
                  <div className={`mx-auto ${isSelected ? 'text-emerald-600' : 'text-muted-foreground'}`}>
                    {v.icon}
                  </div>
                  <p className="text-xs font-medium">{v.name}</p>
                  <p className="text-[10px] text-muted-foreground">{formatGNF(v.pricePerTrip)}/trajet</p>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>

      {/* Estimated Monthly Fare */}
      <Card className="bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800">
        <CardContent className="p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Tarif par trajet</span>
            <span className="text-sm font-semibold">{formatGNF(pricePerTrip)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Jours par semaine</span>
            <span className="text-sm font-semibold">{selectedDays.length} jours</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Trajets par mois</span>
            <span className="text-sm font-semibold">{selectedDays.length * 4 * 2} aller-retour</span>
          </div>
          <div className="border-t border-emerald-200 dark:border-emerald-700 pt-2 mt-1">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                Tarif mensuel estime
              </span>
              <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                {formatGNF(monthlyFare)}
              </span>
            </div>
            <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5">
              ~20 jours de cours par mois (aller-retour)
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Submit */}
      <Button
        className="w-full mova-gradient font-semibold rounded-xl"
        onClick={handleSubmit}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="size-4 mr-2 animate-spin" />
            Reservation en cours...
          </>
        ) : (
          <>
            <Check className="size-4 mr-2" />
            Confirmer la reservation - {formatGNF(monthlyFare)}/mois
          </>
        )}
      </Button>
    </div>
  )
}
