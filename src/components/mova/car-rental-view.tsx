'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppStore } from '@/lib/mova/store'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Checkbox } from '@/components/ui/checkbox'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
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
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  ArrowLeft, Car, Crown, Truck, Users, Search, Calendar,
  MapPin, Fuel, UsersRound, Settings2, SlidersHorizontal,
  ChevronRight, ChevronLeft, CheckCircle2, Shield, CreditCard, Sparkles,
  Clock, Package, Navigation, Bike, Loader2, AlertCircle,
  CircleCheck, FileText, Phone, User, Star, History, RotateCcw,
} from 'lucide-react'

// ── Types ──────────────────────────────────────────────────

type BookingStep = 1 | 2 | 3 | 4 | 5

interface Vehicle {
  id: string
  name: string
  type: string
  pricePerDay: number
  seats: number
  transmission: string
  fuel: string
  icon: React.ReactNode
  gradient: string
  badge: string
  badgeColor: string
}

interface BookingFormData {
  vehicle: Vehicle | null
  startDate: string
  endDate: string
  startTime: string
  endTime: string
  pickupZone: string
  deliveryEnabled: boolean
  deliveryAddress: string
  driverName: string
  driverPhone: string
  licenseNumber: string
  gpsAddon: boolean
  acceptTerms: boolean
}

interface BookingRecord {
  id: string
  reference: string
  vehicleName: string
  startDate: string
  endDate: string
  totalAmount: number
  status: string
  createdAt: string
}

// ── Constants ──────────────────────────────────────────────

const VEHICLES: Vehicle[] = [
  {
    id: 'berline',
    name: 'Berline',
    type: 'berline',
    pricePerDay: 15000,
    seats: 5,
    transmission: 'Automatique',
    fuel: 'Essence',
    icon: <Car className="h-14 w-14" />,
    gradient: 'from-blue-500 via-blue-600 to-indigo-700',
    badge: 'Confort',
    badgeColor: 'bg-blue-500/20 text-blue-300',
  },
  {
    id: 'suv',
    name: 'SUV',
    type: 'suv',
    pricePerDay: 25000,
    seats: 7,
    transmission: 'Automatique',
    fuel: 'Diesel',
    icon: <Truck className="h-14 w-14" />,
    gradient: 'from-amber-500 via-orange-600 to-red-600',
    badge: 'Tout-terrain',
    badgeColor: 'bg-amber-500/20 text-amber-300',
  },
  {
    id: '4x4',
    name: '4x4',
    type: '4x4',
    pricePerDay: 35000,
    seats: 5,
    transmission: 'Automatique',
    fuel: 'Diesel',
    icon: <Navigation className="h-14 w-14" />,
    gradient: 'from-emerald-500 via-teal-600 to-cyan-700',
    badge: 'Aventure',
    badgeColor: 'bg-emerald-500/20 text-emerald-300',
  },
  {
    id: 'utilitaire',
    name: 'Utilitaire',
    type: 'utilitaire',
    pricePerDay: 20000,
    seats: 3,
    transmission: 'Manuelle',
    fuel: 'Diesel',
    icon: <Package className="h-14 w-14" />,
    gradient: 'from-orange-500 via-orange-600 to-yellow-600',
    badge: 'Chargement',
    badgeColor: 'bg-orange-500/20 text-orange-300',
  },
  {
    id: 'moto',
    name: 'Moto',
    type: 'moto',
    pricePerDay: 8000,
    seats: 2,
    transmission: 'Manuelle',
    fuel: 'Essence',
    icon: <Bike className="h-14 w-14" />,
    gradient: 'from-violet-500 via-purple-600 to-fuchsia-700',
    badge: 'Agile',
    badgeColor: 'bg-violet-500/20 text-violet-300',
  },
]

const CONAKRY_COMMUNES = [
  'Kaloum',
  'Dixinn',
  'Matam',
  'Ratoma',
  'Matoto',
]

const DELIVERY_FEE = 5000
const GPS_ADDON_PRICE = 3000

const STEP_LABELS: Record<BookingStep, string> = {
  1: 'Véhicule',
  2: 'Dates',
  3: 'Lieu',
  4: 'Informations',
  5: 'Confirmation',
}

const STEP_ICONS: Record<BookingStep, React.ReactNode> = {
  1: <Car className="h-4 w-4" />,
  2: <Calendar className="h-4 w-4" />,
  3: <MapPin className="h-4 w-4" />,
  4: <User className="h-4 w-4" />,
  5: <CheckCircle2 className="h-4 w-4" />,
}

// ── Helpers ────────────────────────────────────────────────

function formatGNF(amount: number): string {
  return new Intl.NumberFormat('fr-FR').format(amount) + ' GNF'
}

function generateReference(): string {
  const prefix = 'MOV-CR'
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `${prefix}-${timestamp}-${random}`
}

function calculateDays(startDate: string, endDate: string): number {
  if (!startDate || !endDate) return 0
  const start = new Date(startDate)
  const end = new Date(endDate)
  const diff = end.getTime() - start.getTime()
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24))
  return days > 0 ? days : 0
}

function formatDateFr(dateStr: string): string {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function getTodayStr(): string {
  const d = new Date()
  return d.toISOString().split('T')[0]
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr)
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}

// ── Sub-components ─────────────────────────────────────────

