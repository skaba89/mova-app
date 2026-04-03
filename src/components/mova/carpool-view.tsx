'use client'

import { useState, useCallback } from 'react'
import { useAppStore } from '@/lib/mova/store'
import { formatGNF } from '@/lib/mova/api'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  ArrowLeft,
  Users,
  MapPin,
  Star,
  Clock,
  Search,
  Plus,
  Leaf,
  Wallet,
  Car,
  TrendingDown,
  ChevronRight,
  X,
} from 'lucide-react'

// ─── Demo Data ──────────────────────────────────────────────────────────────

const CONAKRY_LOCATIONS = [
  { name: 'Aéroport Gbessia', zone: 'Matoto', lat: 9.6412, lng: -13.5784 },
  { name: 'Marché Madina', zone: 'Matam', lat: 9.5350, lng: -13.6820 },
  { name: 'Hôtel Riviera', zone: 'Kaloum', lat: 9.5085, lng: -13.7175 },
  { name: 'Kipé Résidentiel', zone: 'Dixinn', lat: 9.5530, lng: -13.7030 },
  { name: 'Centre-ville', zone: 'Kaloum', lat: 9.5092, lng: -13.7122 },
  { name: 'Cosa', zone: 'Matoto', lat: 9.6010, lng: -13.6310 },
  { name: 'Almamya', zone: 'Ratoma', lat: 9.5780, lng: -13.6450 },
  { name: 'Belle Vue', zone: 'Dixinn', lat: 9.5430, lng: -13.6920 },
  { name: 'Taady', zone: 'Ratoma', lat: 9.5620, lng: -13.6350 },
  { name: 'Hamdallaye', zone: 'Matam', lat: 9.5200, lng: -13.6700 },
]

interface DemoCarpool {
  id: string
  driverName: string
  driverRating: number
  driverInitials: string
  driverVehicle: string
  pickupAddress: string
  pickupZone: string
  dropoffAddress: string
  dropoffZone: string
  availableSeats: number
  totalSeats: number
  perSeatFare: number
  departureTime: string
  createdAt: string
}

const DEMO_CARPOOLS: DemoCarpool[] = [
  {
    id: 'cp-1',
    driverName: 'Ibrahima Soumah',
    driverRating: 4.8,
    driverInitials: 'IS',
    driverVehicle: 'Toyota Corolla',
    pickupAddress: 'Centre-ville',
    pickupZone: 'Kaloum',
    dropoffAddress: 'Aéroport Gbessia',
    dropoffZone: 'Matoto',
    availableSeats: 2,
    totalSeats: 4,
    perSeatFare: 3450,
    departureTime: '08:30',
    createdAt: '2025-01-15T07:00:00Z',
  },
  {
    id: 'cp-2',
    driverName: 'Fatoumata Bah',
    driverRating: 4.9,
    driverInitials: 'FB',
    driverVehicle: 'Hyundai Accent',
    pickupAddress: 'Marché Madina',
    pickupZone: 'Matam',
    dropoffAddress: 'Kipé Résidentiel',
    dropoffZone: 'Dixinn',
    availableSeats: 1,
    totalSeats: 3,
    perSeatFare: 2280,
    departureTime: '09:00',
    createdAt: '2025-01-15T08:15:00Z',
  },
  {
    id: 'cp-3',
    driverName: 'Sékou Condé',
    driverRating: 4.6,
    driverInitials: 'SC',
    driverVehicle: 'Nissan Sunny',
    pickupAddress: 'Almamya',
    pickupZone: 'Ratoma',
    dropoffAddress: 'Centre-ville',
    dropoffZone: 'Kaloum',
    availableSeats: 3,
    totalSeats: 4,
    perSeatFare: 2700,
    departureTime: '07:45',
    createdAt: '2025-01-15T06:30:00Z',
  },
  {
    id: 'cp-4',
    driverName: 'Aminata Diallo',
    driverRating: 4.7,
    driverInitials: 'AD',
    driverVehicle: 'Kia Rio',
    pickupAddress: 'Cosa',
    pickupZone: 'Matoto',
    dropoffAddress: 'Hôtel Riviera',
    dropoffZone: 'Kaloum',
    availableSeats: 2,
    totalSeats: 3,
    perSeatFare: 3600,
    departureTime: '10:15',
    createdAt: '2025-01-15T09:00:00Z',
  },
  {
    id: 'cp-5',
    driverName: 'Moussa Keïta',
    driverRating: 4.5,
    driverInitials: 'MK',
    driverVehicle: 'Honda Civic',
    pickupAddress: 'Belle Vue',
    pickupZone: 'Dixinn',
    dropoffAddress: 'Taady',
    dropoffZone: 'Ratoma',
    availableSeats: 1,
    totalSeats: 2,
    perSeatFare: 2400,
    departureTime: '12:00',
    createdAt: '2025-01-15T11:00:00Z',
  },
]

