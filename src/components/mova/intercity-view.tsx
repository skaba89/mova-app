'use client'

import { useState, useMemo, useCallback } from 'react'
import { useAppStore } from '@/lib/mova/store'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  ArrowLeft,
  Plane,
  MapPin,
  Calendar,
  Clock,
  Users,
  Bus,
  Car,
  CheckCircle2,
  ArrowRight,
  Route,
  Star,
  Shield,
  Zap,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from 'lucide-react'

const INTERCITY_ROUTES = [
  { id: 'r1', from: 'Conakry', to: 'Kindia', distance: '135 km', duration: '2h30', basePrice: 35000 },
  { id: 'r2', from: 'Conakry', to: 'Labe', distance: '450 km', duration: '7h', basePrice: 85000 },
  { id: 'r3', from: 'Conakry', to: 'Nzerekore', distance: '960 km', duration: '14h', basePrice: 180000 },
  { id: 'r4', from: 'Conakry', to: 'Kankan', distance: '750 km', duration: '10h', basePrice: 140000 },
  { id: 'r5', from: 'Conakry', to: 'Mamou', distance: '300 km', duration: '5h', basePrice: 60000 },
  { id: 'r6', from: 'Conakry', to: 'Boke', distance: '280 km', duration: '4h30', basePrice: 55000 },
  { id: 'r7', from: 'Conakry', to: 'Faranah', distance: '500 km', duration: '8h', basePrice: 95000 },
  { id: 'r8', from: 'Conakry', to: 'Koundara', distance: '600 km', duration: '9h', basePrice: 110000 },
]

const VEHICLE_TYPES = [
  { id: 'bus_shared', label: 'Bus partage', icon: Bus, multiplier: 1, desc: 'Economique, confort de groupe' },
  { id: 'car_shared', label: 'Covoiturage', icon: Car, multiplier: 1.5, desc: 'Partagez avec 3 passagers' },
  { id: 'car_private', label: 'Voiture privee', icon: Car, multiplier: 2.5, desc: 'Intimite et confort maximum' },
]

const DEPARTURE_TIMES = [
  '06:00', '07:00', '08:00', '09:00', '10:00', '12:00', '14:00', '16:00', '18:00', '20:00',
]

// Approximate coordinates for Guinean cities (used by bookings API)
const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  'Conakry': { lat: 9.5092, lng: -13.7122 },
  'Kindia': { lat: 10.0556, lng: -12.8639 },
  'Labe': { lat: 11.3175, lng: -12.2833 },
  'Nzerekore': { lat: 7.7631, lng: -8.8289 },
  'Kankan': { lat: 10.3911, lng: -9.2989 },
  'Mamou': { lat: 10.3753, lng: -11.8792 },
  'Boke': { lat: 10.9333, lng: -14.2833 },
  'Faranah': { lat: 10.0372, lng: -10.7244 },
  'Koundara': { lat: 11.88, lng: -13.82 },
}

// Map frontend vehicle types to API-valid vehicle types
const VEHICLE_TYPE_MAP: Record<string, string> = {
  bus_shared: 'standard',
  car_shared: 'premium',
  car_private: 'van',
}

function formatGNF(amount: number) {
  return amount.toLocaleString('fr-FR') + ' GNF'
}

