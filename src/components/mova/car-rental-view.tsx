'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppStore } from '@/lib/mova/store'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  ArrowLeft, Car, Crown, Truck, Users, Search, Calendar,
  MapPin, Fuel, UsersRound, Settings2, SlidersHorizontal,
  ChevronRight, CheckCircle2, Shield, CreditCard, Sparkles,
  X,
} from 'lucide-react'

// ── Types ──────────────────────────────────────────────────

interface Vehicle {
  id: string
  name: string
  type: string
  pricePerDay: number
  seats: number
  transmission: string
  icon: React.ReactNode
  color: string
  bgColor: string
  badge: string
  badgeColor: string
}

// ── Constants ──────────────────────────────────────────────

const VEHICLES: Vehicle[] = [
  {
    id: 'eco',
    name: 'Économique',
    type: 'economique',
    pricePerDay: 5000,
    seats: 4,
    transmission: 'Manuelle',
    icon: <Car className="h-12 w-12" />,
    color: 'text-emerald-300 dark:text-emerald-600',
    bgColor: 'from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-800/20',
    badge: 'Populaire',
    badgeColor: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
  },
  {
    id: 'berline',
    name: 'Berline',
    type: 'berline',
    pricePerDay: 15000,
    seats: 5,
    transmission: 'Automatique',
    icon: <Car className="h-12 w-12" />,
    color: 'text-blue-300 dark:text-blue-600',
    bgColor: 'from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20',
    badge: 'Confort',
    badgeColor: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400',
  },
  {
    id: 'suv',
    name: 'SUV',
    type: 'suv',
    pricePerDay: 25000,
    seats: 7,
    transmission: 'Automatique',
    icon: <Truck className="h-12 w-12" />,
    color: 'text-amber-300 dark:text-amber-600',
    bgColor: 'from-amber-50 to-amber-100 dark:from-amber-900/20 dark:to-amber-800/20',
    badge: 'Tout-terrain',
    badgeColor: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  },
  {
    id: 'premium',
    name: 'Premium',
    type: 'premium',
    pricePerDay: 50000,
    seats: 5,
    transmission: 'Automatique',
    icon: <Crown className="h-12 w-12" />,
    color: 'text-violet-300 dark:text-violet-600',
    bgColor: 'from-violet-50 to-violet-100 dark:from-violet-900/20 dark:to-violet-800/20',
    badge: 'Luxe',
    badgeColor: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-400',
  },
  {
    id: 'utilitaire',
    name: 'Utilitaire',
    type: 'utilitaire',
    pricePerDay: 20000,
    seats: 3,
    transmission: 'Manuelle',
    icon: <Truck className="h-12 w-12" />,
    color: 'text-orange-300 dark:text-orange-600',
    bgColor: 'from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20',
    badge: 'Chargement',
    badgeColor: 'bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400',
  },
  {
    id: 'van',
    name: 'Van / Minibus',
    type: 'van',
    pricePerDay: 35000,
    seats: 15,
    transmission: 'Manuelle',
    icon: <Users className="h-12 w-12" />,
    color: 'text-teal-300 dark:text-teal-600',
    bgColor: 'from-teal-50 to-teal-100 dark:from-teal-900/20 dark:to-teal-800/20',
    badge: 'Groupe',
    badgeColor: 'bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-400',
  },
]

const CONAKRY_LOCATIONS = [
  'Aéroport Gbessia',
  'Kaloum - Centre-ville',
  'Dixinn - Belle Vue',
  'Matam - Marché Madina',
  'Ratoma - Kipé',
  'Matoto - Hamdallaye',
  'Ratoma - Lambanyi',
  'Matoto - Cimenterie',
]

const PRICE_RANGES = [
  { value: 'all', label: 'Tous les prix' },
  { value: '0-10000', label: '< 10 000 GNF' },
  { value: '10000-25000', label: '10 000 - 25 000 GNF' },
  { value: '25000-50000', label: '25 000 - 50 000 GNF' },
  { value: '50000+', label: '> 50 000 GNF' },
]

const VEHICLE_TYPES = [
  { value: 'all', label: 'Tous les types' },
  { value: 'economique', label: 'Économique' },
  { value: 'berline', label: 'Berline' },
  { value: 'suv', label: 'SUV' },
  { value: 'premium', label: 'Premium' },
  { value: 'utilitaire', label: 'Utilitaire' },
  { value: 'van', label: 'Van / Minibus' },
]

