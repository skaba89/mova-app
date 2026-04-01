'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAppStore } from '@/lib/mova/store'
import { formatGNF } from '@/lib/mova/api'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ArrowLeft, Bike, MapPin, Navigation, Clock, Shield,
  Zap, ChevronRight, Star, Check, X, Loader2,
  Route, Timer, TrendingDown, Users, Phone, CircleDot,
  MoveRight, CheckCircle2, AlertCircle
} from 'lucide-react'

// ─── Conakry Locations ──────────────────────────────────────────────────

interface Location {
  name: string
  zone: string
  lat: number
  lng: number
}

const locations: Location[] = [
  { name: "Aéroport Gbessia", zone: "Matoto", lat: 9.5808, lng: -13.6105 },
  { name: "Marché Madina", zone: "Matam", lat: 9.5560, lng: -13.6700 },
  { name: "Hôtel Riviera", zone: "Kaloum", lat: 9.5045, lng: -13.7220 },
  { name: "Palais du Peuple", zone: "Dixinn", lat: 9.5380, lng: -13.6950 },
  { name: "Centre-ville Kaloum", zone: "Kaloum", lat: 9.5090, lng: -13.7120 },
  { name: "Kipé", zone: "Ratoma", lat: 9.5700, lng: -13.6200 },
  { name: "Cosa", zone: "Matoto", lat: 9.5920, lng: -13.5700 },
  { name: "Belle Vue", zone: "Matam", lat: 9.5500, lng: -13.6500 },
  { name: "Corniche Nord", zone: "Dixinn", lat: 9.5450, lng: -13.7050 },
  { name: "Université Gammal", zone: "Ratoma", lat: 9.5600, lng: -13.5900 },
]

// ─── Moto Pricing (client-side estimate for instant feedback) ───────────

const MOTO_BASE = 1500
const MOTO_PER_KM = 500

const ZONE_DISTANCES: Record<string, Record<string, number>> = {
  Kaloum: { Kaloum: 3, Dixinn: 5, Matam: 7, Ratoma: 10, Matoto: 18 },
  Dixinn: { Kaloum: 5, Dixinn: 3, Matam: 5, Ratoma: 8, Matoto: 15 },
  Matam: { Kaloum: 7, Dixinn: 5, Matam: 3, Ratoma: 6, Matoto: 12 },
  Ratoma: { Kaloum: 10, Dixinn: 8, Matam: 6, Ratoma: 4, Matoto: 9 },
  Matoto: { Kaloum: 18, Dixinn: 15, Matam: 12, Ratoma: 9, Matoto: 3 },
}

function estimateLocalFare(pickupZone: string, dropoffZone: string) {
  const dist = ZONE_DISTANCES[pickupZone]?.[dropoffZone] ?? 8
  const avgSpeed = 25 // moto faster in traffic
  const duration = Math.round((dist / avgSpeed) * 60)
  const fare = MOTO_BASE + dist * MOTO_PER_KM
  return { fare: Math.round(fare), distance: dist, duration }
}

// ─── Zone Badge ─────────────────────────────────────────────────────────

function ZoneBadge({ zone }: { zone: string }) {
  const colors: Record<string, string> = {
    Kaloum: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    Dixinn: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    Matam: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300',
    Ratoma: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300',
    Matoto: 'bg-lime-100 text-lime-700 dark:bg-lime-900/40 dark:text-lime-300',
  }
  return (
    <Badge className={`text-[10px] font-semibold px-1.5 py-0 border-0 ${colors[zone] || 'bg-muted text-muted-foreground'}`}>
      {zone}
    </Badge>
  )
}

// ─── Status Badge ───────────────────────────────────────────────────────

