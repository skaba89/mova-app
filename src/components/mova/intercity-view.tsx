'use client'

import { useState, useEffect, useCallback } from 'react'
import { useAppStore } from '@/lib/mova/store'
import { formatGNF } from '@/lib/mova/api'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  ArrowLeft,
  Plane,
  MapPin,
  Calendar,
  Clock,
  Users,
  Bus,
  Car,
  Crown,
  Route,
  ChevronRight,
  CheckCircle2,
  XCircle,
  ArrowRightLeft,
  Star,
  Zap,
  Shield,
  History,
} from 'lucide-react'

/* ─── Static data ──────────────────────────────────────────────────────────── */

const POPULAR_ROUTES = [
  { from: 'Conakry', to: 'Kindia', distance: 150, emoji: '🌆' },
  { from: 'Conakry', to: 'Labé', distance: 350, emoji: '🏔️' },
  { from: 'Conakry', to: 'Kankan', distance: 600, emoji: '🏛️' },
  { from: 'Conakry', to: 'Nzérékoré', distance: 900, emoji: '🌴' },
  { from: 'Conakry', to: 'Boké', distance: 200, emoji: '⛏️' },
  { from: 'Conakry', to: 'Mamou', distance: 250, emoji: '🌿' },
]

const CITIES = [
  'Conakry', 'Kindia', 'Labé', 'Kankan', 'Nzérékoré',
  'Boké', 'Mamou', 'Faranah', 'Siguiri', 'Dubreka',
  'Coyah', 'Fria', 'Forécariah', 'Kissidougou', 'Macenta',
]

const VEHICLE_TYPES = [
  {
    id: 'bus_shared' as const,
    label: 'Bus partagé',
    icon: Bus,
    description: 'Économique, confortable',
    baseFare: 15000,
    perKm: 150,
  },
  {
    id: 'car_shared' as const,
    label: 'Covoiturage',
    icon: Car,
    description: 'Rapide, 4 passagers max',
    baseFare: 25000,
    perKm: 250,
  },
  {
    id: 'car_private' as const,
    label: 'Voiture privée',
    icon: Crown,
    description: 'Premium, intimité totale',
    baseFare: 80000,
    perKm: 500,
  },
]

const ROUTE_DISTANCES: Record<string, number> = {
  'Conakry-Kindia': 150,
  'Conakry-Labé': 350,
  'Conakry-Kankan': 600,
  'Conakry-Nzérékoré': 900,
  'Conakry-Boké': 200,
  'Conakry-Mamou': 250,
  'Conakry-Faranah': 450,
  'Conakry-Siguiri': 700,
  'Conakry-Dubreka': 70,
  'Conakry-Coyah': 50,
  'Conakry-Fria': 160,
  'Conakry-Forécariah': 100,
  'Conakry-Kissidougou': 700,
  'Conakry-Macenta': 800,
}

interface DemoTrip {
  id: string
  from: string
  to: string
  distance: number
  vehicleType: string
  fare: number
  status: string
  date: string
  seats: number
}

function generateDemoTrips(): DemoTrip[] {
  return [
    {
      id: 'demo-ic-1',
      from: 'Conakry',
      to: 'Kindia',
      distance: 150,
      vehicleType: 'bus_shared',
      fare: 37500,
      status: 'completed',
      date: '2025-01-15',
      seats: 1,
    },
    {
      id: 'demo-ic-2',
      from: 'Conakry',
      to: 'Labé',
      distance: 350,
      vehicleType: 'car_shared',
      fare: 112500,
      status: 'confirmed',
      date: '2025-02-10',
      seats: 2,
    },
    {
      id: 'demo-ic-3',
      from: 'Conakry',
      to: 'Kankan',
      distance: 600,
      vehicleType: 'bus_shared',
      fare: 105000,
      status: 'pending',
      date: '2025-02-20',
      seats: 1,
    },
    {
      id: 'demo-ic-4',
      from: 'Conakry',
      to: 'Nzérékoré',
      distance: 900,
      vehicleType: 'car_private',
      fare: 530000,
      status: 'cancelled',
      date: '2025-01-05',
      seats: 3,
    },
    {
      id: 'demo-ic-5',
      from: 'Conakry',
      to: 'Boké',
      distance: 200,
      vehicleType: 'car_shared',
      fare: 75000,
      status: 'completed',
      date: '2024-12-28',
      seats: 1,
    },
  ]
}