function StepIndicator({ currentStep }: { currentStep: BookingStep }) {
  const steps: BookingStep[] = [1, 2, 3, 4, 5]
  const progress = ((currentStep - 1) / 4) * 100

  return (
    <div className="space-y-3">
      <Progress value={progress} className="h-1.5 bg-muted" />
      <div className="flex items-center justify-between px-1">
        {steps.map((step) => {
          const isCompleted = step < currentStep
          const isCurrent = step === currentStep
          return (
            <div
              key={step}
              className={`flex flex-col items-center gap-1 transition-all ${
                isCurrent ? 'scale-110' : ''
              }`}
            >
              <motion.div
                animate={{
                  scale: isCurrent ? 1.1 : 1,
                  backgroundColor: isCompleted || isCurrent
                    ? 'rgb(16 185 129)'
                    : 'rgb(var(--muted))',
                }}
                className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                  isCompleted || isCurrent
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-500/20'
                    : 'bg-muted text-muted-foreground'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  STEP_ICONS[step]
                )}
              </motion.div>
              <span
                className={`text-[10px] font-medium hidden sm:block ${
                  isCurrent ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'
                }`}
              >
                {STEP_LABELS[step]}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function VehicleCard({
  vehicle,
  isSelected,
  onSelect,
}: {
  vehicle: Vehicle
  isSelected: boolean
  onSelect: () => void
}) {
  return (
    <motion.div whileTap={{ scale: 0.98 }}>
      <Card
        className={`overflow-hidden cursor-pointer transition-all duration-300 ${
          isSelected
            ? 'ring-2 ring-emerald-500 shadow-lg shadow-emerald-500/20'
            : 'hover:shadow-md'
        }`}
        onClick={onSelect}
      >
        {/* Gradient image placeholder */}
        <div
          className={`relative bg-gradient-to-br ${vehicle.gradient} flex items-center justify-center h-36 overflow-hidden`}
        >
          {/* Pattern overlay */}
          <svg
            className="absolute inset-0 w-full h-full opacity-10 pointer-events-none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id={`pat-${vehicle.id}`}
                x="0"
                y="0"
                width="20"
                height="20"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="2" cy="2" r="1" fill="white" />
              </pattern>
            </defs>
            <rect
              width="100%"
              height="100%"
              fill={`url(#pat-${vehicle.id})`}
            />
          </svg>

          {/* Vehicle icon */}
          <motion.div
            className="text-white/80 relative z-10"
            whileHover={{ scale: 1.1 }}
          >
            {vehicle.icon}
          </motion.div>

          {/* Badge */}
          <Badge
            className={`absolute top-3 right-3 text-[10px] font-bold border-0 ${vehicle.badgeColor}`}
          >
            {vehicle.badge}
          </Badge>

          {/* Selected check */}
          {isSelected && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="absolute top-3 left-3 w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center"
            >
              <CheckCircle2 className="h-4 w-4 text-white" />
            </motion.div>
          )}
        </div>

        <CardContent className="p-3 space-y-2">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-semibold text-sm">{vehicle.name}</h3>
              <p className="text-xs text-muted-foreground">
                {vehicle.transmission}
              </p>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                {formatGNF(vehicle.pricePerDay)}
              </p>
              <p className="text-[10px] text-muted-foreground">/jour</p>
            </div>
          </div>

          <Separator />

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <div className="flex items-center gap-1">
              <UsersRound className="h-3.5 w-3.5" />
              <span>{vehicle.seats} places</span>
            </div>
            <div className="flex items-center gap-1">
              <Fuel className="h-3.5 w-3.5" />
              <span>{vehicle.fuel}</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

function RentalSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-4 w-48" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i}>
            <Skeleton className="h-36 rounded-none" />
            <CardContent className="p-3 space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-px w-full" />
              <div className="flex justify-between">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-16" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

function MyRentalsSkeleton() {
  return (
    <div className="space-y-3">
      {[1, 2, 3].map((i) => (
        <Card key={i}>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-4 w-20" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}

// ── Main Component ─────────────────────────────────────────

export default function CarRentalView() {
  const { goBack, user } = useAppStore()

  // Step management
  const [currentStep, setCurrentStep] = useState<BookingStep>(1)
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward')

  // Booking form data
  const [formData, setFormData] = useState<BookingFormData>({
    vehicle: null,
    startDate: '',
    endDate: '',
    startTime: '08:00',
    endTime: '08:00',
    pickupZone: '',
    deliveryEnabled: false,
    deliveryAddress: '',
    driverName: user?.name || '',
    driverPhone: user?.phone?.replace('+224', '').trim() || '',
    licenseNumber: '',
    gpsAddon: false,
    acceptTerms: false,
  })

  // State
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [bookingSuccess, setBookingSuccess] = useState(false)
  const [bookingRef, setBookingRef] = useState('')
  const [rentals, setRentals] = useState<BookingRecord[]>([])
  const [isLoadingRentals, setIsLoadingRentals] = useState(true)
  const [showSuccessDialog, setShowSuccessDialog] = useState(false)
  const [showSection, setShowSection] = useState<'booking' | 'rentals'>('booking')

  // Computed values
  const rentalDays = useMemo(
    () => calculateDays(formData.startDate, formData.endDate),
    [formData.startDate, formData.endDate]
  )
  const subtotal = useMemo(
    () => (formData.vehicle ? formData.vehicle.pricePerDay * rentalDays : 0),
    [formData.vehicle, rentalDays]
  )
  const deliveryCost = formData.deliveryEnabled ? DELIVERY_FEE : 0
  const gpsCost = formData.gpsAddon ? GPS_ADDON_PRICE : 0
  const totalCost = subtotal + deliveryCost + gpsCost

  // Pre-fill user data from store
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        driverName: user.name || prev.driverName,
        driverPhone: user.phone?.replace('+224', '').trim() || prev.driverPhone,
      }))
    }
  }, [user])

  // Fetch past rentals on mount
  useEffect(() => {
    async function fetchRentals() {
      setIsLoadingRentals(true)
      try {
        const res = await fetch('/api/mova/bookings?type=car_rental')
        if (res.ok) {
          const data = await res.json()
          setRentals(
            (data.bookings || data || []).map((b: Record<string, unknown>) => ({
              id: b.id || '',
              reference: b.reference || b.id || '',
              vehicleName: ((b.notes as Record<string, unknown>)?.vehicleName as string) || (b.title as string) || 'Véhicule',
              startDate: b.startDate || b.created_at || '',
              endDate: b.endDate || '',
              totalAmount: b.totalAmount || b.amount || 0,
              status: b.status || 'confirmed',
              createdAt: b.created_at || b.createdAt || '',
            }))
          )
        }
      } catch {
        // Silently handle - show empty state
      } finally {
        setIsLoadingRentals(false)
      }
    }
    fetchRentals()
  }, [])

  // Navigation helpers
  const goToStep = useCallback(
    (step: BookingStep, dir: 'forward' | 'backward') => {
      setDirection(dir)
      setCurrentStep(step)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    []
  )

  function goNext() {
    if (currentStep < 5) {
      goToStep((currentStep + 1) as BookingStep, 'forward')
    }
  }

  function goPrev() {
    if (currentStep > 1) {
      goToStep((currentStep - 1) as BookingStep, 'backward')
    }
  }

  // Step validation
  function validateStep(step: BookingStep): boolean {
    switch (step) {
      case 1:
        if (!formData.vehicle) {
          toast.error('Veuillez sélectionner un véhicule')
          return false
        }
        return true
      case 2:
        if (!formData.startDate) {
          toast.error('Veuillez choisir une date de début')
          return false
        }
        if (!formData.endDate) {
          toast.error('Veuillez choisir une date de fin')
          return false
        }
        if (formData.endDate <= formData.startDate) {
          toast.error('La date de fin doit être après la date de début')
          return false
        }
        if (rentalDays > 30) {
          toast.error('La durée maximum est de 30 jours')
          return false
        }
        return true
      case 3:
        if (!formData.pickupZone) {
          toast.error('Veuillez choisir une commune de récupération')
          return false
        }
        if (formData.deliveryEnabled && !formData.deliveryAddress.trim()) {
          toast.error('Veuillez indiquer l\'adresse de livraison')
          return false
        }
        return true
      case 4:
        if (!formData.driverName.trim()) {
          toast.error('Veuillez indiquer le nom du conducteur')
          return false
        }
        if (!formData.driverPhone.trim() || formData.driverPhone.replace(/\s/g, '').length < 9) {
          toast.error('Veuillez indiquer un numéro de téléphone valide')
          return false
        }
        if (!formData.licenseNumber.trim()) {
          toast.error('Veuillez indiquer votre numéro de permis')
          return false
        }
        return true
      default:
        return true
    }
  }

  function handleNext() {
    if (validateStep(currentStep)) {
      goNext()
    }
  }

  // Submit booking
  async function handleSubmit() {
    if (!formData.acceptTerms) {
      toast.error('Veuillez accepter les conditions de location')
      return
    }
    if (!formData.vehicle) return

    setIsSubmitting(true)
    const ref = generateReference()

    try {
      const res = await fetch('/api/mova/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'car_rental',
          title: `Location ${formData.vehicle.name}`,
          notes: {
            vehicleId: formData.vehicle.id,
            vehicleName: formData.vehicle.name,
            vehicleType: formData.vehicle.type,
            startDate: formData.startDate,
            endDate: formData.endDate,
            startTime: formData.startTime,
            endTime: formData.endTime,
            pickupZone: formData.pickupZone,
            deliveryEnabled: formData.deliveryEnabled,
            deliveryAddress: formData.deliveryAddress,
            driverName: formData.driverName,
            driverPhone: formData.driverPhone,
            licenseNumber: formData.licenseNumber,
            gpsAddon: formData.gpsAddon,
            rentalDays,
            subtotal,
            deliveryCost,
            gpsCost,
            totalAmount: totalCost,
            reference: ref,
          },
          amount: totalCost,
        }),
      })

      if (!res.ok) {
        throw new Error('Erreur lors de la réservation')
      }

      setBookingRef(ref)
      setBookingSuccess(true)
      setShowSuccessDialog(true)
      toast.success('Réservation confirmée !')
    } catch (err) {
      toast.error('Erreur lors de la réservation', {
        description:
          err instanceof Error ? err.message : 'Veuillez réessayer',
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Reset form for new booking
  function resetBooking() {
    setShowSuccessDialog(false)
    setBookingSuccess(false)
    setBookingRef('')
    setCurrentStep(1)
    setFormData({
      vehicle: null,
      startDate: '',
      endDate: '',
      startTime: '08:00',
      endTime: '08:00',
      pickupZone: '',
      deliveryEnabled: false,
      deliveryAddress: '',
      driverName: user?.name || '',
      driverPhone: user?.phone?.replace('+224', '').trim() || '',
      licenseNumber: '',
      gpsAddon: false,
      acceptTerms: false,
    })
  }

  // Slide variants
  const slideVariants = {
    enter: (dir: 'forward' | 'backward') => ({
      x: dir === 'forward' ? 60 : -60,
      opacity: 0,
    }),
    center: { x: 0, opacity: 1 },
    exit: (dir: 'forward' | 'backward') => ({
      x: dir === 'forward' ? -60 : 60,
      opacity: 0,
    }),
  }

  return (
    <div className="min-h-screen bg-background">
      {/* ── Header ── */}
      <header className="sticky top-0 z-50 mova-glass border-b border-border/50">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full"
            onClick={goBack}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center">
              <Car className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Location de Voiture</h1>
              <p className="text-xs text-muted-foreground">
                Explorez Conakry en toute liberté
              </p>
            </div>
          </div>
        </div>
      </header>

      <ScrollArea className="h-[calc(100vh-64px)]">
        <div className="max-w-4xl mx-auto px-4 py-4 space-y-5 pb-24">
          {/* ── Section Toggle ── */}
          <div className="flex gap-2">
            <Button
              variant={showSection === 'booking' ? 'default' : 'outline'}
              size="sm"
              className={
                showSection === 'booking'
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-xs'
                  : 'text-xs'
              }
              onClick={() => setShowSection('booking')}
            >
              <Sparkles className="h-3.5 w-3.5 mr-1" />
              Nouvelle Réservation
            </Button>
            <Button
              variant={showSection === 'rentals' ? 'default' : 'outline'}
              size="sm"
              className={
                showSection === 'rentals'
                  ? 'bg-emerald-600 hover:bg-emerald-700 text-xs'
                  : 'text-xs'
              }
              onClick={() => setShowSection('rentals')}
            >
              <History className="h-3.5 w-3.5 mr-1" />
              Mes Locations
            </Button>
          </div>

          {/* ── Booking Section ── */}
          {showSection === 'booking' && !bookingSuccess && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              {/* Step Indicator */}
              <StepIndicator currentStep={currentStep} />

              {/* Step Content */}
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={currentStep}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.25, ease: 'easeInOut' }}
                >
                  {/* ── STEP 1: Vehicle Type Selection ── */}
                  {currentStep === 1 && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-base font-bold flex items-center gap-2">
                          <Car className="h-5 w-5 text-emerald-600" />
                          Choisissez votre véhicule
                        </h2>
                        <p className="text-xs text-muted-foreground mt-1">
                          Sélectionnez le type de véhicule adapté à vos besoins
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {VEHICLES.map((vehicle, idx) => (
                          <motion.div
                            key={vehicle.id}
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.05 }}
                          >
                            <VehicleCard
                              vehicle={vehicle}
                              isSelected={
                                formData.vehicle?.id === vehicle.id
                              }
                              onSelect={() => {
                                setFormData((prev) => ({
                                  ...prev,
                                  vehicle,
                                }))
                              }}
                            />
                          </motion.div>
                        ))}
                      </div>

                      {formData.vehicle && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800"
                        >
                          <div className="flex items-center gap-2 text-sm text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-4 w-4" />
                            <span className="font-medium">
                              {formData.vehicle.name} sélectionné —{' '}
                              {formatGNF(formData.vehicle.pricePerDay)}/jour
                            </span>
                          </div>
                        </motion.div>
                      )}
                    </div>
                  )}

                  {/* ── STEP 2: Date Selection ── */}
                  {currentStep === 2 && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-base font-bold flex items-center gap-2">
                          <Calendar className="h-5 w-5 text-emerald-600" />
                          Dates de location
                        </h2>
                        <p className="text-xs text-muted-foreground mt-1">
                          Choisissez vos dates de début et de fin
                        </p>
                      </div>

                      <Card>
                        <CardContent className="p-4 space-y-4">
                          {/* Start date & time */}
                          <div className="space-y-2">
                            <Label className="text-sm font-medium flex items-center gap-1.5">
                              <div className="w-2 h-2 rounded-full bg-emerald-500" />
                              Date de début
                            </Label>
                            <div className="grid grid-cols-2 gap-3">
                              <Input
                                type="date"
                                value={formData.startDate}
                                onChange={(e) =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    startDate: e.target.value,
                                    endDate: e.target.value
                                      ? prev.endDate && prev.endDate < e.target.value
                                        ? ''
                                        : prev.endDate
                                      : prev.endDate,
                                  }))
                                }
                                min={getTodayStr()}
                                className="h-11 rounded-xl"
                              />
                              <Input
                                type="time"
                                value={formData.startTime}
                                onChange={(e) =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    startTime: e.target.value,
                                  }))
                                }
                                className="h-11 rounded-xl"
                              />
                            </div>
                            {formData.startDate && (
                              <p className="text-xs text-muted-foreground">
                                {formatDateFr(formData.startDate)}
                              </p>
                            )}
                          </div>

                          <Separator />

                          {/* End date & time */}
                          <div className="space-y-2">
                            <Label className="text-sm font-medium flex items-center gap-1.5">
                              <div className="w-2 h-2 rounded-full bg-red-500" />
                              Date de fin
                            </Label>
                            <div className="grid grid-cols-2 gap-3">
                              <Input
                                type="date"
                                value={formData.endDate}
                                onChange={(e) =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    endDate: e.target.value,
                                  }))
                                }
                                min={
                                  formData.startDate || getTodayStr()
                                }
                                max={addDays(getTodayStr(), 30)}
                                className="h-11 rounded-xl"
                              />
                              <Input
                                type="time"
                                value={formData.endTime}
                                onChange={(e) =>
                                  setFormData((prev) => ({
                                    ...prev,
                                    endTime: e.target.value,
                                  }))
                                }
                                className="h-11 rounded-xl"
                              />
                            </div>
                            {formData.endDate && (
                              <p className="text-xs text-muted-foreground">
                                {formatDateFr(formData.endDate)}
                              </p>
                            )}
                          </div>

                          <Separator />

                          {/* Duration & Price Preview */}
                          {rentalDays > 0 && formData.vehicle && (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 space-y-3"
                            >
                              <div className="grid grid-cols-3 gap-3 text-center">
                                <div>
                                  <p className="text-xs text-muted-foreground">
                                    Durée
                                  </p>
                                  <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                                    {rentalDays} jour{rentalDays > 1 ? 's' : ''}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs text-muted-foreground">
                                    Tarif/jour
                                  </p>
                                  <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                                    {formatGNF(formData.vehicle.pricePerDay)}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-xs text-muted-foreground">
                                    Sous-total
                                  </p>
                                  <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                                    {formatGNF(subtotal)}
                                  </p>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  )}

                  {/* ── STEP 3: Pick-up Location ── */}
                  {currentStep === 3 && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-base font-bold flex items-center gap-2">
                          <MapPin className="h-5 w-5 text-emerald-600" />
                          Lieu de récupération
                        </h2>
                        <p className="text-xs text-muted-foreground mt-1">
                          Choisissez la commune et l&apos;option de livraison
                        </p>
                      </div>

                      <Card>
                        <CardContent className="p-4 space-y-4">
                          {/* Commune selection */}
                          <div className="space-y-2">
                            <Label className="text-sm font-medium">
                              Commune de récupération
                            </Label>
                            <Select
                              value={formData.pickupZone}
                              onValueChange={(v) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  pickupZone: v,
                                }))
                              }
                            >
                              <SelectTrigger className="h-11 rounded-xl">
                                <SelectValue placeholder="Sélectionnez une commune" />
                              </SelectTrigger>
                              <SelectContent>
                                {CONAKRY_COMMUNES.map((commune) => (
                                  <SelectItem key={commune} value={commune}>
                                    {commune}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <Separator />

                          {/* Delivery option */}
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <div>
                                <Label className="text-sm font-medium">
                                  Livraison à domicile
                                </Label>
                                <p className="text-xs text-muted-foreground">
                                  Nous livrons le véhicule à votre adresse
                                </p>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-foreground">
                                  +{formatGNF(DELIVERY_FEE)}
                                </span>
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={formData.deliveryEnabled}
                                  onClick={() =>
                                    setFormData((prev) => ({
                                      ...prev,
                                      deliveryEnabled: !prev.deliveryEnabled,
                                    }))
                                  }
                                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                    formData.deliveryEnabled
                                      ? 'bg-emerald-600'
                                      : 'bg-muted'
                                  }`}
                                >
                                  <span
                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                      formData.deliveryEnabled
                                        ? 'translate-x-6'
                                        : 'translate-x-1'
                                    }`}
                                  />
                                </button>
                              </div>
                            </div>

                            <AnimatePresence>
                              {formData.deliveryEnabled && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  className="overflow-hidden"
                                >
                                  <div className="space-y-2">
                                    <Label className="text-xs font-medium">
                                      Adresse de livraison
                                    </Label>
                                    <Input
                                      placeholder="Ex: Quartier Boulbinet, Kaloum"
                                      value={formData.deliveryAddress}
                                      onChange={(e) =>
                                        setFormData((prev) => ({
                                          ...prev,
                                          deliveryAddress: e.target.value,
                                        }))
                                      }
                                      className="h-10 rounded-xl"
                                    />
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>

                          {/* GPS Add-on */}
                          <Separator />
                          <div className="flex items-center justify-between p-3 rounded-xl border border-dashed border-emerald-300 dark:border-emerald-700">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                                <Navigation className="h-4 w-4 text-emerald-600" />
                              </div>
                              <div>
                                <Label className="text-sm font-medium">
                                  GPS Navigation
                                </Label>
                                <p className="text-xs text-muted-foreground">
                                  +{formatGNF(GPS_ADDON_PRICE)}/jour
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={formData.gpsAddon}
                              onClick={() =>
                                setFormData((prev) => ({
                                  ...prev,
                                  gpsAddon: !prev.gpsAddon,
                                }))
                              }
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                                formData.gpsAddon
                                  ? 'bg-emerald-600'
                                  : 'bg-muted'
                              }`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                  formData.gpsAddon
                                    ? 'translate-x-6'
                                    : 'translate-x-1'
                                }`}
                              />
                            </button>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}

                  {/* ── STEP 4: Personal Info ── */}
                  {currentStep === 4 && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-base font-bold flex items-center gap-2">
                          <User className="h-5 w-5 text-emerald-600" />
                          Informations du conducteur
                        </h2>
                        <p className="text-xs text-muted-foreground mt-1">
                          Ces informations seront utilisées pour le contrat de
                          location
                        </p>
                      </div>

                      <Card>
                        <CardContent className="p-4 space-y-4">
                          {/* Driver name */}
                          <div className="space-y-2">
                            <Label className="text-sm font-medium flex items-center gap-1.5">
                              <User className="h-3.5 w-3.5 text-emerald-600" />
                              Nom complet du conducteur
                            </Label>
                            <Input
                              placeholder="Ex: Mamadou Diallo"
                              value={formData.driverName}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  driverName: e.target.value,
                                }))
                              }
                              className="h-11 rounded-xl"
                            />
                          </div>

                          {/* Driver phone */}
                          <div className="space-y-2">
                            <Label className="text-sm font-medium flex items-center gap-1.5">
                              <Phone className="h-3.5 w-3.5 text-emerald-600" />
                              Numéro de téléphone
                            </Label>
                            <div className="relative">
                              <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                                <span className="text-sm text-muted-foreground font-medium">
                                  +224
                                </span>
                              </div>
                              <Input
                                placeholder="6XX XX XX XX"
                                value={formData.driverPhone}
                                onChange={(e) => {
                                  const raw = e.target.value
                                    .replace(/[^\d\s]/g, '')
                                    .slice(0, 13)
                                  setFormData((prev) => ({
                                    ...prev,
                                    driverPhone: raw,
                                  }))
                                }}
                                className="pl-16 h-11 rounded-xl"
                                maxLength={13}
                              />
                            </div>
                          </div>

                          {/* License number */}
                          <div className="space-y-2">
                            <Label className="text-sm font-medium flex items-center gap-1.5">
                              <FileText className="h-3.5 w-3.5 text-emerald-600" />
                              Numéro de permis de conduire
                            </Label>
                            <Input
                              placeholder="Ex: GN-123456789"
                              value={formData.licenseNumber}
                              onChange={(e) =>
                                setFormData((prev) => ({
                                  ...prev,
                                  licenseNumber: e.target.value,
                                }))
                              }
                              className="h-11 rounded-xl"
                            />
                          </div>

                          {user && (
                            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                              <div className="flex items-center gap-2 text-xs text-blue-700 dark:text-blue-400">
                                <Star className="h-3.5 w-3.5" />
                                <span>
                                  Profil MOVA détecté — informations pré-remplies
                                </span>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  )}

                  {/* ── STEP 5: Confirmation ── */}
                  {currentStep === 5 && formData.vehicle && (
                    <div className="space-y-4">
                      <div>
                        <h2 className="text-base font-bold flex items-center gap-2">
                          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                          Récapitulatif de la réservation
                        </h2>
                        <p className="text-xs text-muted-foreground mt-1">
                          Vérifiez les détails avant de confirmer
                        </p>
                      </div>

                      {/* Vehicle Summary */}
                      <Card>
                        <CardContent className="p-4 space-y-4">
                          <div className="flex items-center gap-4">
                            <div
                              className={`w-16 h-16 rounded-xl bg-gradient-to-br ${formData.vehicle.gradient} flex items-center justify-center text-white/80 shrink-0`}
                            >
                              {formData.vehicle.icon}
                            </div>
                            <div>
                              <h3 className="font-semibold">
                                {formData.vehicle.name}
                              </h3>
                              <p className="text-xs text-muted-foreground">
                                {formData.vehicle.transmission} •{' '}
                                {formData.vehicle.fuel} •{' '}
                                {formData.vehicle.seats} places
                              </p>
                              <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                                {formatGNF(formData.vehicle.pricePerDay)}/jour
                              </p>
                            </div>
                          </div>

                          <Separator />

                          {/* Dates */}
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <p className="text-xs text-muted-foreground">
                                Début
                              </p>
                              <p className="text-sm font-medium">
                                {formatDateFr(formData.startDate)}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                à {formData.startTime}
                              </p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">
                                Fin
                              </p>
                              <p className="text-sm font-medium">
                                {formatDateFr(formData.endDate)}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                à {formData.endTime}
                              </p>
                            </div>
                          </div>

                          <Separator />

                          {/* Location */}
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">
                              Récupération
                            </p>
                            <p className="text-sm font-medium flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                              {formData.pickupZone}
                              {formData.deliveryEnabled &&
                                ` — ${formData.deliveryAddress}`}
                            </p>
                          </div>

                          {/* Driver */}
                          <div>
                            <p className="text-xs text-muted-foreground mb-1">
                              Conducteur
                            </p>
                            <p className="text-sm font-medium">
                              {formData.driverName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              +224 {formData.driverPhone}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Permis : {formData.licenseNumber}
                            </p>
                          </div>

                          {formData.gpsAddon && (
                            <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                              <Navigation className="h-3.5 w-3.5" />
                              <span>GPS Navigation inclus</span>
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      {/* Price Breakdown */}
                      <Card className="border-emerald-200 dark:border-emerald-800">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-sm flex items-center gap-2">
                            <CreditCard className="h-4 w-4 text-emerald-600" />
                            Détail du prix
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-muted-foreground">
                              {formData.vehicle.name} × {rentalDays} jour
                              {rentalDays > 1 ? 's' : ''}
                            </span>
                            <span className="font-medium">{formatGNF(subtotal)}</span>
                          </div>
                          {formData.deliveryEnabled && (
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">
                                Frais de livraison
                              </span>
                              <span className="font-medium">
                                {formatGNF(deliveryCost)}
                              </span>
                            </div>
                          )}
                          {formData.gpsAddon && (
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">
                                GPS × {rentalDays} jour
                                {rentalDays > 1 ? 's' : ''}
                              </span>
                              <span className="font-medium">
                                {formatGNF(gpsCost)}
                              </span>
                            </div>
                          )}
                          <Separator />
                          <div className="flex justify-between text-base font-bold">
                            <span>Total</span>
                            <span className="text-emerald-600 dark:text-emerald-400">
                              {formatGNF(totalCost)}
                            </span>
                          </div>
                        </CardContent>
                      </Card>

                      {/* Terms */}
                      <div className="flex items-start gap-3 p-3 rounded-xl border border-border">
                        <Checkbox
                          id="accept-terms"
                          checked={formData.acceptTerms}
                          onCheckedChange={(checked) =>
                            setFormData((prev) => ({
                              ...prev,
                              acceptTerms: checked === true,
                            }))
                          }
                          className="mt-0.5"
                        />
                        <Label
                          htmlFor="accept-terms"
                          className="text-xs text-muted-foreground leading-relaxed cursor-pointer"
                        >
                          J&apos;accepte les{' '}
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium underline">
                            conditions générales de location
                          </span>
                          , la politique d&apos;assurance et le règlement
                          intérieur de MOVA. Je certifie être titulaire d&apos;un
                          permis de conduire valide.
                        </Label>
                      </div>

                      {/* Security */}
                      <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
                        <div className="flex items-start gap-3">
                          <Shield className="h-5 w-5 text-emerald-600 mt-0.5 shrink-0" />
                          <div>
                            <p className="text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                              Location sécurisée
                            </p>
                            <p className="text-xs text-emerald-700/70 dark:text-emerald-400/70 mt-0.5">
                              Tous nos véhicules sont assurés, vérifiés et
                              entretenus. Assistance 24h/7j incluse.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>

              {/* ── Navigation Buttons ── */}
              <div className="flex gap-3 pt-2">
                {currentStep > 1 && (
                  <Button
                    variant="outline"
                    className="flex-1 h-12 rounded-xl"
                    onClick={goPrev}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Précédent
                  </Button>
                )}
                {currentStep < 5 && (
                  <Button
                    className="flex-1 h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 font-semibold mova-gradient"
                    onClick={handleNext}
                    disabled={
                      (currentStep === 1 && !formData.vehicle) ||
                      (currentStep === 2 && (!formData.startDate || !formData.endDate)) ||
                      (currentStep === 3 && !formData.pickupZone)
                    }
                  >
                    Suivant
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                )}
                {currentStep === 5 && (
                  <Button
                    className="flex-1 h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 font-semibold mova-gradient"
                    onClick={handleSubmit}
                    disabled={isSubmitting || !formData.acceptTerms}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Réservation en cours...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 mr-1" />
                        Réserver — {formatGNF(totalCost)}
                      </>
                    )}
                  </Button>
                )}
              </div>
            </motion.div>
          )}

          {/* ── Booking Success ── */}
          {showSection === 'booking' && bookingSuccess && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4"
            >
              <Card className="border-emerald-200 dark:border-emerald-800 overflow-hidden">
                <div className="bg-gradient-to-r from-emerald-500 to-emerald-600 p-6 text-center text-white">
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{
                      type: 'spring',
                      stiffness: 200,
                      delay: 0.2,
                    }}
                  >
                    <CircleCheck className="h-16 w-16 mx-auto mb-3" />
                  </motion.div>
                  <h2 className="text-xl font-bold">Réservation confirmée !</h2>
                  <p className="text-emerald-100 text-sm mt-1">
                    Votre véhicule vous attend
                  </p>
                </div>
                <CardContent className="p-5 space-y-4">
                  <div className="text-center p-3 rounded-xl bg-muted">
                    <p className="text-xs text-muted-foreground">
                      Référence de réservation
                    </p>
                    <p className="text-lg font-mono font-bold text-emerald-600 dark:text-emerald-400">
                      {bookingRef}
                    </p>
                  </div>

                  {formData.vehicle && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Véhicule</span>
                        <span className="font-medium">
                          {formData.vehicle.name}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Dates</span>
                        <span className="font-medium">
                          {formatDateFr(formData.startDate)} →{' '}
                          {formatDateFr(formData.endDate)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Récupération</span>
                        <span className="font-medium">{formData.pickupZone}</span>
                      </div>
                      <Separator />
                      <div className="flex justify-between text-sm font-bold">
                        <span>Total payé</span>
                        <span className="text-emerald-600 dark:text-emerald-400">
                          {formatGNF(totalCost)}
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="flex gap-3 pt-2">
                    <Button
                      variant="outline"
                      className="flex-1 h-11 rounded-xl"
                      onClick={() => setShowSection('rentals')}
                    >
                      <History className="h-4 w-4 mr-1" />
                      Mes locations
                    </Button>
                    <Button
                      className="flex-1 h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700"
                      onClick={resetBooking}
                    >
                      <RotateCcw className="h-4 w-4 mr-1" />
                      Nouvelle réservation
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* ── My Rentals Section ── */}
          {showSection === 'rentals' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <div>
                <h2 className="text-base font-bold flex items-center gap-2">
                  <History className="h-5 w-5 text-emerald-600" />
                  Mes Locations
                </h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Historique de vos réservations de véhicules
                </p>
              </div>

              {isLoadingRentals ? (
                <MyRentalsSkeleton />
              ) : rentals.length === 0 ? (
                <Card>
                  <CardContent className="p-8 text-center">
                    <div className="w-14 h-14 rounded-full bg-muted mx-auto mb-3 flex items-center justify-center">
                      <Car className="h-7 w-7 text-muted-foreground" />
                    </div>
                    <h3 className="font-semibold text-sm mb-1">
                      Aucune location
                    </h3>
                    <p className="text-xs text-muted-foreground max-w-[250px] mx-auto">
                      Vous n&apos;avez pas encore de réservation. Créez votre
                      première location !
                    </p>
                    <Button
                      className="mt-4 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-sm"
                      onClick={() => {
                        setShowSection('booking')
                        resetBooking()
                      }}
                    >
                      <Sparkles className="h-4 w-4 mr-1" />
                      Réserver un véhicule
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {rentals.map((rental, idx) => {
                    const statusConfig: Record<
                      string,
                      { label: string; color: string }
                    > = {
                      confirmed: {
                        label: 'Confirmée',
                        color:
                          'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400',
                      },
                      active: {
                        label: 'En cours',
                        color:
                          'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400',
                      },
                      completed: {
                        label: 'Terminée',
                        color:
                          'bg-gray-100 text-gray-700 dark:bg-gray-900/40 dark:text-gray-400',
                      },
                      cancelled: {
                        label: 'Annulée',
                        color:
                          'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400',
                      },
                    }
                    const config = statusConfig[rental.status] || statusConfig.confirmed

                    return (
                      <motion.div
                        key={rental.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05 }}
                      >
                        <Card className="mova-card-hover">
                          <CardContent className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
                                <Car className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="text-sm font-medium truncate">
                                    {rental.vehicleName}
                                  </p>
                                  <Badge
                                    variant="secondary"
                                    className={`text-[9px] border-0 shrink-0 ${config.color}`}
                                  >
                                    {config.label}
                                  </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                  {rental.reference}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {rental.startDate &&
                                    formatDateFr(rental.startDate)}
                                </p>
                              </div>
                              <div className="text-right shrink-0">
                                <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                                  {formatGNF(rental.totalAmount)}
                                </p>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </motion.div>
                    )
                  })}
                </div>
              )}
            </motion.div>
          )}

          {/* ── How it works (booking section only) ── */}
          {showSection === 'booking' && !bookingSuccess && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <Card className="border-emerald-200/50 bg-gradient-to-br from-emerald-50/30 to-amber-50/20 dark:from-emerald-950/10 dark:to-amber-950/10">
                <CardContent className="p-5">
                  <h2 className="text-sm font-bold mb-3 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    Comment ça marche ?
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      {
                        step: 1,
                        icon: <Search className="h-4 w-4" />,
                        title: 'Choisissez',
                        desc: 'Sélectionnez votre véhicule',
                      },
                      {
                        step: 2,
                        icon: <Calendar className="h-4 w-4" />,
                        title: 'Planifiez',
                        desc: 'Choisissez vos dates et lieu',
                      },
                      {
                        step: 3,
                        icon: <CreditCard className="h-4 w-4" />,
                        title: 'Réservez',
                        desc: 'Confirmez et payez en ligne',
                      },
                      {
                        step: 4,
                        icon: <Car className="h-4 w-4" />,
                        title: 'Roulez',
                        desc: 'Récupérez et prenez la route',
                      },
                    ].map((item) => (
                      <div
                        key={item.step}
                        className="text-center space-y-1.5"
                      >
                        <div className="w-9 h-9 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                          {item.icon}
                        </div>
                        <p className="text-xs font-semibold">{item.title}</p>
                        <p className="text-[10px] text-muted-foreground leading-tight">
                          {item.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>
      </ScrollArea>

      {/* ── Success Dialog ── */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-600">
              <CircleCheck className="h-5 w-5" />
              Réservation réussie !
            </DialogTitle>
            <DialogDescription>
              Votre réservation a été enregistrée avec succès. Vous recevrez un
              SMS de confirmation.
            </DialogDescription>
          </DialogHeader>
          <div className="p-3 rounded-xl bg-muted text-center">
            <p className="text-xs text-muted-foreground">Référence</p>
            <p className="text-base font-mono font-bold text-emerald-600">
              {bookingRef}
            </p>
          </div>
          <Button
            className="w-full bg-emerald-600 hover:bg-emerald-700 rounded-xl"
            onClick={() => setShowSuccessDialog(false)}
          >
            Fermer
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  )
}
