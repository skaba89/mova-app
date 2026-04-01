'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAppStore } from '@/lib/mova/store'
import { toast } from 'sonner'
import { AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useLoyalty } from '@/lib/mova/api-hooks'
import { fetchFare, createRide, createBooking, getRides, formatGNF } from '@/lib/mova/api'
import {
  Car, Bike, Package, Users, MapPinned, Calendar,
  Wallet, Gift, UserPlus, Building2, GraduationCap,
  Headphones, Home, Building, Bell, Shield, MapPin,
  ChevronRight, Clock, ArrowRight, Star, Zap,
  Truck, Plane, Phone, CreditCard, Flame,
  Loader2, Check, X, Route, Navigation, MoveRight
} from 'lucide-react'
import AssistantPanel from '@/components/mova/assistant-panel'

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

const vehicleOptions = [
  { type: "standard", name: "Standard", basePrice: 3000 },
  { type: "premium", name: "Premium", basePrice: 8000 },
  { type: "van", name: "Van", basePrice: 15000 },
] as const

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

// ─── Quick Booking Inline ──────────────────────────────────────────────

function QuickBookingSection() {
  const { user, setView } = useAppStore()
  const [pickupAddress, setPickupAddress] = useState('')
  const [dropoffAddress, setDropoffAddress] = useState('')
  const [selectedVehicle, setSelectedVehicle] = useState<'standard' | 'premium' | 'van'>('standard')
  const [isEstimating, setIsEstimating] = useState(false)
  const [fareResult, setFareResult] = useState<{ fare: number; distance: number; duration: number } | null>(  null)
  const [isBooking, setIsBooking] = useState(false)

  const pickupLoc = locations.find((l) => l.name === pickupAddress)
  const dropoffLoc = locations.find((l) => l.name === dropoffAddress)

  const handleEstimate = useCallback(async () => {
    if (!pickupAddress || !dropoffAddress || pickupAddress === dropoffAddress) {
      toast.error('Veuillez sélectionner des adresses différentes.')
      return
    }

    setIsEstimating(true)
    try {
      const { data, error } = await fetchFare(
        pickupLoc?.zone || '',
        dropoffLoc?.zone || '',
        selectedVehicle
      )
      if (error) {
        toast.error('Erreur de calcul du tarif.')
      }
      if (data) {
        setFareResult({ fare: data.fare, distance: data.distance, duration: data.duration })
      }
    } catch {
      toast.error('Erreur de connexion.')
    } finally {
      setIsEstimating(false)
    }
  }, [pickupAddress, dropoffAddress, pickupLoc, dropoffLoc, selectedVehicle])

  const handleBookNow = useCallback(async () => {
    if (!fareResult || !pickupLoc || !dropoffLoc) return

    setIsBooking(true)
    try {
      const { error } = await createRide({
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
        vehicleType: selectedVehicle,
        distance: fareResult.distance,
        duration: fareResult.duration,
      })

      if (error) {
        toast.error('Erreur lors de la réservation : ' + error)
        return
      }

      toast.success('🚗 Course réservée avec succès !', {
        description: `${pickupAddress} → ${dropoffAddress} — ${formatGNF(fareResult.fare)}`,
        duration: 5000,
      })
      setView('passenger')

      // Reset form
      setPickupAddress('')
      setDropoffAddress('')
      setFareResult(null)
    } catch {
      toast.error('Erreur de connexion. Veuillez réessayer.')
    } finally {
      setIsBooking(false)
    }
  }, [fareResult, pickupLoc, dropoffLoc, user, selectedVehicle, pickupAddress, dropoffAddress, setView])

  const handleReset = () => {
    setPickupAddress('')
    setDropoffAddress('')
    setFareResult(null)
    setSelectedVehicle('standard')
  }

  return (
    <div className="space-y-3">
      {/* Quick address inputs */}
      <div className="space-y-2">
        <div className="flex gap-2">
          <div className="flex-1">
            <Label className="mb-1 text-[10px] font-medium text-muted-foreground">Départ</Label>
            <div className="relative">
              <MapPin className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-emerald-500" />
              <select
                value={pickupAddress}
                onChange={(e) => { setPickupAddress(e.target.value); setFareResult(null) }}
                className="w-full h-9 pl-8 pr-3 text-sm bg-muted/50 border border-border rounded-lg appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              >
                <option value="">Point de départ</option>
                {locations.map((loc) => (
                  <option key={loc.name} value={loc.name}>{loc.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex-1">
            <Label className="mb-1 text-[10px] font-medium text-muted-foreground">Destination</Label>
            <div className="relative">
              <Navigation className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-amber-500" />
              <select
                value={dropoffAddress}
                onChange={(e) => { setDropoffAddress(e.target.value); setFareResult(null) }}
                className="w-full h-9 pl-8 pr-3 text-sm bg-muted/50 border border-border rounded-lg appearance-none focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              >
                <option value="">Destination</option>
                {locations.map((loc) => (
                  <option key={loc.name} value={loc.name}>{loc.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Route indicator */}
      {pickupAddress && dropoffAddress && pickupAddress !== dropoffAddress && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/30 rounded-lg px-3 py-1.5">
          <Route className="size-3 text-emerald-500" />
          <span className="truncate">{pickupAddress}</span>
          <MoveRight className="size-3 shrink-0" />
          <span className="truncate">{dropoffAddress}</span>
        </div>
      )}

      {/* Vehicle type quick selector */}
      {pickupAddress && dropoffAddress && pickupAddress !== dropoffAddress && !fareResult && (
        <div className="flex gap-1.5">
          {vehicleOptions.map((v) => (
            <button
              key={v.type}
              onClick={() => setSelectedVehicle(v.type)}
              className={`flex-1 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-all ${
                selectedVehicle === v.type
                  ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 ring-1 ring-emerald-300 dark:ring-emerald-700'
                  : 'bg-muted text-muted-foreground'
              }`}
            >
              {v.name} — {formatGNF(v.basePrice)}
            </button>
          ))}
        </div>
      )}

      {/* Fare result */}
      {fareResult && (
        <div className="space-y-2">
          <div className="mova-gradient rounded-xl px-4 py-3 text-center">
            <p className="text-xs text-white/70">Tarif estimé</p>
            <p className="text-2xl font-bold text-white">{formatGNF(fareResult.fare)}</p>
            <div className="flex items-center justify-center gap-3 mt-1">
              <span className="text-xs text-white/70">{fareResult.distance} km</span>
              <span className="text-xs text-white/70">•</span>
              <span className="text-xs text-white/70">{fareResult.duration} min</span>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="flex-1 h-9" onClick={handleReset}>
              <X className="size-3.5 mr-1" /> Modifier
            </Button>
            <Button
              className="flex-[2] mova-gradient text-white font-semibold h-9 shadow-md"
              onClick={handleBookNow}
              disabled={isBooking}
            >
              {isBooking ? <Loader2 className="size-3.5 animate-spin mr-1" /> : <Check className="size-3.5 mr-1" />}
              Confirmer
            </Button>
          </div>
        </div>
      )}

      {/* Estimate button */}
      {!fareResult && pickupAddress && dropoffAddress && pickupAddress !== dropoffAddress && (
        <Button
          className="w-full mova-gradient text-white font-semibold h-9 shadow-md"
          onClick={handleEstimate}
          disabled={isEstimating}
        >
          {isEstimating ? (
            <Loader2 className="size-4 animate-spin mr-2" />
          ) : (
            <Route className="size-4 mr-2" />
          )}
          {isEstimating ? 'Calcul en cours...' : 'Estimer le tarif'}
        </Button>
      )}
    </div>
  )
}

// ─── Scheduled Ride Dialog ──────────────────────────────────────────────

function ScheduledRideDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { user } = useAppStore()
  const [pickupAddress, setPickupAddress] = useState('')
  const [dropoffAddress, setDropoffAddress] = useState('')
  const [selectedVehicle, setSelectedVehicle] = useState<'standard' | 'premium' | 'van'>('standard')
  const [scheduledDate, setScheduledDate] = useState('')
  const [scheduledTime, setScheduledTime] = useState('')
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const pickupLoc = locations.find((l) => l.name === pickupAddress)
  const dropoffLoc = locations.find((l) => l.name === dropoffAddress)

  // Set min date to tomorrow
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const minDate = tomorrow.toISOString().split('T')[0]

  const handleSubmit = async () => {
    if (!pickupAddress || !dropoffAddress) {
      toast.error('Veuillez sélectionner les adresses de départ et d\'arrivée.')
      return
    }
    if (!pickupLoc || !dropoffLoc) {
      toast.error('Adresse introuvable.')
      return
    }
    if (!scheduledDate || !scheduledTime) {
      toast.error('Veuillez sélectionner une date et une heure.')
      return
    }

    const scheduledFor = new Date(`${scheduledDate}T${scheduledTime}:00`)
    const nowPlus30 = new Date(Date.now() + 30 * 60 * 1000)
    if (scheduledFor <= nowPlus30) {
      toast.error('La réservation doit être planifiée au moins 30 minutes à l\'avance.')
      return
    }

    setIsSubmitting(true)
    try {
      const { data, error } = await createBooking({
        passengerId: user?.id || 'demo',
        pickupAddress,
        pickupLat: pickupLoc.lat,
        pickupLng: pickupLoc.lng,
        pickupZone: pickupLoc.zone,
        dropoffAddress,
        dropoffLat: dropoffLoc.lat,
        dropoffLng: dropoffLoc.lng,
        dropoffZone: dropoffLoc.zone,
        vehicleType: selectedVehicle,
        scheduledFor: scheduledFor.toISOString(),
        notes: notes.trim() || undefined,
      })

      if (error) {
        toast.error('Erreur : ' + error)
        return
      }

      toast.success('✅ Course planifiée avec succès !', {
        description: `${pickupAddress} → ${dropoffAddress}`,
        duration: 5000,
      })

      // Reset form
      setPickupAddress('')
      setDropoffAddress('')
      setSelectedVehicle('standard')
      setScheduledDate('')
      setScheduledTime('')
      setNotes('')
      onOpenChange(false)
    } catch {
      toast.error('Erreur de connexion. Veuillez réessayer.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className={`fixed inset-0 z-[60] flex items-end sm:items-center justify-center transition-opacity ${
      open ? 'opacity-100' : 'opacity-0 pointer-events-none'
    }`}>
      <div className="absolute inset-0 bg-black/50" onClick={() => onOpenChange(false)} />
      <div className={`relative bg-background rounded-t-2xl sm:rounded-2xl w-full max-w-md max-h-[85vh] overflow-y-auto mova-scrollbar transition-transform ${
        open ? 'translate-y-0' : 'translate-y-full'
      }`}>
        <div className="p-5 space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold">Course planifiée</h3>
              <p className="text-xs text-muted-foreground">Réservez à l&apos;avance</p>
            </div>
            <Button variant="ghost" size="icon" className="rounded-full" onClick={() => onOpenChange(false)}>
              <X className="size-5" />
            </Button>
          </div>

          {/* Address selects */}
          <div className="space-y-2">
            <div>
              <Label className="mb-1 text-xs font-medium">Départ</Label>
              <select
                value={pickupAddress}
                onChange={(e) => setPickupAddress(e.target.value)}
                className="w-full h-9 px-3 text-sm bg-muted/50 border border-border rounded-lg appearance-none"
              >
                <option value="">Point de départ</option>
                {locations.map((loc) => (
                  <option key={loc.name} value={loc.name}>{loc.name} ({loc.zone})</option>
                ))}
              </select>
            </div>
            <div>
              <Label className="mb-1 text-xs font-medium">Destination</Label>
              <select
                value={dropoffAddress}
                onChange={(e) => setDropoffAddress(e.target.value)}
                className="w-full h-9 px-3 text-sm bg-muted/50 border border-border rounded-lg appearance-none"
              >
                <option value="">Destination</option>
                {locations.map((loc) => (
                  <option key={loc.name} value={loc.name}>{loc.name} ({loc.zone})</option>
                ))}
              </select>
            </div>
          </div>

          {/* Vehicle type */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Type de véhicule</Label>
            <div className="flex gap-2">
              {vehicleOptions.map((v) => (
                <button
                  key={v.type}
                  onClick={() => setSelectedVehicle(v.type)}
                  className={`flex-1 px-3 py-2 rounded-lg text-center transition-all ${
                    selectedVehicle === v.type
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 ring-1 ring-emerald-300 dark:ring-emerald-700'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  <p className="text-xs font-semibold">{v.name}</p>
                  <p className="text-[10px]">{formatGNF(v.basePrice)}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Date and time */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="mb-1 text-xs font-medium">Date</Label>
              <Input
                type="date"
                min={minDate}
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
            <div>
              <Label className="mb-1 text-xs font-medium">Heure</Label>
              <Input
                type="time"
                value={scheduledTime}
                onChange={(e) => setScheduledTime(e.target.value)}
                className="h-9 text-sm"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <Label className="mb-1 text-xs font-medium">Notes (optionnel)</Label>
            <Input
              placeholder="Instructions spéciales..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="h-9 text-sm"
            />
          </div>

          {/* Submit */}
          <Button
            className="w-full mova-gradient text-white font-semibold h-10 shadow-lg"
            onClick={handleSubmit}
            disabled={isSubmitting || !pickupAddress || !dropoffAddress || !scheduledDate || !scheduledTime}
          >
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin mr-2" />
            ) : (
              <Calendar className="size-4 mr-2" />
            )}
            {isSubmitting ? 'Réservation en cours...' : 'Planifier la course'}
          </Button>
        </div>
      </div>
    </div>
  )
}

// ─── Main Hub View ──────────────────────────────────────────────────────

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
  const { user, setView } = useAppStore()
  const [mounted, setMounted] = useState(false)
  const [showScheduledDialog, setShowScheduledDialog] = useState(false)
  const [recentActivity, setRecentActivity] = useState<Array<{
    title: string
    time: string
    amount: string
    status: string
  }>>([])
  const [isLoadingActivity, setIsLoadingActivity] = useState(true)
  const [stats, setStats] = useState<{ rides: number; rating: string; wallet: string }>({
    rides: 0, rating: '—', wallet: '0'
  })

  useEffect(() => { queueMicrotask(() => setMounted(true)) }, [])

  // Load recent rides from API
  useEffect(() => {
    const loadRecentActivity = async () => {
      setIsLoadingActivity(true)
      try {
        const { data, error } = await getRides(user?.id || 'demo', undefined, 5, 0)
        if (data && data.rides) {
          const activities = data.rides.map((ride: Record<string, unknown>) => {
            const pickup = ride.pickupAddress as string
            const dropoff = ride.dropoffAddress as string
            const status = ride.status as string
            const fare = (status === 'completed'
              ? (ride.actualFare ?? ride.estimatedFare)
              : ride.estimatedFare) as number
            const createdAt = new Date(ride.createdAt as string)
            const timeDiff = Date.now() - createdAt.getTime()
            const hours = Math.floor(timeDiff / 3600000)
            const timeStr = hours < 1
              ? 'à l\'instant'
              : hours < 24
              ? `il y a ${hours}h`
              : `il y a ${Math.floor(hours / 24)}j`

            return {
              title: `${pickup.split(' ').slice(0, 2).join(' ')} → ${dropoff.split(' ').slice(0, 2).join(' ')}`,
              time: timeStr,
              amount: status === 'cancelled' ? formatGNF(0) : `-${formatGNF(fare)}`,
              status,
            }
          })
          setRecentActivity(activities)
          setStats(prev => ({
            ...prev,
            rides: data.total || 0,
          }))
        }
      } catch {
        // Fallback to empty
      } finally {
        setIsLoadingActivity(false)
      }
    }
    if (mounted) loadRecentActivity()
  }, [mounted, user?.id])

  const firstName = user?.name?.split(' ')[0] || 'Utilisateur'

  const services: ServiceItem[] = [
    { id: 'vtc', name: 'VTC / Course', icon: <Car className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', view: 'passenger' },
    { id: 'moto', name: 'Moto-Taxi', icon: <Bike className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', comingSoon: true, badge: 'Bientôt', badgeColor: 'bg-amber-100 text-amber-700' },
    { id: 'delivery', name: 'Livraison', icon: <Package className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', view: 'delivery', badge: 'Populaire', badgeColor: 'bg-emerald-100 text-emerald-700' },
    { id: 'carpool', name: 'Covoiturage', icon: <Users className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', comingSoon: true },
    { id: 'intercity', name: 'Interurbain', icon: <Plane className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', comingSoon: true },
    { id: 'scheduled', name: 'Réservation', icon: <Calendar className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', action: () => setShowScheduledDialog(true) },
    { id: 'wallet', name: 'Mon Wallet', icon: <Wallet className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', view: 'wallet' },
    { id: 'promos', name: 'Promotions', icon: <Gift className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', action: () => toast.success('3 promotions actives !') },
    { id: 'corporate', name: 'Mon Entreprise', icon: <Building2 className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', view: 'corporate' },
    { id: 'referral', name: 'Parrainage', icon: <UserPlus className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', action: () => toast.info('Invitez vos amis et gagnez des courses gratuites !') },
    { id: 'school', name: 'Transport Scolaire', icon: <GraduationCap className="h-6 w-6" />, color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', comingSoon: true },
    { id: 'help', name: 'Aide & Support', icon: <Headphones className="h-6 w-6" />, color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', action: () => toast.info('Centre d\'aide disponible 24/7') },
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
              onClick={() => {
                const store = useAppStore.getState()
                store.logout()
              }}
            >
              <span className="text-xs font-bold">{firstName[0]}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-4 space-y-5">

        {/* QUICK RIDE CTA */}
        <Card className="mova-gradient text-white overflow-hidden shadow-xl shadow-emerald-500/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-3 mb-3">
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
            <QuickBookingSection />
          </CardContent>
        </Card>

        {/* SERVICES GRID */}
        <section>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {services.map((service, i) => (
              <button
                key={service.id}
                onClick={() => handleServiceClick(service)}
                className={`relative flex flex-col items-center gap-2 p-3 rounded-2xl transition-all duration-200 hover:scale-[1.02] active:scale-95 ${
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
              </button>
            ))}
          </div>
        </section>

        {/* OFFERS CAROUSEL */}
        <section>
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
        </section>

        {/* LOYALTY CARD */}
        <section>
          <LoyaltyCard />
        </section>

        {/* RECENT ACTIVITY */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold flex items-center gap-2">
              <Clock className="h-4 w-4 text-emerald-500" />
              Activité récente
            </h2>
            <button className="text-xs text-emerald-600 font-medium hover:underline" onClick={() => setView('passenger')}>
              Tout voir
            </button>
          </div>
          <Card className="divide-y divide-border">
            {isLoadingActivity ? (
              <div className="p-4 space-y-3">
                <Skeleton className="h-12 w-full rounded-lg" />
                <Skeleton className="h-12 w-full rounded-lg" />
                <Skeleton className="h-12 w-full rounded-lg" />
              </div>
            ) : recentActivity.length === 0 ? (
              <div className="p-6 text-center">
                <Car className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Aucune activité récente</p>
                <Button
                  variant="link"
                  className="text-emerald-600 text-xs"
                  onClick={() => setView('passenger')}
                >
                  Réservez votre première course
                </Button>
              </div>
            ) : (
              recentActivity.map((activity, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-accent/50 transition-colors cursor-pointer"
                >
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                    activity.status === 'completed'
                      ? 'bg-emerald-100 dark:bg-emerald-900/30'
                      : activity.status === 'cancelled'
                      ? 'bg-red-100 dark:bg-red-900/30'
                      : 'bg-muted'
                  }`}>
                    {activity.status === 'completed'
                      ? <Car className="h-4 w-4 text-emerald-600" />
                      : activity.status === 'cancelled'
                      ? <X className="h-4 w-4 text-red-500" />
                      : <Clock className="h-4 w-4 text-muted-foreground" />
                    }
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{activity.title}</p>
                    <p className="text-xs text-muted-foreground">{activity.time}</p>
                  </div>
                  <span className={`text-sm font-semibold ${
                    activity.status === 'cancelled' ? 'text-muted-foreground' : 'text-foreground'
                  }`}>
                    {activity.amount}
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              ))
            )}
          </Card>
        </section>

        {/* SAFETY STRIP */}
        <section>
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
        </section>

        {/* STATS MINI */}
        <section>
          <div className="grid grid-cols-3 gap-3">
            <Card className="text-center p-3">
              <p className="text-2xl font-bold text-emerald-600">{stats.rides || '—'}</p>
              <p className="text-xs text-muted-foreground">Courses</p>
            </Card>
            <Card className="text-center p-3">
              <p className="text-2xl font-bold text-amber-600">{user?.rating ? `${user.rating} ★` : '—'}</p>
              <p className="text-xs text-muted-foreground">Note</p>
            </Card>
            <Card className="text-center p-3">
              <p className="text-2xl font-bold text-emerald-600">{user?.totalRides || '—'}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </Card>
          </div>
        </section>
      </main>

      {/* Scheduled Ride Dialog */}
      <ScheduledRideDialog
        open={showScheduledDialog}
        onOpenChange={setShowScheduledDialog}
      />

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
                <div className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-6 h-0.5 rounded-full bg-emerald-500" />
              )}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