interface MyCarpool {
  id: string
  pickupAddress: string
  pickupZone: string
  dropoffAddress: string
  dropoffZone: string
  availableSeats: number
  perSeatFare: number
  departureTime: string
  status: 'pending' | 'accepted' | 'completed'
  bookings: number
}

const DEMO_MY_CARPOOLS: MyCarpool[] = [
  {
    id: 'my-cp-1',
    pickupAddress: 'Centre-ville',
    pickupZone: 'Kaloum',
    dropoffAddress: 'Aéroport Gbessia',
    dropoffZone: 'Matoto',
    availableSeats: 3,
    perSeatFare: 3450,
    departureTime: 'Demain 08:00',
    status: 'pending',
    bookings: 1,
  },
  {
    id: 'my-cp-2',
    pickupAddress: 'Hamdallaye',
    pickupZone: 'Matam',
    dropoffAddress: 'Kipé Résidentiel',
    dropoffZone: 'Dixinn',
    availableSeats: 0,
    perSeatFare: 2280,
    departureTime: 'Hier 09:30',
    status: 'completed',
    bookings: 3,
  },
]

// ─── Stats Calculation ──────────────────────────────────────────────────────

const CARPOOL_STATS = {
  coursesPartagees: 12,
  co2Economise: 45.8, // kg CO2
  argentEconomise: 85000, // GNF
}

// ─── Sub-components ─────────────────────────────────────────────────────────

