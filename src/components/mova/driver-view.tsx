'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { useAppStore, type Ride } from '@/lib/mova/store'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Car,
  MapPin,
  Navigation,
  Star,
  Clock,
  Wallet,
  Banknote,
  Signal,
  Power,
  User,
  Phone,
  LogOut,
  TrendingUp,
  TrendingDown,
  Route,
  Timer,
  ChevronRight,
  CheckCircle2,
  XCircle,
} from 'lucide-react'

// ── Demo data ──────────────────────────────────────────────────────

const demoLocations = [
  { name: 'Aéroport Gbessia', zone: 'Matoto' },
  { name: 'Marché Madina', zone: 'Matam' },
  { name: 'Hôtel Riviera', zone: 'Kaloum' },
  { name: 'Kipé', zone: 'Ratoma' },
  { name: 'Centre-ville', zone: 'Kaloum' },
  { name: 'Cosa', zone: 'Matoto' },
  { name: 'Almamya', zone: 'Ratoma' },
  { name: 'Belle Vue', zone: 'Dixinn' },
  { name: 'Taady', zone: 'Matam' },
  { name: 'Hamdallaye', zone: 'Matoto' },
]

function randomBetween(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function generateDemoRides(): Ride[] {
  const rides: Ride[] = []
  const usedPairs = new Set<string>()

  for (let i = 0; i < randomBetween(3, 5); i++) {
    let pickupIdx: number, dropoffIdx: number
    let pairKey: string
    let attempts = 0

    do {
      pickupIdx = randomBetween(0, demoLocations.length - 1)
      dropoffIdx = randomBetween(0, demoLocations.length - 1)
      pairKey = `${pickupIdx}-${dropoffIdx}`
      attempts++
    } while (
      (pickupIdx === dropoffIdx || usedPairs.has(pairKey)) &&
      attempts < 20
    )

    if (attempts >= 20) continue
    usedPairs.add(pairKey)

    const pickup = demoLocations[pickupIdx]
    const dropoff = demoLocations[dropoffIdx]
    const fare = randomBetween(3000, 20000)
    const distance = parseFloat((randomBetween(2, 25) + Math.random()).toFixed(1))
    const duration = randomBetween(8, 55)
    const secondsAgo = randomBetween(5, 120)

    rides.push({
      id: `demo-ride-${Date.now()}-${i}`,
      status: 'pending',
      passengerId: `passenger-${i}`,
      pickupAddress: pickup.name,
      pickupLat: 9.5092 + Math.random() * 0.1,
      pickupLng: -13.7122 + Math.random() * 0.1,
      pickupZone: pickup.zone,
      dropoffAddress: dropoff.name,
      dropoffLat: 9.5092 + Math.random() * 0.1,
      dropoffLng: -13.7122 + Math.random() * 0.1,
      dropoffZone: dropoff.zone,
      estimatedFare: fare,
      distance,
      duration,
      createdAt: new Date(Date.now() - secondsAgo * 1000).toISOString(),
    })
  }

  return rides
}

const weeklyData = [
  { day: 'Lun', rides: 6 },
  { day: 'Mar', rides: 9 },
  { day: 'Mer', rides: 5 },
  { day: 'Jeu', rides: 11 },
  { day: 'Ven', rides: 8 },
  { day: 'Sam', rides: 13 },
  { day: 'Dim', rides: 7 },
]

const weeklyEarnings = [
  { day: 'Lun', amount: 145000 },
  { day: 'Mar', amount: 210000 },
  { day: 'Mer', amount: 95000 },
  { day: 'Jeu', amount: 280000 },
  { day: 'Ven', amount: 185000 },
  { day: 'Sam', amount: 320000 },
  { day: 'Dim', amount: 160000 },
]

const recentTransactions = [
  { id: '1', date: "Aujourd'hui 14:32", from: 'Kipé', to: 'Centre-ville', amount: 15000, status: 'completed' as const },
  { id: '2', date: "Aujourd'hui 12:15", from: 'Aéroport', to: 'Hôtel Riviera', amount: 18000, status: 'completed' as const },
  { id: '3', date: "Aujourd'hui 09:45", from: 'Cosa', to: 'Marché Madina', amount: 8000, status: 'cancelled' as const },
  { id: '4', date: 'Hier 18:20', from: 'Belle Vue', to: 'Almamya', amount: 12000, status: 'completed' as const },
  { id: '5', date: 'Hier 15:10', from: 'Hamdallaye', to: 'Kipé', amount: 20000, status: 'completed' as const },
  { id: '6', date: 'Hier 11:30', from: 'Taady', to: 'Centre-ville', amount: 10000, status: 'cancelled' as const },
  { id: '7', date: 'Hier 08:05', from: 'Marché Madina', to: 'Aéroport', amount: 22000, status: 'completed' as const },
]

// ── Helpers ────────────────────────────────────────────────────────

function formatGNF(amount: number): string {
  return new Intl.NumberFormat('fr-GN').format(amount) + ' GNF'
}

function formatTimer(seconds: number): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (h > 0) return `${h}h ${m}min`
  return `${m}min`
}

