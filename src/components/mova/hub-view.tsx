'use client'

import { useEffect, useState } from 'react'
import { useAppStore } from '@/lib/mova/store'
import { toast } from 'sonner'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { useLoyalty } from '@/lib/mova/api-hooks'
import {
  Car, Bike, Package, Users, MapPinned, Calendar,
  Wallet, Gift, UserPlus, Building2, GraduationCap,
  Headphones, Home, Building, Bell, Shield, MapPin,
  ChevronRight, Clock, ArrowRight, Star, Zap,
  Truck, Plane, Phone, CreditCard, Flame
} from 'lucide-react'
import AssistantPanel from '@/components/mova/assistant-panel'

// ─── Loyalty Mini Card (for hub) ──────────────────────────────────────

function LoyaltyCard() {
  const { user } = useAppStore()
  const { data, isLoading } = useLoyalty(user?.id || null)

  if (isLoading || !data) return null

  return (
    <Card className="overflow-hidden border-0 shadow-lg cursor-pointer hover:shadow-xl transition-shadow"
      onClick={() => toast.info(`${data.points.toLocaleString('fr-FR')} points — Niveau ${data.tierLabel}`)}
    >
      <CardContent className="p-0">
        <div className="flex items-center">
          {/* Left: gradient section */}
          <div className="mova-gradient px-4 py-4 flex flex-col items-center justify-center min-w-[90px]">
            <Flame className="h-5 w-5 text-amber-300 mb-1" />
            <span className="text-2xl font-black text-white leading-none">{data.points.toLocaleString('fr-FR')}</span>
            <span className="text-[10px] text-white/70 mt-0.5">points</span>
          </div>
          {/* Right: info */}
          <div className="flex-1 p-3 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <Badge
                className="text-[10px] font-bold px-2 py-0 border-0"
                style={{ backgroundColor: `${data.tierColor}20`, color: data.tierColor }}
              >
                {data.tierLabel}
              </Badge>
              <span className="text-xs text-muted-foreground">Niveau fidélité</span>
            </div>
            {data.progressToNext && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground">Prochain : {data.nextTier}</span>
                  <span className="font-semibold text-emerald-600">{data.progressToNext.percentage}%</span>
                </div>
                <Progress value={data.progressToNext.percentage} className="h-1.5" />
              </div>
            )}
            {!data.progressToNext && (
              <p className="text-xs text-amber-600 dark:text-amber-400 font-medium">Niveau maximum !</p>
            )}
          </div>
          <ChevronRight className="h-4 w-4 text-muted-foreground mr-3 flex-shrink-0" />
        </div>
      </CardContent>
    </Card>
  )
}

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
  const { user, setView, loginAs, logout } = useAppStore()
  const [mounted, setMounted] = useState(false)

  useEffect(() => { queueMicrotask(() => setMounted(true)) }, [])

  const firstName = user?.name?.split(' ')[0] || 'Utilisateur'

  const services: ServiceItem[] = [
    { id: 'vtc', name: 'VTC / Course', icon: <Car className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', view: 'passenger' },
    { id: 'moto', name: 'Moto-Taxi', icon: <Bike className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', comingSoon: true, badge: 'Bientôt', badgeColor: 'bg-amber-100 text-amber-700' },
    { id: 'delivery', name: 'Livraison', icon: <Package className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', view: 'delivery', badge: 'Populaire', badgeColor: 'bg-emerald-100 text-emerald-700' },
    { id: 'carpool', name: 'Covoiturage', icon: <Users className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', comingSoon: true },
    { id: 'intercity', name: 'Interurbain', icon: <Plane className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', comingSoon: true },
    { id: 'scheduled', name: 'Réservation', icon: <Calendar className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', comingSoon: true },
    { id: 'wallet', name: 'Mon Wallet', icon: <Wallet className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', view: 'wallet' },
    { id: 'promos', name: 'Promotions', icon: <Gift className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', action: () => toast.success('3 promotions actives !') },
    { id: 'corporate', name: 'Mon Entreprise', icon: <Building2 className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', view: 'corporate' },
    { id: 'referral', name: 'Parrainage', icon: <UserPlus className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', action: () => toast.info('Invitez vos amis et gagnez des courses gratuites !') },
    { id: 'school', name: 'Transport Scolaire', icon: <GraduationCap className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', comingSoon: true },
    { id: 'help', name: 'Aide & Support', icon: <Headphones className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', action: () => toast.info('Centre d\'aide disponible 24/7') },
  ]

  const recentActivity = [
    { title: 'Course vers Aéroport', time: 'il y a 2h', amount: '-15,000 GNF', status: 'done' },
    { title: 'Livraison Marché Madina', time: 'il y a 5h', amount: '-8,000 GNF', status: 'done' },
    { title: 'Recharge Wallet', time: 'hier', amount: '+50,000 GNF', status: 'credit' },
    { title: 'Course Palais du Peuple', time: 'hier', amount: '-8,000 GNF', status: 'done' },
    { title: 'Cashback parrainage', time: 'il y a 3j', amount: '+5,000 GNF', status: 'credit' },
  ]

  const handleServiceClick = (service: ServiceItem) => {
    if (service.comingSoon) {
      toast.info(`"${service.name}" sera bientôt disponible à Conakry !`)
      return
    }
    if (service.view) {
      setView(service.view as 'passenger' | 'driver' | 'admin' | 'wallet' | 'corporate' | 'delivery')
      return
    }
    if (service.action) {
      service.action()
    }
  }

  const formatGNF = (amount: string) => amount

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
            <Button variant="ghost" size="icon" className="relative rounded-full" onClick={() => toast.info('Aucune notification')}>
              <Bell className="h-5 w-5" />
              <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-red-500 rounded-full border-2 border-background" />
            </Button>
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
                  <Button variant="ghost" size="sm" className="text-white/90 hover:bg-white/20 hover:text-white rounded-lg">
                    <Home className="h-4 w-4 mr-1" /> Maison
                  </Button>
                  <Button variant="ghost" size="sm" className="text-white/90 hover:bg-white/20 hover:text-white rounded-lg">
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
            </h2>
            <button className="text-xs text-emerald-600 font-medium hover:underline">Voir tout</button>
          </div>
          <ScrollArea className="w-full">
            <div className="flex gap-3 pb-3">
              <Card className="min-w-[280px] flex-shrink-0 overflow-hidden border-0 shadow-lg">
                <div className="mova-gradient p-4 text-white">
                  <Badge className="bg-white/20 text-white border-0 mb-2">🎯 BIENVENUE50</Badge>
                  <h3 className="font-bold text-lg">50% sur votre 1ère course</h3>
                  <p className="text-sm text-white/80 mt-1">Nouvel utilisateur ? Profitez de cette offre exclusive !</p>
                  <Button className="mt-3 bg-white text-emerald-700 hover:bg-white/90 font-semibold rounded-xl shadow-lg">
                    Profiter <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </Card>
              <Card className="min-w-[280px] flex-shrink-0 overflow-hidden border-0 shadow-lg">
                <div className="bg-gradient-to-br from-amber-500 to-emerald-600 p-4 text-white">
                  <Badge className="bg-white/20 text-white border-0 mb-2">🚗 Pack Économie</Badge>
                  <h3 className="font-bold text-lg">5 courses = 12,000 GNF</h3>
                  <p className="text-sm text-white/80 mt-1">Au lieu de 15,000 GNF. Économisez 3,000 GNF !</p>
                  <Button className="mt-3 bg-white text-amber-700 hover:bg-white/90 font-semibold rounded-xl shadow-lg">
                    Acheter <ArrowRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </Card>
              <Card className="min-w-[280px] flex-shrink-0 overflow-hidden border-0 shadow-lg">
                <div className="bg-gradient-to-br from-emerald-600 to-emerald-800 p-4 text-white">
                  <Badge className="bg-white/20 text-white border-0 mb-2">📱 Mobile Money</Badge>
                  <h3 className="font-bold text-lg">Payez avec Orange / MTN</h3>
                  <p className="text-sm text-white/80 mt-1">Rechargez votre wallet et payez sans cash</p>
                  <Button className="mt-3 bg-white text-emerald-700 hover:bg-white/90 font-semibold rounded-xl shadow-lg">
                    Configurer <CreditCard className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              </Card>
            </div>
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </motion.section>

        {/* LOYALTY CARD */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
          <LoyaltyCard />
        </motion.section>

        {/* RECENT ACTIVITY */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Clock className="h-4 w-4 text-emerald-500" />
              Activité récente
            </h2>
            <button className="text-xs text-emerald-600 font-medium hover:underline">Tout voir</button>
          </div>
          <Card className="divide-y divide-border">
            {recentActivity.map((activity, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.05 }}
                className="flex items-center gap-3 px-4 py-3 hover:bg-accent/50 transition-colors cursor-pointer"
              >
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                  activity.status === 'credit' ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-muted'
                }`}>
                  {activity.status === 'credit'
                    ? <Wallet className="h-4 w-4 text-emerald-600" />
                    : activity.title.includes('Livraison')
                    ? <Truck className="h-4 w-4 text-muted-foreground" />
                    : <Car className="h-4 w-4 text-muted-foreground" />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{activity.title}</p>
                  <p className="text-xs text-muted-foreground">{activity.time}</p>
                </div>
                <span className={`text-sm font-semibold ${activity.status === 'credit' ? 'text-emerald-600' : 'text-foreground'}`}>
                  {activity.amount}
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </motion.div>
            ))}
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
              <Button variant="outline" size="sm" className="border-emerald-300 text-emerald-700 dark:border-emerald-700 dark:text-emerald-300 rounded-xl flex-shrink-0">
                Activer
              </Button>
            </CardContent>
          </Card>
        </motion.section>

        {/* STATS MINI */}
        <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
          <div className="grid grid-cols-3 gap-3">
            <Card className="text-center p-3">
              <p className="text-2xl font-bold text-emerald-600">23</p>
              <p className="text-xs text-muted-foreground">Courses</p>
            </Card>
            <Card className="text-center p-3">
              <p className="text-2xl font-bold text-amber-600">4.7 ★</p>
              <p className="text-xs text-muted-foreground">Note</p>
            </Card>
            <Card className="text-center p-3">
              <p className="text-2xl font-bold text-emerald-600">250K</p>
              <p className="text-xs text-muted-foreground">GNF Wallet</p>
            </Card>
          </div>
        </motion.section>
      </main>

      {/* AI ASSISTANT FLOATING PANEL */}
      <AssistantPanel />

      {/* MOBILE BOTTOM NAV */}
      <nav className="fixed bottom-0 left-0 right-0 sm:hidden mova-glass border-t border-border/50 z-50">
        <div className="flex items-center justify-around py-2 px-4">
          {[
            { icon: <Home className="h-5 w-5" />, label: 'Accueil', active: true },
            { icon: <Car className="h-5 w-5" />, label: 'Courses', action: () => setView('passenger') },
            { icon: <Wallet className="h-5 w-5" />, label: 'Wallet', action: () => setView('wallet') },
            { icon: <Phone className="h-5 w-5" />, label: 'Support', action: () => toast.info('Support 24/7') },
          ].map((tab, i) => (
            <button
              key={i}
              onClick={tab.action}
              className="flex flex-col items-center gap-1 px-3 py-1 relative"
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
    </div>
  )
}