function MotoStatusBadge({ status }: { status: string }) {
  const config: Record<string, { label: string; className: string }> = {
    pending: { label: 'En attente', className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300' },
    accepted: { label: 'Acceptée', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
    in_progress: { label: 'En course', className: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300' },
    completed: { label: 'Terminée', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300' },
    cancelled: { label: 'Annulée', className: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300' },
  }
  const { label, className } = config[status] || { label: status, className: 'bg-muted text-muted-foreground' }
  return <Badge className={`text-[10px] font-semibold px-2 py-0 border-0 ${className}`}>{label}</Badge>
}

// ─── Vehicle Info Card ──────────────────────────────────────────────────

function VehicleInfoCard() {
  const benefits = [
    { icon: <Zap className="h-5 w-5" />, title: 'Plus rapide', desc: 'Évite les embouteillages grâce aux motos' },
    { icon: <TrendingDown className="h-5 w-5" />, title: 'Moins cher', desc: 'Environ 60% moins cher qu\'une voiture' },
    { icon: <Shield className="h-5 w-5" />, title: 'Casque fourni', desc: 'Casque homologué pour votre sécurité' },
    { icon: <Timer className="h-5 w-5" />, title: 'Temps réel', desc: 'Suivez votre course en direct' },
  ]

  return (
    <Card className="overflow-hidden border-0 shadow-lg mova-card-hover">
      <CardContent className="p-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/25">
            <Bike className="h-6 w-6 text-white" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Mova Moto</h3>
            <p className="text-xs text-muted-foreground">Le plus rapide à Conakry</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {benefits.map((b, i) => (
            <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-muted/50">
              <div className="text-amber-600 dark:text-amber-400 mt-0.5">{b.icon}</div>
              <div>
                <p className="text-xs font-semibold text-foreground">{b.title}</p>
                <p className="text-[11px] text-muted-foreground leading-tight">{b.desc}</p>
              </div>
            </div>
          ))}
        </div>
        {/* Pricing info */}
        <div className="mt-3 p-3 rounded-xl bg-gradient-to-r from-amber-50 to-emerald-50 dark:from-amber-900/20 dark:to-emerald-900/20 border border-amber-200/50 dark:border-amber-800/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-amber-700 dark:text-amber-300">Tarif moto</span>
            <span className="text-xs text-muted-foreground">Base + Distance</span>
          </div>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-lg font-bold text-amber-700 dark:text-amber-300">{formatGNF(MOTO_BASE)}</span>
            <span className="text-xs text-muted-foreground">+ {formatGNF(MOTO_PER_KM)}/km</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Active Ride Tracker ────────────────────────────────────────────────

function ActiveRideSection({ ride, onCancel }: {
  ride: {
    id: string
    status: string
    pickupAddress: string
    dropoffAddress: string
    pickupZone: string
    dropoffZone: string
    estimatedFare: number
    driver?: { name: string; phone: string; rating: number } | null
    distance?: number | null
    duration?: number | null
  }
  onCancel: (id: string) => void
}) {
  const [eta, setEta] = useState(ride.duration || 10)

  useEffect(() => {
    if (ride.status !== 'accepted' && ride.status !== 'in_progress') return
    const timer = setInterval(() => {
      setEta((prev) => Math.max(0, prev - 1))
    }, 3000)
    return () => clearInterval(timer)
  }, [ride.status])

  const statusSteps = [
    { key: 'pending', label: 'Demande envoyée' },
    { key: 'accepted', label: 'Chauffeur trouvé' },
    { key: 'in_progress', label: 'Course en cours' },
    { key: 'completed', label: 'Arrivé(e)' },
  ]
  const currentIdx = statusSteps.findIndex((s) => s.key === ride.status)

  return (
    <Card className="overflow-hidden border-2 border-emerald-300 dark:border-emerald-700 shadow-xl shadow-emerald-500/10">
      <CardContent className="p-4 space-y-4">
        {/* ETA banner */}
        {(ride.status === 'accepted' || ride.status === 'in_progress') && (
          <div className="flex items-center justify-between bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-xl px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <CircleDot className="h-4 w-4 animate-pulse" />
              <span className="text-sm font-medium">
                {ride.status === 'accepted' ? 'Arrivée dans' : 'Arrivée dans'}
              </span>
            </div>
            <span className="text-xl font-bold">~{eta} min</span>
          </div>
        )}

        {/* Status timeline */}
        <div className="flex items-center gap-1">
          {statusSteps.map((step, i) => (
            <div key={step.key} className="flex-1 flex flex-col items-center gap-1">
              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-colors duration-300 ${
                i <= currentIdx
                  ? 'bg-emerald-500 text-white'
                  : 'bg-muted text-muted-foreground'
              }`}>
                {i < currentIdx ? <Check className="h-3.5 w-3.5" /> : i + 1}
              </div>
              <span className={`text-[10px] font-medium ${
                i <= currentIdx ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'
              }`}>
                {step.label}
              </span>
            </div>
          ))}
        </div>

        {/* Route */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{ride.pickupAddress}</p>
              <ZoneBadge zone={ride.pickupZone} />
            </div>
          </div>
          <div className="ml-[5px] w-px h-4 bg-border" />
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{ride.dropoffAddress}</p>
              <ZoneBadge zone={ride.dropoffZone} />
            </div>
          </div>
        </div>

        {/* Driver info */}
        {ride.driver && (
          <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-xl">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center text-white font-bold text-sm">
              {ride.driver.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold">{ride.driver.name}</p>
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                <span>{ride.driver.rating}</span>
              </div>
            </div>
            <Button size="icon" variant="outline" className="h-9 w-9 rounded-full border-emerald-300">
              <Phone className="h-4 w-4 text-emerald-600" />
            </Button>
          </div>
        )}

        {/* Fare and distance */}
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center gap-4 text-muted-foreground">
            <span className="flex items-center gap-1"><Route className="h-3.5 w-3.5" />{ride.distance || '—'} km</span>
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{ride.duration || '—'} min</span>
          </div>
          <span className="font-bold text-emerald-600">{formatGNF(ride.estimatedFare)}</span>
        </div>

        {/* Cancel button */}
        {(ride.status === 'pending' || ride.status === 'accepted') && (
          <Button
            variant="outline"
            className="w-full text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 dark:border-red-800 dark:hover:bg-red-900/20"
            onClick={() => onCancel(ride.id)}
          >
            <X className="h-4 w-4 mr-2" />
            Annuler la course
          </Button>
        )}

        {ride.status === 'completed' && (
          <div className="flex items-center gap-2 p-3 bg-emerald-50 dark:bg-emerald-900/20 rounded-xl">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span className="text-sm font-medium text-emerald-700 dark:text-emerald-300">Course terminée avec succès</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

// ─── Main Moto View ─────────────────────────────────────────────────────

export default function MotoView() {
  const { user, goBack, setView } = useAppStore()
  const [mounted, setMounted] = useState(false)

  // Booking state
  const [pickupAddress, setPickupAddress] = useState('')
  const [dropoffAddress, setDropoffAddress] = useState('')
  const [fareResult, setFareResult] = useState<{ fare: number; distance: number; duration: number } | null>(null)
  const [isBooking, setIsBooking] = useState(false)

  // Rides state
  const [activeRide, setActiveRide] = useState<Record<string, unknown> | null>(null)
  const [recentRides, setRecentRides] = useState<Array<Record<string, unknown>>>([])
  const [isLoadingRides, setIsLoadingRides] = useState(true)

  // Tab state
  const [activeTab, setActiveTab] = useState<'booking' | 'rides'>('booking')

  useEffect(() => { queueMicrotask(() => setMounted(true)) }, [])

  const pickupLoc = locations.find((l) => l.name === pickupAddress)
  const dropoffLoc = locations.find((l) => l.name === dropoffAddress)

  // Load moto rides
  const loadRides = useCallback(async () => {
    setIsLoadingRides(true)
    try {
      const params = new URLSearchParams()
      params.set('passengerId', user?.id || 'demo')
      params.set('limit', '20')
      const res = await fetch(`/api/mova/moto?${params.toString()}`)
      const data = await res.json()

      if (res.ok && data.rides) {
        const active = data.rides.find(
          (r: Record<string, unknown>) => ['pending', 'accepted', 'in_progress'].includes(r.status as string)
        )
        const completed = data.rides.filter(
          (r: Record<string, unknown>) => ['completed', 'cancelled'].includes(r.status as string)
        )

        setActiveRide(active || null)
        setRecentRides(completed)
      }
    } catch {
      // Fallback: use demo rides
      setRecentRides([
        {
          id: 'demo-1',
          status: 'completed',
          pickupAddress: 'Kipé',
          dropoffAddress: 'Marché Madina',
          pickupZone: 'Ratoma',
          dropoffZone: 'Matam',
          estimatedFare: 5500,
          distance: 6,
          duration: 15,
          createdAt: new Date(Date.now() - 3600000 * 2).toISOString(),
          actualFare: 5500,
        },
        {
          id: 'demo-2',
          status: 'completed',
          pickupAddress: 'Aéroport Gbessia',
          dropoffAddress: 'Centre-ville Kaloum',
          pickupZone: 'Matoto',
          dropoffZone: 'Kaloum',
          estimatedFare: 10500,
          distance: 18,
          duration: 43,
          createdAt: new Date(Date.now() - 3600000 * 24).toISOString(),
          actualFare: 10500,
        },
        {
          id: 'demo-3',
          status: 'cancelled',
          pickupAddress: 'Cosa',
          dropoffAddress: 'Hôtel Riviera',
          pickupZone: 'Matoto',
          dropoffZone: 'Kaloum',
          estimatedFare: 9500,
          distance: 16,
          duration: 38,
          createdAt: new Date(Date.now() - 3600000 * 48).toISOString(),
        },
      ])
    } finally {
      setIsLoadingRides(false)
    }
  }, [user?.id])

  useEffect(() => {
    if (mounted) loadRides()
  }, [mounted, loadRides])

  // Handle fare estimation
  const handleEstimate = useCallback(() => {
    if (!pickupLoc || !dropoffLoc || pickupAddress === dropoffAddress) {
      toast.error('Veuillez sélectionner des adresses différentes.')
      return
    }
    const result = estimateLocalFare(pickupLoc.zone, dropoffLoc.zone)
    setFareResult(result)
  }, [pickupLoc, dropoffLoc, pickupAddress, dropoffAddress])

  // Handle booking
  const handleBook = useCallback(async () => {
    if (!fareResult || !pickupLoc || !dropoffLoc) return

    setIsBooking(true)
    try {
      const res = await fetch('/api/mova/moto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passengerId: user?.id || 'demo',
          pickupAddress,
          pickupLat: pickupLoc.lat,
          pickupLng: pickupLoc.lng,
          pickupZone: pickupLoc.zone,
          dropoffAddress,
          dropoffLat: dropoffLoc.lat,
          dropoffLng: dropoffLoc.lng,
          dropoffZone: dropoffLoc.zone,
          estimatedFare: fareResult.fare,
          distance: fareResult.distance,
          duration: fareResult.duration,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error('Erreur : ' + (data.error || 'Impossible de réserver'))
        return
      }

      toast.success('🏍️ Moto-Taxi réservé !', {
        description: `${pickupAddress} → ${dropoffAddress} — ${formatGNF(fareResult.fare)}`,
        duration: 5000,
      })

      // Reset form and show active ride
      setPickupAddress('')
      setDropoffAddress('')
      setFareResult(null)
      setActiveTab('rides')
      loadRides()
    } catch {
      toast.error('Erreur de connexion. Veuillez réessayer.')
    } finally {
      setIsBooking(false)
    }
  }, [fareResult, pickupLoc, dropoffLoc, user, pickupAddress, dropoffAddress, loadRides])

  // Handle cancel ride
  const handleCancelRide = useCallback(async (rideId: string) => {
    try {
      const res = await fetch(`/api/mova/rides/${rideId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' }),
      })

      if (res.ok) {
        toast.success('Course moto annulée.')
        setActiveRide(null)
        loadRides()
      } else {
        toast.error('Impossible d\'annuler la course.')
      }
    } catch {
      toast.error('Erreur de connexion.')
    }
  }, [loadRides])

  // Handle form reset
  const handleReset = () => {
    setPickupAddress('')
    setDropoffAddress('')
    setFareResult(null)
  }

  // If there's an active ride, auto-switch to rides tab
  useEffect(() => {
    if (activeRide && activeTab === 'booking') {
      setActiveTab('rides')
    }
  }, [activeRide, activeTab])

  if (!mounted) return null

  const canEstimate = pickupAddress && dropoffAddress && pickupAddress !== dropoffAddress

  return (
    <div className="min-h-screen pb-20 sm:pb-8">
      {/* ─── HEADER ─────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 mova-glass border-b border-border/50">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full h-9 w-9"
            onClick={goBack}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
            <Bike className="h-5 w-5 text-white" />
          </div>
          <div className="flex-1">
            <h1 className="text-lg font-bold text-foreground">Mova Moto</h1>
            <p className="text-xs text-muted-foreground">Moto-Taxi à Conakry</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-900/30 dark:text-amber-400 h-9 w-9"
            onClick={() => setView('wallet')}
          >
            <span className="text-xs font-bold">{user?.name?.[0] || 'U'}</span>
          </Button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-4 space-y-5">

        {/* ─── VEHICLE INFO CARD ──────────────────────────────────────── */}
        <VehicleInfoCard />

        {/* ─── QUICK BOOKING FORM ────────────────────────────────────── */}
        <Card className="overflow-hidden border-0 shadow-lg">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <Navigation className="h-4 w-4 text-emerald-500" />
              <h2 className="text-sm font-bold">Réserver une course</h2>
            </div>

            {/* Pickup & Dropoff */}
            <div className="space-y-2">
              <div>
                <Label className="mb-1 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Point de départ</Label>
                <div className="relative">
                  <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-emerald-500" />
                  <select
                    value={pickupAddress}
                    onChange={(e) => { setPickupAddress(e.target.value); setFareResult(null) }}
                    className="w-full h-10 pl-8 pr-3 text-sm bg-muted/50 border border-border rounded-lg appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500/40 transition-shadow"
                  >
                    <option value="">Choisir un point de départ</option>
                    {locations.map((loc) => (
                      <option key={loc.name} value={loc.name}>{loc.name} — {loc.zone}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <Label className="mb-1 text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Destination</Label>
                <div className="relative">
                  <Navigation className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-amber-500" />
                  <select
                    value={dropoffAddress}
                    onChange={(e) => { setDropoffAddress(e.target.value); setFareResult(null) }}
                    className="w-full h-10 pl-8 pr-3 text-sm bg-muted/50 border border-border rounded-lg appearance-none focus:outline-none focus:ring-2 focus:ring-amber-500/40 transition-shadow"
                  >
                    <option value="">Choisir une destination</option>
                    {locations.map((loc) => (
                      <option key={loc.name} value={loc.name}>{loc.name} — {loc.zone}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Route indicator */}
            {pickupAddress && dropoffAddress && pickupAddress !== dropoffAddress && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/30 rounded-lg px-3 py-2 transition-all duration-200">
                <Route className="size-3 text-emerald-500" />
                <span className="truncate">{pickupAddress}</span>
                <MoveRight className="size-3 shrink-0" />
                <span className="truncate">{dropoffAddress}</span>
              </div>
            )}

            {/* Same address warning */}
            {pickupAddress && dropoffAddress && pickupAddress === dropoffAddress && (
              <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 dark:bg-amber-900/20 rounded-lg px-3 py-2">
                <AlertCircle className="size-3.5" />
                <span>Veuillez sélectionner des adresses différentes.</span>
              </div>
            )}

            {/* Fare Result */}
            {fareResult && (
              <div className="space-y-3 transition-all duration-300">
                <div className="bg-gradient-to-r from-amber-500 to-emerald-500 rounded-xl px-4 py-4 text-center shadow-lg shadow-amber-500/20">
                  <p className="text-xs text-white/70 font-medium">Tarif estimé</p>
                  <p className="text-3xl font-black text-white mt-1">{formatGNF(fareResult.fare)}</p>
                  <div className="flex items-center justify-center gap-3 mt-2">
                    <span className="text-xs text-white/80 flex items-center gap-1">
                      <Route className="size-3" />{fareResult.distance} km
                    </span>
                    <span className="text-white/40">|</span>
                    <span className="text-xs text-white/80 flex items-center gap-1">
                      <Clock className="size-3" />~{fareResult.duration} min
                    </span>
                  </div>
                </div>

                {/* Price breakdown */}
                <div className="bg-muted/50 rounded-lg p-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Tarif de base</span>
                    <span>{formatGNF(MOTO_BASE)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>{fareResult.distance} km × {formatGNF(MOTO_PER_KM)}/km</span>
                    <span>{formatGNF(fareResult.distance * MOTO_PER_KM)}</span>
                  </div>
                  <div className="border-t border-border pt-1.5 flex justify-between font-semibold text-foreground">
                    <span>Total estimé</span>
                    <span className="text-emerald-600">{formatGNF(fareResult.fare)}</span>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1 h-10" onClick={handleReset}>
                    <X className="size-4 mr-1.5" /> Modifier
                  </Button>
                  <Button
                    className="flex-[2] mova-gradient text-white font-bold h-10 shadow-lg shadow-emerald-500/20"
                    onClick={handleBook}
                    disabled={isBooking}
                  >
                    {isBooking ? (
                      <Loader2 className="size-4 animate-spin mr-1.5" />
                    ) : (
                      <Check className="size-4 mr-1.5" />
                    )}
                    {isBooking ? 'Réservation...' : 'Confirmer la moto'}
                  </Button>
                </div>
              </div>
            )}

            {/* Estimate button */}
            {!fareResult && canEstimate && (
              <Button
                className="w-full mova-gradient text-white font-semibold h-10 shadow-lg shadow-emerald-500/20"
                onClick={handleEstimate}
              >
                <Route className="size-4 mr-2" />
                Estimer le tarif
              </Button>
            )}
          </CardContent>
        </Card>

        {/* ─── TAB SWITCHER ───────────────────────────────────────────── */}
        <div className="flex bg-muted/50 rounded-xl p-1 gap-1">
          {(['booking', 'rides'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                activeTab === tab
                  ? 'bg-white dark:bg-card shadow-sm text-emerald-700 dark:text-emerald-300'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab === 'booking' ? 'Réserver' : `Mes courses${activeRide ? ' (1)' : ''}`}
            </button>
          ))}
        </div>

        {/* ─── RIDES TAB ──────────────────────────────────────────────── */}
        {activeTab === 'rides' && (
          <div className="space-y-4">
            {/* Active ride */}
            {activeRide && (
              <section className="space-y-2">
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <CircleDot className="h-4 w-4 text-emerald-500 animate-pulse" />
                  Course en cours
                </h3>
                <ActiveRideSection
                  ride={{
                    id: activeRide.id as string,
                    status: activeRide.status as string,
                    pickupAddress: activeRide.pickupAddress as string,
                    dropoffAddress: activeRide.dropoffAddress as string,
                    pickupZone: activeRide.pickupZone as string,
                    dropoffZone: activeRide.dropoffZone as string,
                    estimatedFare: activeRide.estimatedFare as number,
                    driver: activeRide.driver as { name: string; phone: string; rating: number } | null,
                    distance: activeRide.distance as number | null,
                    duration: activeRide.duration as number | null,
                  }}
                  onCancel={handleCancelRide}
                />
              </section>
            )}

            {/* Recent rides */}
            <section>
              <h3 className="text-sm font-bold flex items-center gap-2 mb-3">
                <Clock className="h-4 w-4 text-muted-foreground" />
                Courses récentes
              </h3>
              {isLoadingRides ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <Card key={i} className="overflow-hidden">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <Skeleton className="h-10 w-10 rounded-xl" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-4 w-3/4 rounded" />
                            <Skeleton className="h-3 w-1/2 rounded" />
                          </div>
                          <Skeleton className="h-5 w-20 rounded" />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : recentRides.length === 0 ? (
                <Card className="bg-muted/30 border-dashed">
                  <CardContent className="p-6 text-center">
                    <Bike className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
                    <p className="text-sm font-medium text-muted-foreground">Aucune course moto</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Réservez votre première course moto-taxi !
                    </p>
                    <Button
                      variant="outline"
                      className="mt-3 text-emerald-600 border-emerald-300"
                      onClick={() => setActiveTab('booking')}
                    >
                      Réserver maintenant
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-2">
                  {recentRides.map((ride, i) => {
                    const rStatus = ride.status as string
                    const rPickup = ride.pickupAddress as string
                    const rDropoff = ride.dropoffAddress as string
                    const rFare = (rStatus === 'completed'
                      ? ((ride.actualFare ?? ride.estimatedFare) as number)
                      : (ride.estimatedFare as number))
                    const rDate = new Date(ride.createdAt as string)
                    const hours = Math.floor((Date.now() - rDate.getTime()) / 3600000)
                    const timeStr = hours < 1
                      ? "À l'instant"
                      : hours < 24
                        ? `Il y a ${hours}h`
                        : `Il y a ${Math.floor(hours / 24)}j`

                    return (
                      <Card key={(ride.id as string) || i} className="overflow-hidden mova-card-hover">
                        <CardContent className="p-3">
                          <div className="flex items-center gap-3">
                            {/* Status icon */}
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                              rStatus === 'completed'
                                ? 'bg-emerald-100 dark:bg-emerald-900/30'
                                : rStatus === 'cancelled'
                                  ? 'bg-red-100 dark:bg-red-900/30'
                                  : 'bg-amber-100 dark:bg-amber-900/30'
                            }`}>
                              {rStatus === 'completed'
                                ? <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                : rStatus === 'cancelled'
                                  ? <X className="h-5 w-5 text-red-500" />
                                  : <Clock className="h-5 w-5 text-amber-500" />
                              }
                            </div>

                            {/* Route info */}
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">
                                {rPickup.split(' ').slice(0, 2).join(' ')} → {rDropoff.split(' ').slice(0, 2).join(' ')}
                              </p>
                              <div className="flex items-center gap-2 mt-0.5">
                                <ZoneBadge zone={ride.pickupZone as string} />
                                <MoveRight className="size-2.5 text-muted-foreground" />
                                <ZoneBadge zone={ride.dropoffZone as string} />
                                <span className="text-[10px] text-muted-foreground">• {timeStr}</span>
                              </div>
                            </div>

                            {/* Fare */}
                            <div className="text-right flex-shrink-0">
                              <p className={`text-sm font-bold ${
                                rStatus === 'cancelled' ? 'text-muted-foreground line-through' : 'text-emerald-600'
                              }`}>
                                {formatGNF(rFare)}
                              </p>
                              <MotoStatusBadge status={rStatus} />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              )}
            </section>
          </div>
        )}

        {/* ─── SAFETY INFO ────────────────────────────────────────────── */}
        <Card className="bg-emerald-50 border-emerald-200 dark:bg-emerald-900/20 dark:border-emerald-800">
          <CardContent className="p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center flex-shrink-0">
              <Shield className="h-5 w-5 text-emerald-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                Votre sécurité d&apos;abord
              </p>
              <p className="text-xs text-emerald-600 dark:text-emerald-400">
                Tous nos chauffeurs sont vérifiés. Casque fourni gratuitement.
              </p>
            </div>
            <ChevronRight className="h-4 w-4 text-emerald-400" />
          </CardContent>
        </Card>

        {/* ─── POPULAR ROUTES ─────────────────────────────────────────── */}
        <section>
          <h3 className="text-sm font-bold flex items-center gap-2 mb-3">
            <TrendingDown className="h-4 w-4 text-amber-500" />
            Trajets populaires
          </h3>
          <div className="grid grid-cols-1 gap-2">
            {[
              { from: 'Kipé', to: 'Centre-ville Kaloum', fromZone: 'Ratoma', toZone: 'Kaloum', price: 6500 },
              { from: 'Aéroport Gbessia', to: 'Marché Madina', fromZone: 'Matoto', toZone: 'Matam', price: 7500 },
              { from: 'Université Gammal', to: 'Palais du Peuple', fromZone: 'Ratoma', toZone: 'Dixinn', price: 5500 },
            ].map((route, i) => (
              <button
                key={i}
                onClick={() => {
                  setPickupAddress(route.from)
                  setDropoffAddress(route.to)
                  setFareResult(null)
                  setActiveTab('booking')
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className="flex items-center gap-3 p-3 bg-card border border-border rounded-xl hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors group"
              >
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-amber-100 to-emerald-100 dark:from-amber-900/30 dark:to-emerald-900/30 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Route className="h-4 w-4 text-emerald-600" />
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <p className="text-sm font-medium truncate">{route.from} → {route.to}</p>
                  <p className="text-[10px] text-muted-foreground">
                    {route.fromZone} → {route.toZone}
                  </p>
                </div>
                <span className="text-sm font-bold text-emerald-600">{formatGNF(route.price)}</span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
            ))}
          </div>
        </section>
      </main>

      {/* ─── MOBILE BOTTOM NAV ────────────────────────────────────────── */}
      <nav className="fixed bottom-0 left-0 right-0 sm:hidden mova-glass border-t border-border/50 z-50">
        <div className="flex items-center justify-around py-2 px-4">
          {[
            { icon: <ArrowLeft className="h-5 w-5" />, label: 'Retour', action: goBack },
            { icon: <Bike className="h-5 w-5" />, label: 'Moto', active: true },
            { icon: <Phone className="h-5 w-5" />, label: 'Support', action: () => toast.info('Support 24/7') },
          ].map((tab, i) => (
            <button
              key={i}
              onClick={tab.action}
              className="flex flex-col items-center gap-1 px-3 py-1 relative"
            >
              <span className={tab.active ? 'text-amber-600' : 'text-muted-foreground'}>
                {tab.icon}
              </span>
              <span className={`text-[10px] font-medium ${tab.active ? 'text-amber-600' : 'text-muted-foreground'}`}>
                {tab.label}
              </span>
              {tab.active && (
                <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-amber-500" />
              )}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