function formatCountdown(seconds: number): string {
  if (seconds < 60) return `Demandé il y a ${seconds}s`
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `Demandé il y a ${m}min ${s}s`
}

// ── Component ──────────────────────────────────────────────────────

export default function DriverView() {
  const {
    user,
    isDriverOnline,
    availableRides,
    driverEarnings,
    setIsDriverOnline,
    setAvailableRides,
    setDriverEarnings,
    setView,
    logout,
    setIsLoading,
  } = useAppStore()

  const [onlineSeconds, setOnlineSeconds] = useState(23400) // ~6h30min
  const [activeTab, setActiveTab] = useState('dashboard')
  const [earningsPeriod, setEarningsPeriod] = useState('today')
  const [rideTimers, setRideTimers] = useState<Record<string, number>>({})
  const [notificationRides, setNotificationRides] = useState<string[]>([])
  const ridesGenerated = useRef(false)

  // Initialize driver earnings
  useEffect(() => {
    if (driverEarnings === 0) {
      setDriverEarnings(185000)
    }
  }, [driverEarnings, setDriverEarnings])

  // Generate demo rides when going online
  useEffect(() => {
    if (isDriverOnline && !ridesGenerated.current) {
      setIsLoading(true)
      const timer = setTimeout(() => {
        const rides = generateDemoRides()
        setAvailableRides(rides)
        ridesGenerated.current = true
        setIsLoading(false)

        // Show notification animation for first ride
        if (rides.length > 0) {
          setNotificationRides([rides[0].id])
          setTimeout(() => setNotificationRides([]), 5000)
        }
      }, 1200)
      return () => clearTimeout(timer)
    }
  }, [isDriverOnline, setAvailableRides, setIsLoading])

  // Regenerate rides periodically when online
  useEffect(() => {
    if (!isDriverOnline) return

    const interval = setInterval(() => {
      const rides = generateDemoRides()
      setAvailableRides(rides)
      // Flash notification
      if (rides.length > 0) {
        setNotificationRides([rides[0].id])
        setTimeout(() => setNotificationRides([]), 4000)
      }
    }, 30000)

    return () => clearInterval(interval)
  }, [isDriverOnline, setAvailableRides])

  // Online timer
  useEffect(() => {
    if (!isDriverOnline) return

    const interval = setInterval(() => {
      setOnlineSeconds((prev) => prev + 1)
    }, 1000)

    return () => clearInterval(interval)
  }, [isDriverOnline])

  // Ride countdown timers
  useEffect(() => {
    const interval = setInterval(() => {
      setRideTimers((prev) => {
        const next: Record<string, number> = {}
        for (const [id, seconds] of Object.entries(prev)) {
          next[id] = seconds + 1
        }
        return next
      })
    }, 1000)

    return () => clearInterval(interval)
  }, [])

  // Ref to track which ride IDs already have timers (avoids stale closure)
  const timerRideIds = useRef<string[]>([])

  // Initialize ride timers when rides change
  useEffect(() => {
    if (availableRides.length === 0) return
    const newTimers: Record<string, number> = {}
    for (const ride of availableRides) {
      const created = new Date(ride.createdAt).getTime()
      const elapsed = Math.floor((Date.now() - created) / 1000)
      if (!timerRideIds.current.includes(ride.id)) {
        newTimers[ride.id] = elapsed
        timerRideIds.current.push(ride.id)
      }
    }
    if (Object.keys(newTimers).length > 0) {
      setRideTimers((prev) => ({ ...prev, ...newTimers }))
    }
  }, [availableRides])

  const handleToggleOnline = useCallback(() => {
    const newStatus = !isDriverOnline
    setIsDriverOnline(newStatus)
    if (newStatus) {
      ridesGenerated.current = false
      toast.success('Vous êtes en ligne', {
        description: 'Vous recevrez les demandes de course à proximité.',
      })
    } else {
      setAvailableRides([])
      ridesGenerated.current = false
      toast.info('Vous êtes hors ligne', {
        description: 'Vous ne recevrez plus de demandes.',
      })
    }
  }, [isDriverOnline, setIsDriverOnline, setAvailableRides])

  const handleAcceptRide = useCallback(
    (ride: Ride) => {
      toast.success('Course acceptée !', {
        description: `Course vers ${ride.dropoffAddress}`,
      })
      setAvailableRides((prev) => prev.filter((r) => r.id !== ride.id))
      // Simulate earning after a delay
      setTimeout(() => {
        setDriverEarnings((prev) => prev + ride.estimatedFare)
      }, 2000)
    },
    [setAvailableRides, setDriverEarnings]
  )

  const handleLogout = useCallback(() => {
    setIsDriverOnline(false)
    logout()
    toast.success('Déconnecté')
  }, [logout, setIsDriverOnline])

  const earningsData: Record<string, { total: number; rides: number; avgFare: number; distance: number; driveTime: number; change: number }> = {
    today: {
      total: 185000,
      rides: 8,
      avgFare: 23125,
      distance: 42,
      driveTime: 6.5,
      change: 12,
    },
    week: {
      total: 1395000,
      rides: 59,
      avgFare: 23644,
      distance: 312,
      driveTime: 43.2,
      change: 8,
    },
    month: {
      total: 5420000,
      rides: 231,
      avgFare: 23463,
      distance: 1245,
      driveTime: 174,
      change: -3,
    },
  }

  const currentEarnings = earningsData[earningsPeriod]
  const maxWeeklyRides = Math.max(...weeklyData.map((d) => d.rides))
  const maxWeeklyEarnings = Math.max(...weeklyEarnings.map((d) => d.amount))

  const driverInitials = user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase() ?? 'DC'

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* ── Top Bar ──────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 mova-glass border-b border-border">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
          {/* Logo */}
          <button
            onClick={() => setView('landing')}
            className="flex items-center gap-2 shrink-0"
          >
            <div className="w-9 h-9 rounded-xl mova-gradient flex items-center justify-center">
              <Car className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold mova-gradient-text tracking-tight hidden sm:inline">
              MOVA
            </span>
          </button>

          {/* Online Toggle */}
          <div className="flex items-center gap-2.5 bg-muted/60 rounded-full px-3 py-1.5">
            <div className="relative">
              <div
                className={`w-2.5 h-2.5 rounded-full transition-colors duration-500 ${
                  isDriverOnline ? 'bg-emerald-500' : 'bg-red-500'
                }`}
              />
              {isDriverOnline && (
                <div className="absolute inset-0 w-2.5 h-2.5 rounded-full bg-emerald-500 mova-pulse-dot" />
              )}
            </div>
            <Switch
              checked={isDriverOnline}
              onCheckedChange={handleToggleOnline}
              className="data-[state=checked]:bg-emerald-500 data-[state=unchecked]:bg-red-400"
            />
            <span
              className={`text-xs font-medium transition-colors ${
                isDriverOnline ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
              }`}
            >
              {isDriverOnline ? 'En ligne' : 'Hors ligne'}
            </span>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3">
            {/* Earnings Badge */}
            <Badge
              variant="secondary"
              className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300 border-amber-200 dark:border-amber-800 px-3 py-1.5 gap-1.5 text-sm font-semibold cursor-default"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">185K</span>
              <span className="sm:hidden">185K</span>
            </Badge>

            {/* User Avatar */}
            <Avatar className="w-8 h-8 border-2 border-emerald-200 dark:border-emerald-800">
              <AvatarFallback className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200 text-xs font-bold">
                {driverInitials}
              </AvatarFallback>
            </Avatar>
          </div>
        </div>
      </header>

      {/* ── Main Content ─────────────────────────────────────── */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-4 pb-8">
        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          className="w-full"
        >
          <TabsList className="w-full grid grid-cols-4 mb-6 bg-muted/60 p-1 rounded-xl h-auto">
            <TabsTrigger
              value="dashboard"
              className="text-xs sm:text-sm py-2.5 rounded-lg data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-md"
            >
              <span className="hidden sm:inline">Tableau de bord</span>
              <span className="sm:hidden">Dashboard</span>
            </TabsTrigger>
            <TabsTrigger
              value="rides"
              className="text-xs sm:text-sm py-2.5 rounded-lg data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-md"
            >
              Courses
              {isDriverOnline && availableRides.length > 0 && (
                <Badge className="ml-1.5 bg-amber-500 text-white text-[10px] h-4 min-w-4 px-1 flex items-center justify-center">
                  {availableRides.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="earnings"
              className="text-xs sm:text-sm py-2.5 rounded-lg data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-md"
            >
              Revenus
            </TabsTrigger>
            <TabsTrigger
              value="profile"
              className="text-xs sm:text-sm py-2.5 rounded-lg data-[state=active]:bg-emerald-600 data-[state=active]:text-white data-[state=active]:shadow-md"
            >
              Profil
            </TabsTrigger>
          </TabsList>

          {/* ═══ TAB 1: Dashboard ═════════════════════════════ */}
          <TabsContent value="dashboard" className="space-y-6 mt-0">
            {/* Status Card */}
            <Card className="mova-card-hover overflow-hidden border-0 shadow-md">
              <div className="mova-gradient p-6 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      <div
                        className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors duration-500 ${
                          isDriverOnline
                            ? 'bg-white/20 border-2 border-white/40'
                            : 'bg-white/10 border-2 border-white/20'
                        }`}
                      >
                        <Power
                          className={`w-7 h-7 ${
                            isDriverOnline ? 'text-white' : 'text-white/50'
                          }`}
                        />
                      </div>
                      {isDriverOnline && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-white rounded-full flex items-center justify-center">
                          <Signal className="w-2.5 h-2.5 text-emerald-600" />
                        </div>
                      )}
                    </div>
                    <div>
                      <h3 className="text-xl font-bold">
                        {isDriverOnline
                          ? 'Vous êtes en ligne'
                          : 'Vous êtes hors ligne'}
                      </h3>
                      <p className="text-white/70 text-sm mt-0.5">
                        {isDriverOnline
                          ? 'Vous recevez les demandes de course'
                          : 'Activez pour recevoir des courses'}
                      </p>
                    </div>
                  </div>
                  <Switch
                    checked={isDriverOnline}
                    onCheckedChange={handleToggleOnline}
                    className="data-[state=checked]:bg-white/30 scale-125"
                  />
                </div>
                {isDriverOnline && (
                  <div className="mt-4 flex items-center gap-2 bg-white/10 rounded-lg px-4 py-2 w-fit">
                    <Clock className="w-4 h-4 text-white/70" />
                    <span className="text-sm text-white/90">
                      Connecté depuis {formatTimer(onlineSeconds)}
                    </span>
                  </div>
                )}
              </div>
            </Card>

            {/* Summary Cards Grid */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {/* Rides today */}
              <Card className="mova-card-hover border-0 shadow-sm overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
                      <Wallet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground font-medium truncate">
                        Courses aujourd&apos;hui
                      </p>
                      <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                        8
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Today earnings */}
              <Card className="mova-card-hover border-0 shadow-sm overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                      <Banknote className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground font-medium truncate">
                        Revenus du jour
                      </p>
                      <p className="text-xl font-bold text-amber-700 dark:text-amber-400">
                        185K
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Time online */}
              <Card className="mova-card-hover border-0 shadow-sm overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground font-medium truncate">
                        Temps en ligne
                      </p>
                      <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                        {formatTimer(onlineSeconds)}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Average rating */}
              <Card className="mova-card-hover border-0 shadow-sm overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center shrink-0">
                      <Star className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground font-medium truncate">
                        Note moyenne
                      </p>
                      <p className="text-2xl font-bold text-amber-700 dark:text-amber-400">
                        4.9 <span className="text-base">★</span>
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Weekly Chart */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2 px-5 pt-5">
                <CardTitle className="text-sm font-semibold text-muted-foreground">
                  Courses cette semaine
                </CardTitle>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                <div className="flex items-end justify-between gap-2 h-32">
                  {weeklyData.map((d, i) => (
                    <div
                      key={i}
                      className="flex flex-col items-center gap-1.5 flex-1"
                    >
                      <span className="text-[10px] font-semibold text-muted-foreground">
                        {d.rides}
                      </span>
                      <div
                        className="w-full rounded-t-md mova-gradient transition-all duration-700 ease-out"
                        style={{
                          height: `${(d.rides / maxWeeklyRides) * 100}%`,
                          minHeight: '8px',
                          opacity: 0.65 + (d.rides / maxWeeklyRides) * 0.35,
                        }}
                      />
                      <span className="text-[10px] text-muted-foreground font-medium">
                        {d.day}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ═══ TAB 2: Available Rides ═══════════════════════ */}
          <TabsContent value="rides" className="mt-0">
            <AnimatePresence mode="wait">
              {!isDriverOnline ? (
                <motion.div
                  key="offline"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  transition={{ duration: 0.3 }}
                >
                  <Card className="border-0 shadow-sm">
                    <CardContent className="py-16 flex flex-col items-center justify-center text-center gap-4">
                      <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center">
                        <Signal className="w-10 h-10 text-muted-foreground" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-foreground">
                          Vous êtes hors ligne
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          Connectez-vous pour voir les courses disponibles
                        </p>
                      </div>
                      <Button
                        onClick={handleToggleOnline}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                      >
                        <Power className="w-4 h-4" />
                        Se connecter
                      </Button>
                    </CardContent>
                  </Card>
                </motion.div>
              ) : availableRides.length === 0 ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <Card className="border-0 shadow-sm">
                    <CardContent className="py-16 flex flex-col items-center justify-center text-center gap-4">
                      <div className="w-16 h-16 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                        <Navigation className="w-8 h-8 text-emerald-600 dark:text-emerald-400 animate-pulse" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold">
                          Recherche de courses...
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          Vous recevrez les demandes à proximité
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ) : (
                <motion.div
                  key="rides"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-semibold text-muted-foreground">
                      {availableRides.length} course{availableRides.length > 1 ? 's' : ''} disponible{availableRides.length > 1 ? 's' : ''}
                    </h3>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        ridesGenerated.current = false
                        setAvailableRides(generateDemoRides())
                      }}
                      className="text-xs text-emerald-600 hover:text-emerald-700 dark:text-emerald-400"
                    >
                      Actualiser
                    </Button>
                  </div>

                  <ScrollArea className="h-[calc(100vh-220px)] mova-scrollbar">
                    <div className="space-y-3 pr-3">
                      {availableRides.map((ride, index) => {
                        const isNotified = notificationRides.includes(ride.id)
                        const elapsed =
                          rideTimers[ride.id] ??
                          Math.floor(
                            (Date.now() - new Date(ride.createdAt).getTime()) /
                              1000
                          )

                        return (
                          <motion.div
                            key={ride.id}
                            initial={
                              isNotified
                                ? { x: 300, opacity: 0 }
                                : { opacity: 0, y: 15 }
                            }
                            animate={{ x: 0, opacity: 1, y: 0 }}
                            exit={{ x: -300, opacity: 0 }}
                            transition={{
                              type: 'spring',
                              stiffness: 300,
                              damping: 30,
                              delay: isNotified ? 0 : index * 0.08,
                            }}
                          >
                            <Card
                              className={`mova-card-hover border-0 shadow-sm overflow-hidden ${
                                isNotified
                                  ? 'ring-2 ring-emerald-500 ring-offset-2'
                                  : ''
                              }`}
                            >
                              <CardContent className="p-4">
                                {/* Timer bar */}
                                <div className="flex items-center justify-between mb-3">
                                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                    <Timer className="w-3.5 h-3.5" />
                                    {formatCountdown(elapsed)}
                                  </div>
                                  <Badge
                                    variant="secondary"
                                    className="text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
                                  >
                                    <Navigation className="w-3 h-3 mr-1" />
                                    Nouvelle
                                  </Badge>
                                </div>

                                {/* Pickup */}
                                <div className="flex items-start gap-2.5 mb-2">
                                  <div className="mt-0.5 flex flex-col items-center">
                                    <div className="w-3 h-3 rounded-full bg-emerald-500 border-2 border-emerald-200 dark:border-emerald-800" />
                                    <div className="w-0.5 h-8 bg-muted-foreground/20 my-0.5" />
                                    <div className="w-3 h-3 rounded-full bg-red-500 border-2 border-red-200 dark:border-red-800" />
                                  </div>
                                  <div className="flex-1 space-y-2.5">
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                        <span className="text-sm font-medium">
                                          {ride.pickupAddress}
                                        </span>
                                      </div>
                                      <Badge
                                        variant="outline"
                                        className="ml-5 mt-0.5 text-[10px] text-muted-foreground"
                                      >
                                        {ride.pickupZone}
                                      </Badge>
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                                        <span className="text-sm font-medium">
                                          {ride.dropoffAddress}
                                        </span>
                                      </div>
                                      <Badge
                                        variant="outline"
                                        className="ml-5 mt-0.5 text-[10px] text-muted-foreground"
                                      >
                                        {ride.dropoffZone}
                                      </Badge>
                                    </div>
                                  </div>
                                </div>

                                {/* Meta info */}
                                <div className="flex items-center gap-4 mb-4 text-xs text-muted-foreground">
                                  <div className="flex items-center gap-1">
                                    <Route className="w-3.5 h-3.5" />
                                    {ride.distance} km
                                  </div>
                                  <div className="flex items-center gap-1">
                                    <Clock className="w-3.5 h-3.5" />
                                    {ride.duration} min
                                  </div>
                                </div>

                                {/* Fare + Accept */}
                                <div className="flex items-center justify-between">
                                  <div>
                                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium">
                                      Tarif estimé
                                    </p>
                                    <p className="text-xl font-bold text-emerald-700 dark:text-emerald-400">
                                      {formatGNF(ride.estimatedFare)}
                                    </p>
                                  </div>
                                  <Button
                                    onClick={() => handleAcceptRide(ride)}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 gap-2 shadow-md shadow-emerald-600/20"
                                  >
                                    Accepter
                                    <ChevronRight className="w-4 h-4" />
                                  </Button>
                                </div>
                              </CardContent>
                            </Card>
                          </motion.div>
                        )
                      })}
                    </div>
                  </ScrollArea>
                </motion.div>
              )}
            </AnimatePresence>
          </TabsContent>

          {/* ═══ TAB 3: Earnings ══════════════════════════════ */}
          <TabsContent value="earnings" className="space-y-5 mt-0">
            {/* Period Selector */}
            <div className="flex gap-2 bg-muted/60 rounded-xl p-1">
              {[
                { key: 'today', label: "Aujourd'hui" },
                { key: 'week', label: 'Cette semaine' },
                { key: 'month', label: 'Ce mois' },
              ].map((p) => (
                <button
                  key={p.key}
                  onClick={() => setEarningsPeriod(p.key)}
                  className={`flex-1 py-2 px-3 text-sm font-medium rounded-lg transition-all ${
                    earningsPeriod === p.key
                      ? 'bg-emerald-600 text-white shadow-md'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Total Earnings Card */}
            <motion.div
              key={earningsPeriod}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="border-0 shadow-md overflow-hidden">
                <div className="mova-gradient p-6 text-white">
                  <p className="text-sm text-white/70 font-medium">
                    Revenus {earningsPeriod === 'today' ? "d'aujourd'hui" : earningsPeriod === 'week' ? 'de cette semaine' : 'de ce mois'}
                  </p>
                  <p className="text-4xl font-bold mt-1 tracking-tight">
                    {formatGNF(currentEarnings.total)}
                  </p>
                  <div className="flex items-center gap-1.5 mt-2">
                    {currentEarnings.change >= 0 ? (
                      <TrendingUp className="w-4 h-4 text-emerald-200" />
                    ) : (
                      <TrendingDown className="w-4 h-4 text-red-200" />
                    )}
                    <span
                      className={`text-sm font-semibold ${
                        currentEarnings.change >= 0
                          ? 'text-emerald-200'
                          : 'text-red-200'
                      }`}
                    >
                      {currentEarnings.change >= 0 ? '+' : ''}
                      {currentEarnings.change}% vs période précédente
                    </span>
                  </div>
                </div>
              </Card>
            </motion.div>

            {/* Breakdown */}
            <div className="grid grid-cols-2 gap-3">
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Wallet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-xs text-muted-foreground">
                      Courses totales
                    </span>
                  </div>
                  <p className="text-xl font-bold">{currentEarnings.rides}</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Banknote className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span className="text-xs text-muted-foreground">
                      Tarif moyen
                    </span>
                  </div>
                  <p className="text-xl font-bold">
                    {formatGNF(currentEarnings.avgFare)}
                  </p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Route className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-xs text-muted-foreground">
                      Distance totale
                    </span>
                  </div>
                  <p className="text-xl font-bold">{currentEarnings.distance} km</p>
                </CardContent>
              </Card>
              <Card className="border-0 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 mb-1">
                    <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span className="text-xs text-muted-foreground">
                      Temps de conduite
                    </span>
                  </div>
                  <p className="text-xl font-bold">{currentEarnings.driveTime}h</p>
                </CardContent>
              </Card>
            </div>

            {/* Earnings Chart */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2 px-5 pt-5">
                <CardTitle className="text-sm font-semibold text-muted-foreground">
                  Revenus des 7 derniers jours
                </CardTitle>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                <div className="flex items-end justify-between gap-2 h-36">
                  {weeklyEarnings.map((d, i) => (
                    <div
                      key={i}
                      className="flex flex-col items-center gap-1.5 flex-1"
                    >
                      <span className="text-[9px] font-medium text-muted-foreground whitespace-nowrap">
                        {d.amount >= 1000000
                          ? `${(d.amount / 1000000).toFixed(1)}M`
                          : d.amount >= 1000
                          ? `${Math.round(d.amount / 1000)}K`
                          : d.amount}
                      </span>
                      <div
                        className="w-full rounded-t-md bg-gradient-to-t from-emerald-700 to-amber-400 transition-all duration-700 ease-out"
                        style={{
                          height: `${(d.amount / maxWeeklyEarnings) * 100}%`,
                          minHeight: '8px',
                          opacity: 0.6 + (d.amount / maxWeeklyEarnings) * 0.4,
                        }}
                      />
                      <span className="text-[10px] text-muted-foreground font-medium">
                        {d.day}
                      </span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Transactions */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="px-5 pt-5 pb-3">
                <CardTitle className="text-sm font-semibold">
                  Transactions récentes
                </CardTitle>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                <div className="space-y-3 mova-scrollbar max-h-80 overflow-y-auto pr-1">
                  {recentTransactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="flex items-center gap-3 py-2 border-b border-border/50 last:border-0"
                    >
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                          tx.status === 'completed'
                            ? 'bg-emerald-100 dark:bg-emerald-900/30'
                            : 'bg-red-100 dark:bg-red-900/30'
                        }`}
                      >
                        {tx.status === 'completed' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <XCircle className="w-4 h-4 text-red-500 dark:text-red-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-medium truncate">
                            {tx.from}
                          </span>
                          <ChevronRight className="w-3 h-3 text-muted-foreground shrink-0" />
                          <span className="text-sm font-medium truncate">
                            {tx.to}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {tx.date}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className={`text-sm font-bold ${
                            tx.status === 'completed'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-red-500 dark:text-red-400'
                          }`}
                        >
                          {tx.status === 'completed' ? '+' : '-'}
                          {formatGNF(tx.amount)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">
                          {tx.status === 'completed'
                            ? 'Terminée'
                            : 'Annulée'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ═══ TAB 4: Profile ═══════════════════════════════ */}
          <TabsContent value="profile" className="space-y-5 mt-0">
            {/* Driver Info Card */}
            <Card className="border-0 shadow-md overflow-hidden">
              <div className="mova-gradient p-6 text-white text-center">
                <Avatar className="w-20 h-20 mx-auto border-4 border-white/30 mb-3">
                  <AvatarFallback className="bg-white/20 text-white text-2xl font-bold">
                    {driverInitials}
                  </AvatarFallback>
                </Avatar>
                <h2 className="text-xl font-bold">
                  {user?.name ?? 'Mamadou Diallo'}
                </h2>
                <div className="flex items-center justify-center gap-3 mt-2 text-sm text-white/80">
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5" />
                    {user?.phone ?? '+224 621 00 00 00'}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-white/40" />
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {user?.zone ?? 'Kaloum'}
                  </span>
                </div>
                <div className="flex items-center justify-center gap-1.5 mt-3">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= 4
                          ? 'text-amber-300 fill-amber-300'
                          : star === 5
                          ? 'text-amber-300 fill-amber-300/50'
                          : 'text-white/20'
                      }`}
                    />
                  ))}
                  <span className="text-sm font-semibold ml-1">
                    {user?.rating ?? '4.8'}
                  </span>
                </div>
              </div>
            </Card>

            {/* Vehicle Section */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="px-5 pt-5 pb-3">
                <div className="flex items-center gap-2">
                  <Car className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                  <CardTitle className="text-sm font-semibold">
                    Véhicule
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Marque', value: 'Toyota' },
                    { label: 'Modèle', value: 'Corolla' },
                    { label: 'Immatriculation', value: 'CG-123-AB' },
                    { label: 'Couleur', value: 'Noir' },
                    { label: 'Type', value: 'Standard' },
                    { label: 'Année', value: '2021' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="bg-muted/40 rounded-lg p-3"
                    >
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wide font-medium">
                        {item.label}
                      </p>
                      <p className="text-sm font-semibold mt-0.5">
                        {item.value}
                      </p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Stats Section */}
            <Card className="border-0 shadow-sm">
              <CardHeader className="px-5 pt-5 pb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                  <CardTitle className="text-sm font-semibold">
                    Statistiques
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center bg-muted/40 rounded-lg p-3">
                    <Wallet className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mx-auto mb-1" />
                    <p className="text-lg font-bold">
                      {user?.totalRides ?? 50}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      Courses totales
                    </p>
                  </div>
                  <div className="text-center bg-muted/40 rounded-lg p-3">
                    <Star className="w-5 h-5 text-amber-500 mx-auto mb-1" />
                    <p className="text-lg font-bold">
                      {user?.rating ?? '4.8'}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      Note moyenne
                    </p>
                  </div>
                  <div className="text-center bg-muted/40 rounded-lg p-3">
                    <User className="w-5 h-5 text-emerald-600 dark:text-emerald-400 mx-auto mb-1" />
                    <p className="text-lg font-bold">2023</p>
                    <p className="text-[10px] text-muted-foreground">
                      Membre depuis
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Logout */}
            <Button
              variant="outline"
              onClick={handleLogout}
              className="w-full border-red-200 dark:border-red-900 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 hover:text-red-700 gap-2 py-6"
            >
              <LogOut className="w-4 h-4" />
              Se déconnecter
            </Button>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