export default function IntercityView() {
  const { goBack, user } = useAppStore()
  const [selectedRoute, setSelectedRoute] = useState('')
  const [selectedVehicle, setSelectedVehicle] = useState('bus_shared')
  const [travelDate, setTravelDate] = useState('')
  const [travelTime, setTravelTime] = useState('')
  const [seatCount, setSeatCount] = useState(1)
  const [step, setStep] = useState<'search' | 'confirm' | 'done'>('search')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const routeData = useMemo(() => INTERCITY_ROUTES.find(r => r.id === selectedRoute), [selectedRoute])
  const vehicleData = useMemo(() => VEHICLE_TYPES.find(v => v.id === selectedVehicle), [selectedVehicle])

  const totalPrice = useMemo(() => {
    if (!routeData || !vehicleData) return 0
    return routeData.basePrice * vehicleData.multiplier * seatCount
  }, [routeData, vehicleData, seatCount])

  const handleSearch = () => {
    if (!selectedRoute || !travelDate || !travelTime) {
      toast.error('Veuillez remplir tous les champs')
      return
    }
    setStep('confirm')
  }

  const handleConfirm = async () => {
    setIsSubmitting(true)
    const fromCoords = CITY_COORDS[routeData?.from ?? 'Conakry'] ?? CITY_COORDS['Conakry']
    const toCoords = CITY_COORDS[routeData?.to ?? 'Conakry'] ?? CITY_COORDS['Conakry']
    const scheduledFor = `${travelDate}T${travelTime}:00.000Z`

    try {
      const token = localStorage.getItem('mova_token')
      const res = await fetch('/api/mova/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          passengerId: user?.id || 'demo',
          pickupAddress: routeData?.from ?? 'Conakry',
          pickupLat: fromCoords.lat,
          pickupLng: fromCoords.lng,
          pickupZone: routeData?.from ?? 'Conakry',
          dropoffAddress: routeData?.to ?? '',
          dropoffLat: toCoords.lat,
          dropoffLng: toCoords.lng,
          dropoffZone: routeData?.to ?? '',
          scheduledFor,
          vehicleType: VEHICLE_TYPE_MAP[selectedVehicle] ?? 'standard',
          notes: JSON.stringify({
            type: 'intercity',
            routeId: selectedRoute,
            travelDate,
            travelTime,
            originalVehicleType: selectedVehicle,
            seatCount,
            totalPrice,
          }),
        }),
      })
      const data = await res.json()
      if (!data.success) {
        toast.error(data.error || 'Erreur lors de la reservation')
        return
      }
    } catch {
      toast.error('Erreur de connexion. Veuillez reessayer.')
    } finally {
      setIsSubmitting(false)
    }
    setStep('done')
    toast.success('Reservation confirmee ! Vous recevrez un SMS de confirmation.')
  }

  const handleReset = () => {
    setStep('search')
    setSelectedRoute('')
    setTravelDate('')
    setTravelTime('')
    setSeatCount(1)
    setSelectedVehicle('bus_shared')
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-40 mova-glass border-b">
        <div className="flex items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={goBack} className="shrink-0">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center">
              <Plane className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">MOVA Interurbain</h1>
              <p className="text-xs text-muted-foreground">Voyagez partout en Guinee</p>
            </div>
          </div>
        </div>
      </div>

      <ScrollArea className="h-[calc(100vh-64px)]">
        <div className="p-4 space-y-4 pb-24">
          {/* Success State */}
          {step === 'done' && (
            <Card className="border-emerald-200 bg-emerald-50/50 dark:bg-emerald-950/20">
              <CardContent className="py-10 text-center space-y-4">
                <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 flex items-center justify-center">
                  <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-emerald-700 dark:text-emerald-400">Reservation confirmee !</h3>
                  <p className="text-sm text-muted-foreground mt-2">
                    Votre trajet {routeData?.from} - {routeData?.to} est reserve.
                    <br />
                    Un SMS de confirmation sera envoye.
                  </p>
                </div>
                <div className="bg-white dark:bg-gray-900 rounded-xl p-4 text-left space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Route</span>
                    <span className="font-medium">{routeData?.from} → {routeData?.to}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Date</span>
                    <span className="font-medium">{travelDate ? new Date(travelDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Heure</span>
                    <span className="font-medium">{travelTime}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Vehicule</span>
                    <span className="font-medium">{vehicleData?.label}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Places</span>
                    <span className="font-medium">{seatCount}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between">
                    <span className="font-semibold">Total</span>
                    <span className="font-bold text-emerald-600">{formatGNF(totalPrice)}</span>
                  </div>
                </div>
                <Button className="w-full" onClick={handleReset}>
                  Nouvelle reservation
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Confirmation Step */}
          {step === 'confirm' && routeData && vehicleData && (
            <div className="space-y-4">
              <Card className="border-amber-200 bg-amber-50/30 dark:bg-amber-950/10">
                <CardContent className="p-4 flex items-start gap-3">
                  <Shield className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                  <p className="text-sm text-muted-foreground">
                    Verifiez les details ci-dessous avant de confirmer votre reservation.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Recapitulatif de la reservation</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Route */}
                  <div className="flex items-center gap-4 p-4 bg-emerald-50 dark:bg-emerald-950/20 rounded-xl">
                    <div className="flex-1 text-center">
                      <MapPin className="h-5 w-5 text-emerald-500 mx-auto mb-1" />
                      <p className="font-bold">{routeData.from}</p>
                    </div>
                    <div className="flex-1 flex flex-col items-center">
                      <ArrowRight className="h-5 w-5 text-muted-foreground" />
                      <p className="text-xs text-muted-foreground mt-1">{routeData.distance}</p>
                      <p className="text-xs text-muted-foreground">{routeData.duration}</p>
                    </div>
                    <div className="flex-1 text-center">
                      <MapPin className="h-5 w-5 text-red-500 mx-auto mb-1" />
                      <p className="font-bold">{routeData.to}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Date de depart</Label>
                      <p className="font-medium">{travelDate ? new Date(travelDate).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : '-'}</p>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Heure de depart</Label>
                      <p className="font-medium">{travelTime}</p>
                    </div>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Type de vehicule</Label>
                      <p className="font-medium">{vehicleData.label}</p>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Nombre de places</Label>
                      <p className="font-medium">{seatCount}</p>
                    </div>
                  </div>

                  <Separator />

                  <div className="flex items-center justify-between p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl">
                    <span className="font-semibold">Total a payer</span>
                    <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                      {formatGNF(totalPrice)}
                    </span>
                  </div>

                  <div className="flex gap-3">
                    <Button variant="outline" className="flex-1" onClick={() => setStep('search')}>
                      <ChevronLeft className="h-4 w-4 mr-1" />
                      Modifier
                    </Button>
                    <Button className="flex-1 bg-emerald-600 hover:bg-emerald-700 mova-gradient" onClick={handleConfirm} disabled={isSubmitting}>
                      {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
                      {isSubmitting ? 'Confirmation...' : 'Confirmer'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Search Step */}
          {step === 'search' && (
            <>
              {/* Features */}
              <div className="grid grid-cols-3 gap-3">
                <Card className="mova-card-hover">
                  <CardContent className="p-3 text-center">
                    <Route className="h-5 w-5 text-emerald-500 mx-auto mb-1" />
                    <p className="text-xs text-muted-foreground">8 destinations</p>
                  </CardContent>
                </Card>
                <Card className="mova-card-hover">
                  <CardContent className="p-3 text-center">
                    <Shield className="h-5 w-5 text-amber-500 mx-auto mb-1" />
                    <p className="text-xs text-muted-foreground">Assurance incluse</p>
                  </CardContent>
                </Card>
                <Card className="mova-card-hover">
                  <CardContent className="p-3 text-center">
                    <Star className="h-5 w-5 text-amber-500 mx-auto mb-1" />
                    <p className="text-xs text-muted-foreground">Meilleurs prix</p>
                  </CardContent>
                </Card>
              </div>

              {/* Booking Form */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Reserver un trajet interurbain</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Route Selection */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Destination</Label>
                    <Select value={selectedRoute} onValueChange={setSelectedRoute}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Conakry → Choisir la destination" />
                      </SelectTrigger>
                      <SelectContent>
                        {INTERCITY_ROUTES.map((route) => (
                          <SelectItem key={route.id} value={route.id}>
                            <div className="flex items-center gap-2">
                              <span>Conakry → {route.to}</span>
                              <span className="text-xs text-muted-foreground">({route.distance})</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Date and Time */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Date de depart</Label>
                      <Input
                        type="date"
                        value={travelDate}
                        onChange={(e) => setTravelDate(e.target.value)}
                        min={new Date().toISOString().split('T')[0]}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Heure</Label>
                      <Select value={travelTime} onValueChange={setTravelTime}>
                        <SelectTrigger>
                          <SelectValue placeholder="Heure" />
                        </SelectTrigger>
                        <SelectContent>
                          {DEPARTURE_TIMES.map((t) => (
                            <SelectItem key={t} value={t}>{t}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Vehicle Type */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Type de vehicule</Label>
                    <div className="grid grid-cols-3 gap-2">
                      {VEHICLE_TYPES.map((v) => (
                        <button
                          key={v.id}
                          onClick={() => setSelectedVehicle(v.id)}
                          className={`p-3 rounded-xl border-2 text-center transition-all ${
                            selectedVehicle === v.id
                              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20'
                              : 'border-transparent bg-muted hover:bg-muted/80'
                          }`}
                        >
                          <v.icon className={`h-5 w-5 mx-auto mb-1 ${
                            selectedVehicle === v.id ? 'text-emerald-600' : 'text-muted-foreground'
                          }`} />
                          <p className={`text-xs font-medium ${
                            selectedVehicle === v.id ? 'text-emerald-700' : ''
                          }`}>{v.label}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Seat Count */}
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Nombre de places</Label>
                    <div className="flex items-center gap-3">
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setSeatCount(Math.max(1, seatCount - 1))}
                        disabled={seatCount <= 1}
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <div className="flex-1 text-center">
                        <span className="text-2xl font-bold">{seatCount}</span>
                        <p className="text-xs text-muted-foreground">place{seatCount > 1 ? 's' : ''}</p>
                      </div>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => setSeatCount(Math.min(9, seatCount + 1))}
                        disabled={seatCount >= 9}
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Price Estimate */}
                  {routeData && vehicleData && totalPrice > 0 && (
                    <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-xl p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Zap className="h-4 w-4 text-emerald-600" />
                            <span className="text-sm font-medium">Tarif estime</span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {vehicleData.label} x {seatCount} place{seatCount > 1 ? 's' : ''}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">
                            {formatGNF(totalPrice)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <Button
                    className="w-full bg-emerald-600 hover:bg-emerald-700 h-12 text-base font-semibold mova-gradient"
                    onClick={handleSearch}
                    disabled={!selectedRoute || !travelDate || !travelTime}
                  >
                    <Plane className="h-5 w-5 mr-2" />
                    Continuer
                  </Button>
                </CardContent>
              </Card>

              {/* Popular Routes */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Trajets populaires</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  {INTERCITY_ROUTES.slice(0, 4).map((route) => (
                    <button
                      key={route.id}
                      onClick={() => setSelectedRoute(route.id)}
                      className={`w-full flex items-center justify-between p-3 rounded-xl transition-all ${
                        selectedRoute === route.id
                          ? 'bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200'
                          : 'hover:bg-muted'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <MapPin className="h-4 w-4 text-emerald-500" />
                        <div className="text-left">
                          <p className="text-sm font-medium">Conakry → {route.to}</p>
                          <p className="text-xs text-muted-foreground">{route.distance} · {route.duration}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-emerald-600">
                          {formatGNF(route.basePrice)}
                        </p>
                        <p className="text-xs text-muted-foreground">A partir de</p>
                      </div>
                    </button>
                  ))}
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