const HOW_IT_WORKS = [
  { step: 1, title: 'Choisissez', description: 'Sélectionnez votre véhicule et vos dates', icon: <Search className="h-5 w-5" /> },
  { step: 2, title: 'Réservez', description: 'Confirmez votre réservation en ligne', icon: <Calendar className="h-5 w-5" /> },
  { step: 3, title: 'Payez', description: 'Paiement sécurisé via Mobile Money', icon: <CreditCard className="h-5 w-5" /> },
  { step: 4, title: 'Roulez', description: 'Récupérez votre véhicule et prenez la route', icon: <Car className="h-5 w-5" /> },
]

// ── Helpers ────────────────────────────────────────────────

function formatGNF(amount: number): string {
  return new Intl.NumberFormat('fr-FR').format(amount) + ' GNF'
}

// ── Main Component ─────────────────────────────────────────

export default function CarRentalView() {
  const { goBack } = useAppStore()

  // Search state
  const [pickupLocation, setPickupLocation] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [vehicleTypeFilter, setVehicleTypeFilter] = useState('all')
  const [priceRange, setPriceRange] = useState('all')
  const [showFilters, setShowFilters] = useState(false)

  const filteredVehicles = useMemo(() => {
    let result = [...VEHICLES]

    if (vehicleTypeFilter !== 'all') {
      result = result.filter(v => v.type === vehicleTypeFilter)
    }

    if (priceRange !== 'all') {
      switch (priceRange) {
        case '0-10000':
          result = result.filter(v => v.pricePerDay <= 10000)
          break
        case '10000-25000':
          result = result.filter(v => v.pricePerDay > 10000 && v.pricePerDay <= 25000)
          break
        case '25000-50000':
          result = result.filter(v => v.pricePerDay > 25000 && v.pricePerDay <= 50000)
          break
        case '50000+':
          result = result.filter(v => v.pricePerDay > 50000)
          break
      }
    }

    return result
  }, [vehicleTypeFilter, priceRange])

  function handleBook(vehicle: Vehicle) {
    if (!pickupLocation) {
      toast.error('Veuillez sélectionner un lieu de récupération')
      return
    }
    if (!startDate || !endDate) {
      toast.error('Veuillez sélectionner les dates de location')
      return
    }
    toast.info('Réservation bientôt disponible', {
      description: `${vehicle.name} - ${formatGNF(vehicle.pricePerDay)}/jour`,
    })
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
              <Car className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Location de Voiture</h1>
              <p className="text-xs text-muted-foreground">Explorez Conakry en voiture</p>
            </div>
          </div>
        </div>
      </header>

      <ScrollArea className="h-[calc(100vh-64px)]">
        <div className="max-w-4xl mx-auto px-4 py-4 space-y-5 pb-24">
          {/* ── Search Section ── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card>
              <CardContent className="p-4 space-y-3">
                <h2 className="text-sm font-semibold flex items-center gap-2">
                  <Search className="h-4 w-4 text-emerald-600" />
                  Rechercher un véhicule
                </h2>

                <div className="space-y-2">
                  <Label className="text-xs font-medium flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-emerald-600" />
                    Lieu de récupération
                  </Label>
                  <Select value={pickupLocation} onValueChange={setPickupLocation}>
                    <SelectTrigger className="h-10 rounded-xl">
                      <SelectValue placeholder="Choisir un lieu" />
                    </SelectTrigger>
                    <SelectContent>
                      {CONAKRY_LOCATIONS.map((loc) => (
                        <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label className="text-xs font-medium flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-emerald-600" />
                      Date de début
                    </Label>
                    <Input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="h-10 rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-medium flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-emerald-600" />
                      Date de fin
                    </Label>
                    <Input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="h-10 rounded-xl"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* ── Filter Bar ── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className={`rounded-lg text-xs gap-1.5 ${showFilters ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300' : ''}`}
                onClick={() => setShowFilters(!showFilters)}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filtres
                {(vehicleTypeFilter !== 'all' || priceRange !== 'all') && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                )}
              </Button>
              <div className="flex-1" />
              <span className="text-xs text-muted-foreground">
                {filteredVehicles.length} véhicule{filteredVehicles.length > 1 ? 's' : ''}
              </span>
            </div>
          </motion.div>

          {/* ── Expanded Filters ── */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <Card className="p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Type de véhicule</Label>
                      <Select value={vehicleTypeFilter} onValueChange={setVehicleTypeFilter}>
                        <SelectTrigger className="h-9 text-xs rounded-lg">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {VEHICLE_TYPES.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value} className="text-xs">
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-medium">Tranche de prix</Label>
                      <Select value={priceRange} onValueChange={setPriceRange}>
                        <SelectTrigger className="h-9 text-xs rounded-lg">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {PRICE_RANGES.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value} className="text-xs">
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs rounded-lg"
                      onClick={() => {
                        setVehicleTypeFilter('all')
                        setPriceRange('all')
                        toast.success('Filtres réinitialisés')
                      }}
                    >
                      Réinitialiser
                    </Button>
                  </div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Vehicle Cards Grid ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredVehicles.map((vehicle, idx) => (
              <motion.div
                key={vehicle.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="overflow-hidden mova-card-hover group">
                  {/* Image placeholder */}
                  <div className={`relative bg-gradient-to-br ${vehicle.bgColor} flex items-center justify-center h-40 overflow-hidden`}>
                    {/* Dot pattern */}
                    <svg className="absolute inset-0 w-full h-full opacity-[0.06] pointer-events-none" xmlns="http://www.w3.org/2000/svg">
                      <defs>
                        <pattern id={`dots-${vehicle.id}`} x="0" y="0" width="16" height="16" patternUnits="userSpaceOnUse">
                          <circle cx="2" cy="2" r="1.2" fill="currentColor" />
                        </pattern>
                      </defs>
                      <rect width="100%" height="100%" fill={`url(#dots-${vehicle.id})`} className="text-gray-500" />
                    </svg>
                    <div className={`${vehicle.color} opacity-60 group-hover:scale-110 group-hover:opacity-80 transition-all duration-300 relative z-10`}>
                      {vehicle.icon}
                    </div>
                    {/* Badge */}
                    <Badge
                      className={`absolute top-3 right-3 text-[10px] font-bold border-0 ${vehicle.badgeColor}`}
                    >
                      {vehicle.badge}
                    </Badge>
                  </div>

                  <CardContent className="p-4 space-y-3">
                    {/* Name & Price */}
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-sm">{vehicle.name}</h3>
                        <p className="text-xs text-muted-foreground">{vehicle.transmission}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                          {formatGNF(vehicle.pricePerDay)}
                        </p>
                        <p className="text-[10px] text-muted-foreground">/jour</p>
                      </div>
                    </div>

                    <Separator />

                    {/* Specs */}
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <UsersRound className="h-3.5 w-3.5" />
                        <span>{vehicle.seats} places</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Settings2 className="h-3.5 w-3.5" />
                        <span>{vehicle.transmission}</span>
                      </div>
                    </div>

                    {/* Book button */}
                    <Button
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-sm mova-gradient"
                      onClick={() => handleBook(vehicle)}
                    >
                      <Sparkles className="h-4 w-4 mr-1.5" />
                      Réserver
                    </Button>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* ── No Results ── */}
          {filteredVehicles.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-16 text-center"
            >
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                <Car className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="font-semibold text-base mb-1">Aucun véhicule trouvé</h3>
              <p className="text-sm text-muted-foreground max-w-xs">
                Aucun véhicule ne correspond à vos critères. Modifiez vos filtres.
              </p>
            </motion.div>
          )}

          {/* ── How It Works ── */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="border-emerald-200 bg-gradient-to-br from-emerald-50/50 to-amber-50/30 dark:from-emerald-950/10 dark:to-amber-950/10">
              <CardContent className="p-5">
                <h2 className="text-base font-bold mb-4 flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-amber-500" />
                  Comment ça marche ?
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {HOW_IT_WORKS.map((item) => (
                    <div key={item.step} className="text-center space-y-2">
                      <div className="w-10 h-10 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                        {item.icon}
                      </div>
                      <div className="relative">
                        <span className="absolute -top-4 -right-1 text-[10px] font-bold text-emerald-500">
                          {item.step}
                        </span>
                        <p className="text-xs font-semibold">{item.title}</p>
                      </div>
                      <p className="text-[10px] text-muted-foreground leading-tight">{item.description}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* ── Trust Banner ── */}
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            <Card className="border-amber-200 bg-amber-50/30 dark:bg-amber-950/10">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Shield className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold">Location sécurisée avec MOVA</p>
                    <p className="text-xs text-muted-foreground">
                      Tous nos véhicules sont assurés, vérifiés et entretenus régulièrement. 
                      Assistance 24h/7j et paiement sécurisé via Mobile Money.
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