function getRouteKey(from: string, to: string): string {
  const k1 = `${from}-${to}`
  const k2 = `${to}-${from}`
  return ROUTE_DISTANCES[k1] !== undefined ? k1 : k2
}

function calculateFare(distance: number, vehicleType: string): number {
  const vt = VEHICLE_TYPES.find((v) => v.id === vehicleType) || VEHICLE_TYPES[0]
  return Math.round(vt.baseFare + distance * vt.perKm)
}

function getVehicleLabel(vehicleType: string): string {
  return VEHICLE_TYPES.find((v) => v.id === vehicleType)?.label || 'Bus partagé'
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'completed':
      return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200"><CheckCircle2 className="w-3 h-3 mr-1" />Terminé</Badge>
    case 'confirmed':
      return <Badge className="bg-blue-100 text-blue-700 border-blue-200"><CheckCircle2 className="w-3 h-3 mr-1" />Confirmé</Badge>
    case 'boarding':
      return <Badge className="bg-amber-100 text-amber-700 border-amber-200"><Clock className="w-3 h-3 mr-1" />Embarquement</Badge>
    case 'in_progress':
      return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200"><Route className="w-3 h-3 mr-1" />En cours</Badge>
    case 'pending':
      return <Badge className="bg-amber-100 text-amber-700 border-amber-200"><Clock className="w-3 h-3 mr-1" />En attente</Badge>
    case 'cancelled':
      return <Badge className="bg-red-100 text-red-700 border-red-200"><XCircle className="w-3 h-3 mr-1" />Annulé</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

/* ─── Main component ───────────────────────────────────────────────────────── */

export default function IntercityView() {
  const { user, goBack, setView } = useAppStore()
  const [mounted, setMounted] = useState(false)

  // Booking form state
  const [departureCity, setDepartureCity] = useState('Conakry')
  const [arrivalCity, setArrivalCity] = useState('')
  const [scheduledDate, setScheduledDate] = useState('')
  const [vehicleType, setVehicleType] = useState<string>('bus_shared')
  const [seats, setSeats] = useState('1')
  const [estimatedFare, setEstimatedFare] = useState<number | null>(null)
  const [estimatedDistance, setEstimatedDistance] = useState<number | null>(null)

  // Trips state
  const [trips] = useState<DemoTrip[]>(() => generateDemoTrips())
  const [tripFilter, setTripFilter] = useState('all')

  // Dialog state
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    queueMicrotask(() => setMounted(true))
  }, [])

  // Calculate fare when route or vehicle changes
  const updateFareEstimation = useCallback(() => {
    if (!departureCity || !arrivalCity || departureCity === arrivalCity) {
      setEstimatedFare(null)
      setEstimatedDistance(null)
      return
    }
    const key = getRouteKey(departureCity, arrivalCity)
    const distance = ROUTE_DISTANCES[key] || 300
    setEstimatedDistance(distance)
    setEstimatedFare(calculateFare(distance, vehicleType))
  }, [departureCity, arrivalCity, vehicleType])

  useEffect(() => {
    updateFareEstimation()
  }, [updateFareEstimation])

  const swapCities = useCallback(() => {
    setDepartureCity(arrivalCity)
    setArrivalCity(departureCity)
  }, [departureCity, arrivalCity])

  const handleReserveRoute = useCallback((from: string, to: string) => {
    setDepartureCity(from)
    setArrivalCity(to)
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    setScheduledDate(tomorrow.toISOString().split('T')[0])
    setBookingDialogOpen(true)
  }, [])

  const handleSubmitBooking = useCallback(async () => {
    if (!user || !departureCity || !arrivalCity || !scheduledDate) {
      toast.error('Veuillez remplir tous les champs requis')
      return
    }
    if (departureCity === arrivalCity) {
      toast.error('Les villes de départ et d\'arrivée doivent être différentes')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await fetch('/api/mova/intercity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passengerId: user.id,
          departureCity,
          arrivalCity,
          pickupAddress: departureCity,
          dropoffAddress: arrivalCity,
          scheduledDate: new Date(scheduledDate).toISOString(),
          vehicleType,
          seats: parseInt(seats, 10) || 1,
          estimatedFare: estimatedFare || 0,
        }),
      })

      const data = await res.json()
      if (res.ok && data.success) {
        toast.success('Trajet réservé avec succès !')
        setBookingDialogOpen(false)
        // Reset form
        setArrivalCity('')
        setScheduledDate('')
        setSeats('1')
        setEstimatedFare(null)
        setEstimatedDistance(null)
      } else {
        toast.error(data.error || 'Erreur lors de la réservation')
      }
    } catch {
      toast.error('Erreur de connexion au serveur')
    } finally {
      setIsSubmitting(false)
    }
  }, [user, departureCity, arrivalCity, scheduledDate, vehicleType, seats, estimatedFare])

  // Filter trips
  const filteredTrips = tripFilter === 'all'
    ? trips
    : trips.filter((t) => t.status === tripFilter)

  const minDate = new Date().toISOString().split('T')[0]

  if (!mounted) return null

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto">
        {/* ─── Header ─── */}
        <header className="sticky top-0 z-50 mova-glass border-b">
          <div className="flex items-center gap-3 px-4 py-3">
            <Button variant="ghost" size="icon" onClick={goBack} className="shrink-0">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center">
                <Plane className="w-5 h-5 text-emerald-600" />
              </div>
              <div>
                <h1 className="text-lg font-bold">Trajets Interurbains</h1>
                <p className="text-xs text-muted-foreground">Voyagez partout en Guinée</p>
              </div>
            </div>
          </div>
        </header>

        <div className="p-4 space-y-6">
          {/* ─── Popular Routes ─── */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4 text-amber-500" />
              <h2 className="font-semibold text-sm">Trajets populaires</h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {POPULAR_ROUTES.map((route) => {
                const key = getRouteKey(route.from, route.to)
                const dist = ROUTE_DISTANCES[key] || route.distance
                const busFare = calculateFare(dist, 'bus_shared')
                return (
                  <button
                    key={`${route.from}-${route.to}`}
                    onClick={() => handleReserveRoute(route.from, route.to)}
                    className="mova-card-hover rounded-xl border bg-card p-3 text-left transition-all hover:border-emerald-300 hover:shadow-md"
                  >
                    <div className="text-lg mb-1">{route.emoji}</div>
                    <div className="flex items-center gap-1 text-sm font-semibold">
                      <span>{route.to}</span>
                      <ChevronRight className="w-3 h-3 text-muted-foreground" />
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {route.from} → {route.to}
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-muted-foreground">{dist} km</span>
                      <span className="text-xs font-bold text-emerald-600">
                        {formatGNF(busFare)}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </section>

          <Separator />

          {/* ─── Booking Section ─── */}
          <section>
            <Tabs defaultValue="book" className="w-full">
              <TabsList className="w-full grid grid-cols-2">
                <TabsTrigger value="book" className="gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  Réserver
                </TabsTrigger>
                <TabsTrigger value="trips" className="gap-1.5">
                  <History className="w-3.5 h-3.5" />
                  Mes trajets
                </TabsTrigger>
              </TabsList>

              {/* ─── Booking Tab ─── */}
              <TabsContent value="book" className="space-y-4 mt-4">
                {/* Route selector */}
                <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/20 dark:to-card">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center gap-2 mb-1">
                      <Route className="w-4 h-4 text-emerald-500" />
                      <span className="text-sm font-semibold">Itinéraire</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                      <Select value={departureCity} onValueChange={setDepartureCity}>
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Ville de départ" />
                        </SelectTrigger>
                        <SelectContent>
                          {CITIES.map((city) => (
                            <SelectItem key={city} value={city}>{city}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="flex justify-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="w-8 h-8 rounded-full hover:bg-emerald-100"
                        onClick={swapCities}
                      >
                        <ArrowRightLeft className="w-4 h-4 text-emerald-600" />
                      </Button>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                      <Select value={arrivalCity} onValueChange={setArrivalCity}>
                        <SelectTrigger className="flex-1">
                          <SelectValue placeholder="Ville d'arrivée" />
                        </SelectTrigger>
                        <SelectContent>
                          {CITIES.filter((c) => c !== departureCity).map((city) => (
                            <SelectItem key={city} value={city}>{city}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                {/* Vehicle type selector */}
                <div>
                  <Label className="text-sm font-semibold mb-2 block">Type de véhicule</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {VEHICLE_TYPES.map((vt) => {
                      const Icon = vt.icon
                      const isSelected = vehicleType === vt.id
                      return (
                        <button
                          key={vt.id}
                          onClick={() => setVehicleType(vt.id)}
                          className={`rounded-xl border p-3 text-center transition-all ${
                            isSelected
                              ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200 dark:bg-emerald-950/30'
                              : 'border-border bg-card hover:border-emerald-300'
                          }`}
                        >
                          <Icon className={`w-5 h-5 mx-auto mb-1 ${isSelected ? 'text-emerald-600' : 'text-muted-foreground'}`} />
                          <div className={`text-xs font-semibold ${isSelected ? 'text-emerald-700' : ''}`}>
                            {vt.label}
                          </div>
                          <div className="text-[10px] text-muted-foreground mt-0.5">
                            {vt.description}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Date and seats */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="ic-date" className="text-sm font-semibold flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5" />
                      Date
                    </Label>
                    <Input
                      id="ic-date"
                      type="date"
                      min={minDate}
                      value={scheduledDate}
                      onChange={(e) => setScheduledDate(e.target.value)}
                      className="w-full"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ic-seats" className="text-sm font-semibold flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5" />
                      Places
                    </Label>
                    <Select value={seats} onValueChange={setSeats}>
                      <SelectTrigger id="ic-seats">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5, 6].map((n) => (
                          <SelectItem key={n} value={String(n)}>{n} {n > 1 ? 'places' : 'place'}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Fare estimation */}
                {estimatedFare !== null && estimatedDistance !== null && (
                  <Card className="mova-gradient text-white border-0">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm opacity-90">Estimation du tarif</p>
                          <p className="text-2xl font-bold">{formatGNF(estimatedFare)}</p>
                        </div>
                        <div className="text-right text-sm opacity-90 space-y-0.5">
                          <div className="flex items-center gap-1 justify-end">
                            <Route className="w-3 h-3" />
                            <span>{estimatedDistance} km</span>
                          </div>
                          <div className="flex items-center gap-1 justify-end">
                            <Clock className="w-3 h-3" />
                            <span>~{Math.round(estimatedDistance / 60)}h</span>
                          </div>
                        </div>
                      </div>
                      <div className="mt-2 pt-2 border-t border-white/20 text-xs opacity-80">
                        {getVehicleLabel(vehicleType)} · {seats} place(s)
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Submit button */}
                <Button
                  className="w-full mova-gradient text-white font-semibold py-6"
                  size="lg"
                  disabled={!departureCity || !arrivalCity || !scheduledDate || !estimatedFare}
                  onClick={() => setBookingDialogOpen(true)}
                >
                  Réserver mon trajet
                  <Plane className="w-4 h-4 ml-2" />
                </Button>
              </TabsContent>

              {/* ─── My Trips Tab ─── */}
              <TabsContent value="trips" className="mt-4 space-y-3">
                {/* Filter buttons */}
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {[
                    { value: 'all', label: 'Tous' },
                    { value: 'pending', label: 'En attente' },
                    { value: 'confirmed', label: 'Confirmés' },
                    { value: 'in_progress', label: 'En cours' },
                    { value: 'completed', label: 'Terminés' },
                    { value: 'cancelled', label: 'Annulés' },
                  ].map((f) => (
                    <Button
                      key={f.value}
                      variant={tripFilter === f.value ? 'default' : 'outline'}
                      size="sm"
                      className={`shrink-0 text-xs ${tripFilter === f.value ? 'bg-emerald-600 hover:bg-emerald-700' : ''}`}
                      onClick={() => setTripFilter(f.value)}
                    >
                      {f.label}
                    </Button>
                  ))}
                </div>

                {/* Trips list */}
                <ScrollArea className="max-h-96">
                  <div className="space-y-3">
                    {filteredTrips.length === 0 ? (
                      <div className="text-center py-12 text-muted-foreground">
                        <Plane className="w-10 h-10 mx-auto mb-3 opacity-30" />
                        <p className="text-sm">Aucun trajet trouvé</p>
                      </div>
                    ) : (
                      filteredTrips.map((trip) => (
                        <Card key={trip.id} className="mova-card-hover">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between mb-2">
                              {getStatusBadge(trip.status)}
                              <span className="text-xs text-muted-foreground">{trip.date}</span>
                            </div>
                            <div className="flex items-center gap-2 mb-2">
                              <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                                <span className="text-sm font-semibold">{trip.from}</span>
                              </div>
                              <ChevronRight className="w-3 h-3 text-muted-foreground" />
                              <div className="flex items-center gap-1.5">
                                <div className="w-2 h-2 rounded-full bg-red-500" />
                                <span className="text-sm font-semibold">{trip.to}</span>
                              </div>
                            </div>
                            <div className="flex items-center justify-between text-xs text-muted-foreground">
                              <div className="flex items-center gap-3">
                                <span className="flex items-center gap-1">
                                  <Route className="w-3 h-3" />
                                  {trip.distance} km
                                </span>
                                <span className="flex items-center gap-1">
                                  <Users className="w-3 h-3" />
                                  {trip.seats} place(s)
                                </span>
                                <Badge variant="outline" className="text-[10px] py-0">
                                  {getVehicleLabel(trip.vehicleType)}
                                </Badge>
                              </div>
                              <span className="font-bold text-emerald-600 text-sm">
                                {formatGNF(trip.fare)}
                              </span>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </TabsContent>
            </Tabs>
          </section>

          {/* ─── Safety & Features ─── */}
          <section>
            <Card className="border-0 shadow-sm bg-gradient-to-br from-amber-50 to-white dark:from-amber-950/20 dark:to-card">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Shield className="w-4 h-4 text-amber-500" />
                  <span className="text-sm font-semibold">Voyagez en toute sécurité</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { icon: Star, label: 'Chauffeurs vérifiés', desc: 'Professionnels certifiés' },
                    { icon: Shield, label: 'Assurance incluse', desc: 'Couverture complète' },
                    { icon: MapPin, label: 'Suivi GPS', desc: 'Trajet en temps réel' },
                    { icon: Clock, label: 'Ponctualité', desc: 'Départs garantis' },
                  ].map((feature) => {
                    const FeatureIcon = feature.icon
                    return (
                      <div key={feature.label} className="flex items-start gap-2">
                        <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
                          <FeatureIcon className="w-4 h-4 text-amber-600" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold">{feature.label}</p>
                          <p className="text-[10px] text-muted-foreground">{feature.desc}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </section>
        </div>

        {/* ─── Booking Confirmation Dialog ─── */}
        <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Plane className="w-5 h-5 text-emerald-600" />
                Confirmer la réservation
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="font-semibold">{departureCity}</span>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
                <div className="w-2 h-2 rounded-full bg-red-500" />
                <span className="font-semibold">{arrivalCity}</span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-muted-foreground">Date</span>
                  <p className="font-medium">{scheduledDate}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Places</span>
                  <p className="font-medium">{seats}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Véhicule</span>
                  <p className="font-medium">{getVehicleLabel(vehicleType)}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Distance</span>
                  <p className="font-medium">{estimatedDistance} km</p>
                </div>
              </div>
              {estimatedFare !== null && (
                <div className="mova-gradient rounded-xl p-4 text-white text-center">
                  <p className="text-sm opacity-90">Tarif estimé</p>
                  <p className="text-3xl font-bold">{formatGNF(estimatedFare)}</p>
                </div>
              )}
            </div>
            <DialogFooter className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setBookingDialogOpen(false)}
                disabled={isSubmitting}
              >
                Annuler
              </Button>
              <Button
                className="mova-gradient text-white"
                onClick={handleSubmitBooking}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Réservation...' : 'Confirmer'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