function CarpoolCard({ carpool, onReserve }: { carpool: DemoCarpool; onReserve: (id: string) => void }) {
  const seatPercentage = ((carpool.totalSeats - carpool.availableSeats) / carpool.totalSeats) * 100

  return (
    <Card className="mova-card-hover border-border/50 overflow-hidden">
      <CardContent className="p-4">
        {/* Driver info row */}
        <div className="flex items-center gap-3 mb-3">
          <Avatar className="h-10 w-10 border-2 border-emerald-500/30">
            <AvatarFallback className="bg-emerald-100 text-emerald-700 text-sm font-semibold">
              {carpool.driverInitials}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-sm truncate">{carpool.driverName}</span>
              <div className="flex items-center gap-0.5">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                <span className="text-xs text-amber-600 font-medium">{carpool.driverRating}</span>
              </div>
            </div>
            <span className="text-xs text-muted-foreground">{carpool.driverVehicle}</span>
          </div>
          <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 text-xs shrink-0">
            {formatGNF(carpool.perSeatFare)}/place
          </Badge>
        </div>

        {/* Route */}
        <div className="flex gap-2 items-start mb-3">
          <div className="flex flex-col items-center gap-0.5 pt-1">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
            <div className="w-0.5 h-6 bg-gradient-to-b from-emerald-500 to-amber-400" />
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500" />
          </div>
          <div className="flex-1 space-y-2">
            <div>
              <p className="text-sm font-medium">{carpool.pickupAddress}</p>
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">{carpool.pickupZone}</Badge>
            </div>
            <div>
              <p className="text-sm font-medium">{carpool.dropoffAddress}</p>
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">{carpool.dropoffZone}</Badge>
            </div>
          </div>
        </div>

        {/* Bottom row: seats, departure, action */}
        <div className="flex items-center justify-between pt-2 border-t border-border/50">
          <div className="flex items-center gap-3">
            {/* Seats indicator */}
            <div className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-muted-foreground" />
              <div className="flex gap-0.5">
                {Array.from({ length: carpool.totalSeats }).map((_, i) => (
                  <div
                    key={i}
                    className={`w-2 h-2 rounded-full ${
                      i < carpool.totalSeats - carpool.availableSeats
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs text-muted-foreground">
                {carpool.availableSeats}/{carpool.totalSeats} restantes
              </span>
            </div>
          </div>

          {/* Departure time */}
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="w-3 h-3" />
            <span>{carpool.departureTime}</span>
          </div>

          {/* Reserve button */}
          <Button
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-700 text-white h-8 px-3 text-xs"
            onClick={() => onReserve(carpool.id)}
          >
            Réserver
          </Button>
        </div>

        {/* Seat fill progress */}
        <div className="mt-2">
          <div className="h-1 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-400 to-amber-400 rounded-full transition-all duration-500"
              style={{ width: `${seatPercentage}%` }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function MyCarpoolCard({ carpool }: { carpool: MyCarpool }) {
  const statusConfig: Record<string, { label: string; className: string }> = {
    pending: { label: 'En attente', className: 'bg-amber-100 text-amber-700' },
    accepted: { label: 'Confirmé', className: 'bg-emerald-100 text-emerald-700' },
    completed: { label: 'Terminé', className: 'bg-gray-100 text-gray-600' },
  }
  const status = statusConfig[carpool.status]

  return (
    <Card className="border-border/50 overflow-hidden">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2">
            <Car className="w-4 h-4 text-emerald-600" />
            <Badge variant="secondary" className={status.className}>
              {status.label}
            </Badge>
          </div>
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {carpool.departureTime}
          </span>
        </div>

        <div className="flex gap-2 items-start mb-3">
          <div className="flex flex-col items-center gap-0.5 pt-1">
            <div className="w-2 h-2 rounded-full bg-emerald-500" />
            <div className="w-0.5 h-5 bg-gradient-to-b from-emerald-500 to-amber-400" />
            <div className="w-2 h-2 rounded-full bg-amber-500" />
          </div>
          <div className="flex-1 space-y-1.5">
            <div>
              <p className="text-sm font-medium">{carpool.pickupAddress}</p>
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">{carpool.pickupZone}</Badge>
            </div>
            <div>
              <p className="text-sm font-medium">{carpool.dropoffAddress}</p>
              <Badge variant="outline" className="text-[10px] px-1.5 py-0">{carpool.dropoffZone}</Badge>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-border/50">
          <div className="flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">
              {carpool.bookings} réservation{carpool.bookings > 1 ? 's' : ''} · {carpool.availableSeats} place{carpool.availableSeats !== 1 ? 's' : ''} restante{carpool.availableSeats !== 1 ? 's' : ''}
            </span>
          </div>
          <span className="text-sm font-semibold text-emerald-600">
            {formatGNF(carpool.perSeatFare)}/place
          </span>
        </div>
      </CardContent>
    </Card>
  )
}

function StatsCard({
  icon: Icon,
  label,
  value,
  iconColor,
  bgColor,
}: {
  icon: React.ElementType
  label: string
  value: string
  iconColor: string
  bgColor: string
}) {
  return (
    <Card className="border-border/50">
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl ${bgColor} flex items-center justify-center shrink-0`}>
          <Icon className={`w-5 h-5 ${iconColor}`} />
        </div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground truncate">{label}</p>
          <p className="text-base font-bold truncate">{value}</p>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Publish Form ───────────────────────────────────────────────────────────

function PublishForm({
  onClose,
  onPublish,
}: {
  onClose: () => void
  onPublish: (data: {
    pickup: string
    pickupZone: string
    pickupLat: number
    pickupLng: number
    dropoff: string
    dropoffZone: string
    dropoffLat: number
    dropoffLng: number
    seats: number
    departureTime: string
  }) => void
}) {
  const [pickup, setPickup] = useState('')
  const [dropoff, setDropoff] = useState('')
  const [seats, setSeats] = useState('3')
  const [departureTime, setDepartureTime] = useState('')
  const [notes, setNotes] = useState('')

  const handlePublish = useCallback(() => {
    if (!pickup || !dropoff) {
      toast.error('Veuillez remplir les adresses de départ et d\'arrivée')
      return
    }
    if (!departureTime) {
      toast.error('Veuillez indiquer l\'heure de départ')
      return
    }

    const pickupLoc = CONAKRY_LOCATIONS.find((l) => l.name === pickup)
    const dropoffLoc = CONAKRY_LOCATIONS.find((l) => l.name === dropoff)

    onPublish({
      pickup,
      pickupZone: pickupLoc?.zone || 'Kaloum',
      pickupLat: pickupLoc?.lat || 9.5092,
      pickupLng: pickupLoc?.lng || -13.7122,
      dropoff,
      dropoffZone: dropoffLoc?.zone || 'Matoto',
      dropoffLat: dropoffLoc?.lat || 9.6412,
      dropoffLng: dropoffLoc?.lng || -13.5784,
      seats: parseInt(seats, 10),
      departureTime,
    })
  }, [pickup, dropoff, seats, departureTime, onPublish])

  const availablePickups = CONAKRY_LOCATIONS.filter((l) => l.name !== dropoff)
  const availableDropoffs = CONAKRY_LOCATIONS.filter((l) => l.name !== pickup)

  return (
    <Card className="border-emerald-200 overflow-hidden">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-base flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-600" />
            Publier un trajet
          </h3>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onClose}>
            <X className="w-4 h-4" />
          </Button>
        </div>

        {/* Pickup */}
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Point de départ</Label>
          <Select value={pickup} onValueChange={setPickup}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Choisir le départ" />
            </SelectTrigger>
            <SelectContent>
              {availablePickups.map((loc) => (
                <SelectItem key={loc.name} value={loc.name}>
                  <span className="flex items-center gap-2">
                    <span>{loc.name}</span>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 ml-auto">
                      {loc.zone}
                    </Badge>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Dropoff */}
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Destination</Label>
          <Select value={dropoff} onValueChange={setDropoff}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Choisir la destination" />
            </SelectTrigger>
            <SelectContent>
              {availableDropoffs.map((loc) => (
                <SelectItem key={loc.name} value={loc.name}>
                  <span className="flex items-center gap-2">
                    <span>{loc.name}</span>
                    <Badge variant="outline" className="text-[10px] px-1.5 py-0 ml-auto">
                      {loc.zone}
                    </Badge>
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Seats and departure time */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Places disponibles</Label>
            <Select value={seats} onValueChange={setSeats}>
              <SelectTrigger className="w-full">
                <Users className="w-4 h-4 mr-2 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[1, 2, 3, 4].map((n) => (
                  <SelectItem key={n} value={String(n)}>
                    {n} place{n > 1 ? 's' : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Heure de départ</Label>
            <Input
              type="time"
              value={departureTime}
              onChange={(e) => setDepartureTime(e.target.value)}
              className="w-full"
            />
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-1.5">
          <Label className="text-xs font-medium">Notes (optionnel)</Label>
          <Input
            placeholder="Ex: Départ ponctuel, pas de bagages volumineux..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full"
          />
        </div>

        {/* Publish button */}
        <Button
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-11"
          onClick={handlePublish}
        >
          <Plus className="w-4 h-4 mr-2" />
          Publier le trajet
        </Button>
      </CardContent>
    </Card>
  )
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function CarpoolView() {
  const { goBack, setView, user } = useAppStore()
  const [mounted, setMounted] = useState(false)
  const [activeTab, setActiveTab] = useState('search')
  const [showPublishForm, setShowPublishForm] = useState(false)

  // Search state
  const [searchPickup, setSearchPickup] = useState('')
  const [searchDropoff, setSearchDropoff] = useState('')
  const [searchSeats, setSearchSeats] = useState('1')

  // My carpools state
  const [myCarpools, setMyCarpools] = useState<MyCarpool[]>(DEMO_MY_CARPOOLS)

  // Available carpools
  const [carpools] = useState<DemoCarpool[]>(DEMO_CARPOOLS)

  // Hydration
  useState(() => {
    queueMicrotask(() => setMounted(true))
  })

  // Filter carpools by search criteria
  const filteredCarpools = carpools.filter((cp) => {
    if (searchPickup && !cp.pickupAddress.toLowerCase().includes(searchPickup.toLowerCase())) return false
    if (searchDropoff && !cp.dropoffAddress.toLowerCase().includes(searchDropoff.toLowerCase())) return false
    if (searchSeats && cp.availableSeats < parseInt(searchSeats, 10)) return false
    return true
  })

  // Handle reservation
  const handleReserve = useCallback((id: string) => {
    const carpool = carpools.find((cp) => cp.id === id)
    if (carpool) {
      toast.success(`Réservation confirmée ! ${formatGNF(carpool.perSeatFare)} pour une place vers ${carpool.dropoffAddress}`)
    }
  }, [carpools])

  // Handle publish
  const handlePublish = useCallback((data: {
    pickup: string
    pickupZone: string
    dropoff: string
    dropoffZone: string
    seats: number
    departureTime: string
  }) => {
    // Simulate fare calculation
    const zones: Record<string, Record<string, number>> = {
      Kaloum: { Kaloum: 2, Dixinn: 5, Matam: 8, Ratoma: 10, Matoto: 15 },
      Dixinn: { Kaloum: 5, Dixinn: 2, Matam: 4, Ratoma: 7, Matoto: 12 },
      Matam: { Kaloum: 8, Dixinn: 4, Matam: 2, Ratoma: 5, Matoto: 9 },
      Ratoma: { Kaloum: 10, Dixinn: 7, Matam: 5, Ratoma: 2, Matoto: 6 },
      Matoto: { Kaloum: 15, Dixinn: 12, Matam: 9, Ratoma: 6, Matoto: 2 },
    }
    const distance = zones[data.pickupZone]?.[data.dropoffZone] ?? 8
    const standardFare = Math.round(3000 + distance * 800)
    const perSeatFare = Math.round((standardFare / Math.max(data.seats, 1)) * 1.2)

    const newCarpool: MyCarpool = {
      id: `my-cp-${Date.now()}`,
      pickupAddress: data.pickup,
      pickupZone: data.pickupZone,
      dropoffAddress: data.dropoff,
      dropoffZone: data.dropoffZone,
      availableSeats: data.seats,
      perSeatFare,
      departureTime: `Demain ${data.departureTime}`,
      status: 'pending',
      bookings: 0,
    }

    setMyCarpools((prev) => [newCarpool, ...prev])
    setShowPublishForm(false)
    setActiveTab('my')
    toast.success(`Trajet publié ! Prix par place: ${formatGNF(perSeatFare)}`)
  }, [])

  // Handle cancel carpool
  const handleCancelCarpool = useCallback((id: string) => {
    setMyCarpools((prev) => prev.filter((cp) => cp.id !== id))
    toast.success('Trajet annulé avec succès')
  }, [])

  if (!mounted) return null

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 mova-glass border-b border-border/50">
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0"
            onClick={goBack}
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1 flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" />
            <h1 className="text-lg font-bold">Covoiturage</h1>
          </div>
          <Button
            size="sm"
            className="bg-emerald-600 hover:bg-emerald-700 text-white h-8 px-3 text-xs"
            onClick={() => {
              setShowPublishForm(true)
              setActiveTab('search')
            }}
          >
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Publier
          </Button>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 pb-24">
        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
          <TabsList className="w-full grid grid-cols-3 h-10 bg-muted/50">
            <TabsTrigger value="search" className="text-xs">
              <Search className="w-3.5 h-3.5 mr-1" />
              Rechercher
            </TabsTrigger>
            <TabsTrigger value="my" className="text-xs">
              <Car className="w-3.5 h-3.5 mr-1" />
              Mes trajets
            </TabsTrigger>
            <TabsTrigger value="stats" className="text-xs">
              <TrendingDown className="w-3.5 h-3.5 mr-1" />
              Statistiques
            </TabsTrigger>
          </TabsList>

          {/* ─── Tab: Search ─────────────────────────────────────────────── */}
          <TabsContent value="search" className="mt-4 space-y-4">
            {/* Publish form (conditional) */}
            {showPublishForm && (
              <PublishForm
                onClose={() => setShowPublishForm(false)}
                onPublish={handlePublish}
              />
            )}

            {/* Search form */}
            <Card className="border-emerald-200/50 overflow-hidden">
              <CardContent className="p-4 space-y-3">
                <h3 className="font-semibold text-sm flex items-center gap-2">
                  <Search className="w-4 h-4 text-emerald-600" />
                  Rechercher un covoiturage
                </h3>

                {/* Pickup */}
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Départ</Label>
                  <Select value={searchPickup} onValueChange={setSearchPickup}>
                    <SelectTrigger className="w-full h-10">
                      <MapPin className="w-4 h-4 mr-2 text-emerald-500" />
                      <SelectValue placeholder="Choisir le départ" />
                    </SelectTrigger>
                    <SelectContent>
                      {CONAKRY_LOCATIONS.map((loc) => (
                        <SelectItem key={loc.name} value={loc.name}>
                          {loc.name} — {loc.zone}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Dropoff */}
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Destination</Label>
                  <Select value={searchDropoff} onValueChange={setSearchDropoff}>
                    <SelectTrigger className="w-full h-10">
                      <MapPin className="w-4 h-4 mr-2 text-amber-500" />
                      <SelectValue placeholder="Choisir la destination" />
                    </SelectTrigger>
                    <SelectContent>
                      {CONAKRY_LOCATIONS.map((loc) => (
                        <SelectItem key={loc.name} value={loc.name}>
                          {loc.name} — {loc.zone}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Seats selector */}
                <div className="space-y-1">
                  <Label className="text-xs text-muted-foreground">Nombre de places</Label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4].map((n) => (
                      <Button
                        key={n}
                        variant={searchSeats === String(n) ? 'default' : 'outline'}
                        size="sm"
                        className={`flex-1 h-9 text-sm ${
                          searchSeats === String(n)
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : ''
                        }`}
                        onClick={() => setSearchSeats(String(n))}
                      >
                        <Users className="w-3.5 h-3.5 mr-1" />
                        {n}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Search button */}
                <Button
                  className="w-full h-10 bg-emerald-600 hover:bg-emerald-700 text-white"
                  onClick={() => {
                    if (!searchPickup || !searchDropoff) {
                      toast.error('Veuillez choisir un départ et une destination')
                      return
                    }
                    toast.success(`${filteredCarpools.length} covoiturage${filteredCarpools.length !== 1 ? 's' : ''} trouvé${filteredCarpools.length !== 1 ? 's' : ''}`)
                  }}
                >
                  <Search className="w-4 h-4 mr-2" />
                  Rechercher
                </Button>
              </CardContent>
            </Card>

            {/* Results */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <p className="text-sm font-medium text-muted-foreground">
                  {filteredCarpools.length} trajet{filteredCarpools.length !== 1 ? 's' : ''} disponible{filteredCarpools.length !== 1 ? 's' : ''}
                </p>
              </div>

              {filteredCarpools.length === 0 ? (
                <Card className="border-dashed">
                  <CardContent className="p-8 text-center">
                    <Users className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                    <p className="text-sm text-muted-foreground">Aucun covoiturage disponible</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Essayez d&apos;autres critères ou publiez votre propre trajet
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3 max-h-[600px] overflow-y-auto mova-scrollbar pr-1">
                  {filteredCarpools.map((cp) => (
                    <CarpoolCard key={cp.id} carpool={cp} onReserve={handleReserve} />
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* ─── Tab: My Carpools ───────────────────────────────────────── */}
          <TabsContent value="my" className="mt-4 space-y-4">
            {/* Publish CTA */}
            <Card className="border-emerald-200/50 overflow-hidden mova-gradient">
              <CardContent className="p-5 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-white">Publier un trajet</h3>
                  <p className="text-sm text-emerald-100 mt-0.5">
                    Partagez votre trajet et économisez
                  </p>
                </div>
                <Button
                  className="bg-white text-emerald-700 hover:bg-emerald-50 h-10 px-4"
                  onClick={() => {
                    setShowPublishForm(true)
                    setActiveTab('search')
                  }}
                >
                  <Plus className="w-4 h-4 mr-1.5" />
                  Publier
                </Button>
              </CardContent>
            </Card>

            {/* My carpools list */}
            <div className="space-y-1.5">
              <p className="text-sm font-medium text-muted-foreground px-1">
                Mes trajets publiés ({myCarpools.length})
              </p>

              {myCarpools.length === 0 ? (
                <Card className="border-dashed">
                  <CardContent className="p-8 text-center">
                    <Car className="w-12 h-12 mx-auto text-muted-foreground/30 mb-3" />
                    <p className="text-sm text-muted-foreground">Aucun trajet publié</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Publiez votre premier trajet de covoiturage
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {myCarpools.map((cp) => (
                    <div key={cp.id} className="space-y-2">
                      <MyCarpoolCard carpool={cp} />
                      {cp.status === 'pending' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="w-full text-red-500 hover:text-red-600 hover:bg-red-50 text-xs h-8"
                          onClick={() => handleCancelCarpool(cp.id)}
                        >
                          <X className="w-3.5 h-3.5 mr-1.5" />
                          Annuler ce trajet
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* How carpooling works */}
            <Card className="border-border/50 overflow-hidden">
              <CardContent className="p-4 space-y-3">
                <h4 className="font-semibold text-sm">Comment ça marche ?</h4>
                <div className="space-y-2.5">
                  {[
                    { step: '1', text: 'Publiez votre trajet avec vos horaires et le nombre de places' },
                    { step: '2', text: 'Les passagers réservent une place à un prix partagé' },
                    { step: '3', text: 'Recevez vos passagers et économisez sur le trajet' },
                  ].map((item) => (
                    <div key={item.step} className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mt-0.5">
                        <span className="text-xs font-bold text-emerald-700">{item.step}</span>
                      </div>
                      <p className="text-xs text-muted-foreground leading-relaxed">{item.text}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ─── Tab: Stats ─────────────────────────────────────────────── */}
          <TabsContent value="stats" className="mt-4 space-y-4">
            {/* Eco impact banner */}
            <Card className="border-emerald-200/50 overflow-hidden mova-gradient">
              <CardContent className="p-5 text-center">
                <Leaf className="w-10 h-10 mx-auto text-white/90 mb-2" />
                <h3 className="text-lg font-bold text-white">Votre impact écologique</h3>
                <p className="text-sm text-emerald-100 mt-1">
                  Le covoiturage réduit les émissions de CO2 et la congestion à Conakry
                </p>
              </CardContent>
            </Card>

            {/* Stats grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <StatsCard
                icon={Car}
                label="Courses partagées"
                value={String(CARPOOL_STATS.coursesPartagees)}
                iconColor="text-emerald-600"
                bgColor="bg-emerald-100"
              />
              <StatsCard
                icon={Leaf}
                label="CO₂ économisé"
                value={`${CARPOOL_STATS.co2Economise} kg`}
                iconColor="text-emerald-600"
                bgColor="bg-emerald-100"
              />
              <StatsCard
                icon={Wallet}
                label="Argent économisé"
                value={formatGNF(CARPOOL_STATS.argentEconomise)}
                iconColor="text-amber-600"
                bgColor="bg-amber-100"
              />
            </div>

            {/* CO2 comparison */}
            <Card className="border-border/50 overflow-hidden">
              <CardContent className="p-4 space-y-3">
                <h4 className="font-semibold text-sm flex items-center gap-2">
                  <Leaf className="w-4 h-4 text-emerald-600" />
                  Équivalences CO₂
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'Arbres plantés', value: '~2 arbres', icon: '🌳' },
                    { label: 'Km en voiture évités', value: '~340 km', icon: '🚗' },
                    { label: 'Sacoches plastiques', value: '~910 sacoches', icon: '🛍️' },
                    { label: 'Heures de streaming', value: '~1 800h', icon: '📺' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl bg-muted/50 p-3 text-center space-y-1"
                    >
                      <span className="text-xl">{item.icon}</span>
                      <p className="text-sm font-semibold">{item.value}</p>
                      <p className="text-[10px] text-muted-foreground">{item.label}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Monthly trend */}
            <Card className="border-border/50 overflow-hidden">
              <CardContent className="p-4 space-y-3">
                <h4 className="font-semibold text-sm flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-emerald-600" />
                  Tendance mensuelle
                </h4>
                <div className="space-y-2">
                  {[
                    { month: 'Jan', rides: 3, savings: 22000 },
                    { month: 'Fév', rides: 2, savings: 15000 },
                    { month: 'Mar', rides: 4, savings: 31000 },
                    { month: 'Avr', rides: 3, savings: 17000 },
                  ].map((item) => {
                    const maxRides = 4
                    const widthPercent = (item.rides / maxRides) * 100
                    return (
                      <div key={item.month} className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground w-8">{item.month}</span>
                        <div className="flex-1 h-6 bg-muted rounded-md overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500 rounded-md flex items-center px-2 transition-all duration-500"
                            style={{ width: `${widthPercent}%` }}
                          >
                            <span className="text-[10px] text-white font-medium">
                              {item.rides} trajets
                            </span>
                          </div>
                        </div>
                        <span className="text-xs font-medium text-emerald-600 w-20 text-right">
                          {formatGNF(item.savings)}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Tips */}
            <Card className="border-border/50 overflow-hidden">
              <CardContent className="p-4 space-y-3">
                <h4 className="font-semibold text-sm flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-amber-500" />
                  Astuces d&apos;économie
                </h4>
                <div className="space-y-2">
                  {[
                    'Publiez vos trajets réguliers pour maximiser les réservations',
                    'Réservez tôt : les prix augmentent à mesure que les places se remplissent',
                    'Les trajets domicile-travail sont les plus populaires aux heures de pointe',
                    'Partagez votre code parrainage pour gagner des réductions',
                  ].map((tip, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <ChevronRight className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <p className="text-xs text-muted-foreground leading-relaxed">{tip}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
