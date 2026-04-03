"use client"

import React, { useState, useEffect, useCallback, useRef, useMemo } from "react"
import dynamic from "next/dynamic"
import { useTheme } from "next-themes"
import { motion, AnimatePresence } from "framer-motion"
import { toast } from "sonner"

// Leaflet map — dynamic import to avoid SSR issues
const MovaMap = dynamic(() => import("./mova-map"), { ssr: false, loading: () => (
  <div className="h-full w-full bg-gradient-to-br from-emerald-50 via-emerald-100/50 to-amber-50 dark:from-emerald-950/50 dark:via-emerald-900/30 dark:to-amber-950/30 flex items-center justify-center">
    <div className="text-center space-y-2">
      <div className="size-8 rounded-full border-2 border-emerald-300 dark:border-emerald-700 border-t-emerald-500 animate-spin mx-auto" />
      <p className="text-xs text-muted-foreground">Chargement de la carte...</p>
    </div>
  </div>
)})

import { useAppStore, type Ride } from "@/lib/mova/store"
import { EmptyState } from "@/components/mova/mova-empty-state"
import { CardSkeleton, ListItemSkeleton } from "@/components/mova/mova-skeletons"
import { PullToRefresh, usePullToRefresh } from "@/components/mova/pull-to-refresh"
import { fetchFare, createRide, createBooking } from "@/lib/mova/api"
import type { FareEstimate } from "@/lib/mova/api"

// UI Components
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetDescription,
} from "@/components/ui/sheet"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

// Lucide Icons
import {
  MapPin,
  Navigation,
  ArrowUpDown,
  Car,
  Crown,
  Users,
  Star,
  Phone,
  Share2,
  Clock,
  Route,
  X,
  Check,
  ChevronRight,
  LogOut,
  Moon,
  Sun,
  Bell,
  Globe,
  User as UserIcon,
  History,
  AlertCircle,
  Sparkles,
  Loader2,
  Timer,
  TrendingUp,

  Waypoints,
  CircleDot,
  CircleCheckBig,
  CircleAlert,
  MoveRight,
  Menu,
  UserPlus,
  Settings,
  Thermometer,
  Music,
  MessageSquare,
  Cigarette,
  PawPrint,
  CarFront,
} from "lucide-react"

// ─── Ride Preferences ───────────────────────────────────────────────────────

interface RidePreferences {
  temperature: string   // "AC" | "Fenêtre"
  music: string         // "Calme" | "Aucune" | "Animée"
  conversation: string  // "Silence" | "Bavard" | "Modéré"
  smoking: string       // "Non fumeur" | "Fumeur"
  pet: string           // "Animaux OK" | "Pas d'animaux"
}

const defaultPreferences: RidePreferences = {
  temperature: "AC",
  music: "Aucune",
  conversation: "Modéré",
  smoking: "Non fumeur",
  pet: "Pas d'animaux",
}

const PREFERENCES_KEY = "mova_preferences"

function loadPreferences(): RidePreferences {
  if (typeof window === "undefined") return defaultPreferences
  try {
    const stored = localStorage.getItem(PREFERENCES_KEY)
    if (stored) return { ...defaultPreferences, ...JSON.parse(stored) }
  } catch {
    // ignore parse errors
  }
  return defaultPreferences
}

function savePreferences(prefs: RidePreferences) {
  if (typeof window === "undefined") return
  localStorage.setItem(PREFERENCES_KEY, JSON.stringify(prefs))
}

function buildPreferencesNotes(prefs: RidePreferences): string {
  const parts: string[] = []
  if (prefs.temperature !== "AC") parts.push(`Clim: ${prefs.temperature}`)
  if (prefs.music !== "Aucune") parts.push(`Musique: ${prefs.music}`)
  if (prefs.conversation !== "Modéré") parts.push(`Conversation: ${prefs.conversation}`)
  if (prefs.smoking !== "Non fumeur") parts.push(`${prefs.smoking}`)
  if (prefs.pet !== "Pas d'animaux") parts.push(`${prefs.pet}`)
  return parts.length > 0 ? `Préférences: ${parts.join(" | ")}` : ""
}

// ─── Constants ────────────────────────────────────────────────────────────────

interface Location {
  name: string
  zone: string
  lat: number
  lng: number
}

const locations: Location[] = [
  { name: "Aéroport Gbessia", zone: "Matoto", lat: 9.5088, lng: -13.7142 },
  { name: "Marché Madina", zone: "Matam", lat: 9.5430, lng: -13.6821 },
  { name: "Hôtel Riviera", zone: "Kaloum", lat: 9.6350, lng: -13.6280 },
  { name: "Kipé", zone: "Ratoma", lat: 9.6070, lng: -13.6230 },
  { name: "Centre-ville Kaloum", zone: "Kaloum", lat: 9.5092, lng: -13.7122 },
  { name: "Cosa", zone: "Matoto", lat: 9.5850, lng: -13.6500 },
  { name: "Almamya", zone: "Matam", lat: 9.5580, lng: -13.6670 },
  { name: "Belle Vue", zone: "Matam", lat: 9.5950, lng: -13.6340 },
  { name: "Taady", zone: "Dixinn", lat: 9.5700, lng: -13.6550 },
  { name: "Hamdallaye", zone: "Ratoma", lat: 9.6100, lng: -13.6170 },
]

interface VehicleOption {
  type: "standard" | "premium" | "van"
  name: string
  basePrice: number
  icon: React.ReactNode
  description: string
}

const vehicleOptions: VehicleOption[] = [
  {
    type: "standard",
    name: "Standard",
    basePrice: 3000,
    icon: <Car className="size-5" />,
    description: "Confortable et abordable",
  },
  {
    type: "premium",
    name: "Premium",
    basePrice: 8000,
    icon: <Sparkles className="size-5" />,
    description: "Luxueux et spacieux",
  },
  {
    type: "van",
    name: "Van",
    basePrice: 15000,
    icon: <Users className="size-5" />,
    description: "Idéal en groupe (6 places)",
  },
]

const mockDriver = {
  id: "driver-001",
  name: "Mamadou Diallo",
  rating: 4.9,
  vehicle: {
    brand: "Toyota",
    model: "Corolla",
    plate: "CG-123-AB",
    color: "Noir",
  },
  phone: "+224 621 00 00 00",
  avatar: null,
}

const mockHistory: Ride[] = [
  {
    id: "ride-001",
    status: "completed",
    passengerId: "demo",
    driverId: "driver-001",
    pickupAddress: "Aéroport Gbessia",
    pickupLat: 9.5088,
    pickupLng: -13.7142,
    pickupZone: "Matoto",
    dropoffAddress: "Centre-ville Kaloum",
    dropoffLat: 9.5092,
    dropoffLng: -13.7122,
    dropoffZone: "Kaloum",
    estimatedFare: 15000,
    actualFare: 14200,
    distance: 12.5,
    duration: 42,
    passengerRating: 5,
    driverRating: 5,
    startedAt: "2025-01-15T08:30:00Z",
    completedAt: "2025-01-15T09:12:00Z",
    createdAt: "2025-01-15T08:25:00Z",
  },
  {
    id: "ride-002",
    status: "completed",
    passengerId: "demo",
    driverId: "driver-002",
    pickupAddress: "Kipé",
    pickupLat: 9.6070,
    pickupLng: -13.6230,
    pickupZone: "Ratoma",
    dropoffAddress: "Marché Madina",
    dropoffLat: 9.5430,
    dropoffLng: -13.6821,
    dropoffZone: "Matam",
    estimatedFare: 8000,
    actualFare: 7800,
    distance: 5.3,
    duration: 22,
    passengerRating: 4,
    driverRating: 5,
    startedAt: "2025-01-14T14:00:00Z",
    completedAt: "2025-01-14T14:22:00Z",
    createdAt: "2025-01-14T13:55:00Z",
  },
  {
    id: "ride-003",
    status: "cancelled",
    passengerId: "demo",
    driverId: null,
    pickupAddress: "Belle Vue",
    pickupLat: 9.5950,
    pickupLng: -13.6340,
    pickupZone: "Matam",
    dropoffAddress: "Taady",
    dropoffLat: 9.57,
    dropoffLng: -13.655,
    dropoffZone: "Dixinn",
    estimatedFare: 6000,
    actualFare: null,
    distance: null,
    duration: null,
    passengerRating: null,
    driverRating: null,
    cancelledAt: "2025-01-13T17:10:00Z",
    createdAt: "2025-01-13T17:05:00Z",
  },
  {
    id: "ride-004",
    status: "completed",
    passengerId: "demo",
    driverId: "driver-001",
    pickupAddress: "Hôtel Riviera",
    pickupLat: 9.6350,
    pickupLng: -13.6280,
    pickupZone: "Kaloum",
    dropoffAddress: "Hamdallaye",
    dropoffLat: 9.61,
    dropoffLng: -13.617,
    dropoffZone: "Ratoma",
    estimatedFare: 12000,
    actualFare: 11500,
    distance: 10.2,
    duration: 38,
    passengerRating: 5,
    driverRating: 4,
    startedAt: "2025-01-12T10:00:00Z",
    completedAt: "2025-01-12T10:38:00Z",
    createdAt: "2025-01-12T09:55:00Z",
  },
  {
    id: "ride-005",
    status: "cancelled",
    passengerId: "demo",
    driverId: "driver-003",
    pickupAddress: "Cosa",
    pickupLat: 9.5850,
    pickupLng: -13.6500,
    pickupZone: "Matoto",
    dropoffAddress: "Taady",
    dropoffLat: 9.57,
    dropoffLng: -13.655,
    dropoffZone: "Dixinn",
    estimatedFare: 18000,
    actualFare: null,
    distance: null,
    duration: null,
    passengerRating: null,
    driverRating: null,
    cancelledAt: "2025-01-11T20:30:00Z",
    createdAt: "2025-01-11T20:25:00Z",
  },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatGNF(amount: number): string {
  return new Intl.NumberFormat("fr-GN").format(amount) + " GNF"
}

function estimateFareLocal(
  pickupZone: string,
  dropoffZone: string,
  type: "standard" | "premium" | "van"
): { fare: number; distance: number; duration: number } {
  const basePrice = type === "premium" ? 8000 : type === "van" ? 15000 : 3000
  const kmPrice = type === "premium" ? 1200 : type === "van" ? 1800 : 800
  const distance = 3 + Math.random() * 15
  const duration = Math.round(distance * 3.5 + 5)
  return {
    fare: Math.round(basePrice + distance * kmPrice),
    distance: Math.round(distance * 10) / 10,
    duration,
  }
}

function getStatusConfig(status: Ride["status"]) {
  switch (status) {
    case "completed":
      return { label: "Terminée", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" }
    case "in_progress":
      return { label: "En cours", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" }
    case "cancelled":
      return { label: "Annulée", color: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300" }
    case "pending":
      return { label: "En attente", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" }
    case "accepted":
      return { label: "Confirmée", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" }
    default:
      return { label: status, color: "bg-muted text-muted-foreground" }
  }
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)
}



// ─── Booking Flow Phases ──────────────────────────────────────────────────────

type BookingPhase = "form" | "estimating" | "estimated" | "searching" | "active"

type PreferencesKey = keyof RidePreferences

const preferenceOptions: Record<PreferencesKey, { icon: React.ReactNode; label: string; choices: string[] }> = {
  temperature: { icon: <Thermometer className="size-4" />, label: "Climatisation", choices: ["AC", "Fenêtre"] },
  music: { icon: <Music className="size-4" />, label: "Musique", choices: ["Calme", "Aucune", "Animée"] },
  conversation: { icon: <MessageSquare className="size-4" />, label: "Conversation", choices: ["Silence", "Bavard", "Modéré"] },
  smoking: { icon: <Cigarette className="size-4" />, label: "Cigarette", choices: ["Non fumeur", "Fumeur"] },
  pet: { icon: <PawPrint className="size-4" />, label: "Animaux", choices: ["Animaux OK", "Pas d'animaux"] },
}

// ─── Rating Stars ─────────────────────────────────────────────────────────────

function RatingStars({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${size === "sm" ? "size-3" : "size-4"} ${
            star <= Math.round(rating)
              ? "fill-amber-400 text-amber-400"
              : "fill-muted text-muted"
          }`}
        />
      ))}
      <span className={`ml-1 font-medium ${size === "sm" ? "text-xs" : "text-sm"}`}>{rating.toFixed(1)}</span>
    </div>
  )
}

// ─── Preferences Section (Profile) ────────────────────────────────────────────

function PreferencesSection() {
  const [prefs, setPrefs] = useState<RidePreferences>(() => {
    if (typeof window === "undefined") return defaultPreferences
    return loadPreferences()
  })
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    requestAnimationFrame(() => setMounted(true))
  }, [])

  const handleChange = useCallback((key: PreferencesKey, value: string) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value }
      savePreferences(next)
      // Dispatch custom event to notify PassengerView of changes
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("mova:preferences-changed"))
      }
      return next
    })
    toast.success("Préférence mise à jour")
  }, [])

  const handleReset = useCallback(() => {
    savePreferences(defaultPreferences)
    setPrefs(defaultPreferences)
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("mova:preferences-changed"))
    }
    toast.success("Préférences réinitialisées")
  }, [])

  if (!mounted) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="size-6 animate-spin text-emerald-500" />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-0.5">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Settings className="size-4 text-emerald-500" />
            Préférences de course
          </h3>
          <p className="text-[10px] text-muted-foreground">Vos choix seront partagés avec le chauffeur</p>
        </div>
        <Button variant="ghost" size="sm" className="text-xs text-muted-foreground h-7" onClick={handleReset}>
          Réinitialiser
        </Button>
      </div>

      <div className="space-y-3">
        {(Object.keys(preferenceOptions) as PreferencesKey[]).map((key) => {
          const opt = preferenceOptions[key]
          return (
            <div key={key} className="space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <span className="text-emerald-600 dark:text-emerald-400">{opt.icon}</span>
                {opt.label}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {opt.choices.map((choice) => (
                  <button
                    key={choice}
                    onClick={() => handleChange(key, choice)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition-all duration-200 ${
                      prefs[key] === choice
                        ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300 ring-1 ring-emerald-300 dark:ring-emerald-700"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    {choice}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Booking Form Section ────────────────────────────────────────────────────

function BookingForm({
  phase,
  setPhase,
  estimatedFare,
  setFareResult,
  preferences,
}: {
  phase: BookingPhase
  setPhase: (p: BookingPhase) => void
  estimatedFare: { fare: number; distance: number; duration: number } | null
  setFareResult: (f: { fare: number; distance: number; duration: number }) => void
  preferences: RidePreferences
}) {
  const {
    pickupAddress,
    dropoffAddress,
    selectedVehicleType,
    setPickupAddress,
    setDropoffAddress,
    setSelectedVehicleType,
    setEstimatedFare,
    setCurrentRide,
    setIsLoading,
    rideHistory,
    setRideHistory,
    user,
  } = useAppStore()

  // Third-party booking state
  const [showThirdParty, setShowThirdParty] = useState(false)
  const [thirdPartyName, setThirdPartyName] = useState("")
  const [thirdPartyPhone, setThirdPartyPhone] = useState("")
  const [thirdPartySubmitting, setThirdPartySubmitting] = useState(false)

  const selectedPickup = locations.find((l) => l.name === pickupAddress)
  const selectedDropoff = locations.find((l) => l.name === dropoffAddress)

  const handleEstimate = async () => {
    if (!pickupAddress || !dropoffAddress) {
      toast.error("Veuillez sélectionner les adresses de départ et d'arrivée.")
      return
    }
    if (pickupAddress === dropoffAddress) {
      toast.error("Les adresses de départ et d'arrivée doivent être différentes.")
      return
    }

    setPhase("estimating")

    // Try real API first, fallback to local estimate
    try {
      const { data, error } = await fetchFare(
        selectedPickup?.zone || "",
        selectedDropoff?.zone || "",
        selectedVehicleType
      )
      if (error) {
        console.warn("Fare API error, using local estimate:", error)
      }
      if (data) {
        const result = {
          fare: data.fare,
          distance: data.distance,
          duration: data.duration,
        }
        setFareResult(result)
        setEstimatedFare(result.fare)
        setPhase("estimated")
        return
      }
    } catch {
      console.warn("Fare API failed, using local estimate")
    }

    // Fallback to local estimate
    const result = estimateFareLocal(
      selectedPickup?.zone || "",
      selectedDropoff?.zone || "",
      selectedVehicleType
    )
    setFareResult(result)
    setEstimatedFare(result.fare)
    setPhase("estimated")
  }

  const handleConfirm = async () => {
    if (!estimatedFare || !selectedPickup || !selectedDropoff) return
    setPhase("searching")

    const prefNotes = buildPreferencesNotes(preferences)

    try {
      // Create ride via API
      const { data, error } = await createRide({
        passengerId: user?.id || "demo",
        pickupAddress: pickupAddress,
        pickupLat: selectedPickup.lat,
        pickupLng: selectedPickup.lng,
        pickupZone: selectedPickup.zone,
        dropoffAddress: dropoffAddress,
        dropoffLat: selectedDropoff.lat,
        dropoffLng: selectedDropoff.lng,
        dropoffZone: selectedDropoff.zone,
        estimatedFare: estimatedFare.fare,
        vehicleType: selectedVehicleType,
        passengerNote: prefNotes || undefined,
        distance: estimatedFare.distance,
        duration: estimatedFare.duration,
      })

      if (error) {
        toast.error("Erreur lors de la réservation : " + error)
        setPhase("estimated")
        return
      }

      // Build local ride object for UI display
      const newRide: Ride = {
        id: (data as Record<string, unknown>)?.ride
          ? ((data as Record<string, unknown>).ride as Record<string, unknown>).id as string
          : `ride-${Date.now()}`,
        status: "in_progress",
        passengerId: user?.id || "demo",
        driverId: mockDriver.id,
        pickupAddress: pickupAddress,
        pickupLat: selectedPickup.lat,
        pickupLng: selectedPickup.lng,
        pickupZone: selectedPickup.zone,
        dropoffAddress: dropoffAddress,
        dropoffLat: selectedDropoff.lat,
        dropoffLng: selectedDropoff.lng,
        dropoffZone: selectedDropoff.zone,
        estimatedFare: estimatedFare.fare,
        actualFare: null,
        distance: estimatedFare.distance,
        duration: estimatedFare.duration,
        passengerNote: prefNotes || undefined,
        startedAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        vehicle: {
          id: "veh-001",
          type: selectedVehicleType,
          brand: mockDriver.vehicle.brand,
          model: mockDriver.vehicle.model,
          plate: mockDriver.vehicle.plate,
          color: mockDriver.vehicle.color,
        },
        driver: {
          id: mockDriver.id,
          name: mockDriver.name,
          rating: mockDriver.rating,
          phone: mockDriver.phone,
          email: "",
          role: "driver",
          isOnline: true,
          totalRides: 150,
        },
      }
      setCurrentRide(newRide)
      setRideHistory([newRide, ...rideHistory])
      setIsLoading(false)
      setPhase("active")
      toast.success("🚗 Chauffeur trouvé ! Votre course est en cours.")
    } catch {
      toast.error("Erreur de connexion. Veuillez réessayer.")
      setPhase("estimated")
    }
  }

  const handleThirdPartyBooking = async () => {
    if (!thirdPartyName.trim()) {
      toast.error("Veuillez saisir le nom du passager.")
      return
    }
    if (!thirdPartyPhone.trim() || thirdPartyPhone.length < 8) {
      toast.error("Veuillez saisir un numéro de téléphone valide.")
      return
    }
    if (!estimatedFare || !selectedPickup || !selectedDropoff) {
      toast.error("Veuillez d'abord estimer le tarif.")
      return
    }

    setThirdPartySubmitting(true)
    try {
      const prefNotes = buildPreferencesNotes(preferences)
      const notes = `Réservé pour: ${thirdPartyName.trim()}, Tél: ${thirdPartyPhone.trim()}${prefNotes ? ` | ${prefNotes}` : ""}`

      const res = await fetch("/api/mova/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passengerId: user?.id || "demo",
          vehicleType: selectedVehicleType,
          pickupAddress,
          pickupLat: selectedPickup.lat,
          pickupLng: selectedPickup.lng,
          pickupZone: selectedPickup.zone,
          dropoffAddress,
          dropoffLat: selectedDropoff.lat,
          dropoffLng: selectedDropoff.lng,
          dropoffZone: selectedDropoff.zone,
          scheduledFor: new Date(Date.now() + 30 * 60 * 1000).toISOString(),
          notes,
        }),
      })
      const data = await res.json()

      if (!data.success) {
        toast.error(data.error || "Erreur lors de la réservation.")
        setThirdPartySubmitting(false)
        return
      }

      // Add to local ride history
      const historyRide: Ride = {
        id: data.data.id || `ride-${Date.now()}`,
        status: "pending",
        passengerId: user?.id || "demo",
        pickupAddress,
        pickupLat: selectedPickup.lat,
        pickupLng: selectedPickup.lng,
        pickupZone: selectedPickup.zone,
        dropoffAddress,
        dropoffLat: selectedDropoff.lat,
        dropoffLng: selectedDropoff.lng,
        dropoffZone: selectedDropoff.zone,
        estimatedFare: estimatedFare.fare,
        passengerNote: notes,
        createdAt: new Date().toISOString(),
      }
      setRideHistory([historyRide, ...rideHistory])

      toast.success(`✅ Course réservée pour ${thirdPartyName.trim()} !`, {
        description: `${pickupAddress} → ${dropoffAddress} — ${formatGNF(estimatedFare.fare)}`,
        duration: 5000,
      })

      // Reset third-party form
      setShowThirdParty(false)
      setThirdPartyName("")
      setThirdPartyPhone("")
    } catch {
      toast.error("Erreur de connexion. Veuillez réessayer.")
    } finally {
      setThirdPartySubmitting(false)
    }
  }

  const handleSwap = () => {
    setPickupAddress(dropoffAddress)
    setDropoffAddress(pickupAddress)
    setPhase("form")
    setFareResult(null)
    setEstimatedFare(null)
  }

  const handleReset = () => {
    setPickupAddress("")
    setDropoffAddress("")
    setSelectedVehicleType("standard")
    setEstimatedFare(null)
    setFareResult(null)
    setCurrentRide(null)
    setPhase("form")
  }

  return (
    <AnimatePresence mode="wait">
      {/* ── Booking Form ── */}
      {phase === "form" && (
        <motion.div
          key="booking-form"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
          className="space-y-5"
        >
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-foreground">Réserver une course</h2>
            <p className="text-xs text-muted-foreground">Où souhaitez-vous aller ?</p>
          </div>

          {/* Address Inputs */}
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="flex-1">
                <Label className="mb-1.5 text-xs font-medium">Départ</Label>
                <Select value={pickupAddress} onValueChange={(v) => { setPickupAddress(v); setPhase("form"); setFareResult(null); setEstimatedFare(null); }}>
                  <SelectTrigger className="w-full">
                    <MapPin className="size-4 text-emerald-500 mr-1 shrink-0" />
                    <SelectValue placeholder="Choisir un point de départ" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(
                      locations.reduce<Record<string, Location[]>>((acc, loc) => {
                        if (!acc[loc.zone]) acc[loc.zone] = []
                        acc[loc.zone].push(loc)
                        return acc
                      }, {})
                    ).map(([zone, locs]) => (
                      <SelectGroup key={zone}>
                        <SelectLabel className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          {zone}
                        </SelectLabel>
                        {locs.map((loc) => (
                          <SelectItem key={loc.name} value={loc.name}>
                            {loc.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                variant="outline"
                size="icon"
                className="mt-6 shrink-0"
                onClick={handleSwap}
                title="Inverser les adresses"
              >
                <ArrowUpDown className="size-4" />
              </Button>

              <div className="flex-1">
                <Label className="mb-1.5 text-xs font-medium">Arrivée</Label>
                <Select value={dropoffAddress} onValueChange={(v) => { setDropoffAddress(v); setPhase("form"); setFareResult(null); setEstimatedFare(null); }}>
                  <SelectTrigger className="w-full">
                    <Navigation className="size-4 text-amber-500 mr-1 shrink-0" />
                    <SelectValue placeholder="Choisir une destination" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(
                      locations.reduce<Record<string, Location[]>>((acc, loc) => {
                        if (!acc[loc.zone]) acc[loc.zone] = []
                        acc[loc.zone].push(loc)
                        return acc
                      }, {})
                    ).map(([zone, locs]) => (
                      <SelectGroup key={zone}>
                        <SelectLabel className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          {zone}
                        </SelectLabel>
                        {locs.map((loc) => (
                          <SelectItem key={loc.name} value={loc.name}>
                            {loc.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Route indicator */}
            {pickupAddress && dropoffAddress && pickupAddress !== dropoffAddress && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-2"
              >
                <Route className="size-3.5 text-emerald-500" />
                <span>{pickupAddress}</span>
                <MoveRight className="size-3" />
                <span>{dropoffAddress}</span>
                {selectedPickup && selectedDropoff && (
                  <Badge variant="secondary" className="ml-auto text-[10px] px-1.5 py-0">
                    {selectedPickup.zone} → {selectedDropoff.zone}
                  </Badge>
                )}
              </motion.div>
            )}
          </div>

          {/* Vehicle Type Selector */}
          <div className="space-y-2">
            <Label className="text-xs font-medium">Type de véhicule</Label>
            <div className="grid grid-cols-3 gap-2">
              {vehicleOptions.map((v) => {
                const isSelected = selectedVehicleType === v.type
                return (
                  <Card
                    key={v.type}
                    className={`cursor-pointer transition-all duration-200 ${
                      isSelected
                        ? "ring-2 ring-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 shadow-md"
                        : "mova-card-hover hover:shadow-sm"
                    }`}
                    onClick={() => { setSelectedVehicleType(v.type); setPhase("form"); setFareResult(null); setEstimatedFare(null); }}
                  >
                    <CardContent className="p-3 text-center space-y-1.5">
                      <div className={`mx-auto ${isSelected ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
                        {v.icon}
                      </div>
                      <p className={`text-xs font-semibold ${isSelected ? "text-emerald-700 dark:text-emerald-300" : "text-foreground"}`}>
                        {v.name}
                      </p>
                      <p className="text-[10px] text-muted-foreground leading-tight">{v.description}</p>
                      <p className="text-xs font-bold text-foreground">
                        {formatGNF(v.basePrice)}
                      </p>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>

          {/* Current Preferences Chips */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium flex items-center gap-1.5">
              <Settings className="size-3 text-muted-foreground" />
              Vos préférences
            </Label>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(preferenceOptions) as PreferencesKey[]).map((key) => {
                const val = preferences[key]
                const isDefault = val === defaultPreferences[key]
                return isDefault ? null : (
                  <Badge
                    key={key}
                    variant="secondary"
                    className="text-[10px] px-2 py-0.5 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                  >
                    {preferenceOptions[key].label}: {val}
                  </Badge>
                )
              })}
              {Object.keys(preferences).every((key) => preferences[key as PreferencesKey] === defaultPreferences[key as PreferencesKey]) && (
                <span className="text-[10px] text-muted-foreground">Préférences par défaut (modifiables dans le profil)</span>
              )}
            </div>
          </div>

          {/* Estimate Button */}
          <Button
            className="w-full mova-gradient text-white font-semibold h-11 shadow-lg"
            onClick={handleEstimate}
            disabled={!pickupAddress || !dropoffAddress || pickupAddress === dropoffAddress}
          >
            <Route className="size-4 mr-2" />
            Estimer le tarif
          </Button>

          {/* Third-Party Booking Toggle */}
          <div className="space-y-3">
            <button
              onClick={() => setShowThirdParty(!showThirdParty)}
              className="flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors w-full"
            >
              <UserPlus className="size-3.5" />
              <span>Réserver pour quelqu'un d'autre</span>
              <ChevronRight className={`size-3 ml-auto transition-transform ${showThirdParty ? "rotate-90" : ""}`} />
            </button>

            <AnimatePresence>
              {showThirdParty && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <Card className="border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20">
                    <CardContent className="p-3.5 space-y-3">
                      <p className="text-xs font-medium text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                        <UserPlus className="size-3.5" />
                        Informations du passager
                      </p>
                      <div className="space-y-2">
                        <div className="space-y-1">
                          <Label className="text-[10px] font-medium">Nom complet</Label>
                          <Input
                            placeholder="Ex: Aminata Diallo"
                            value={thirdPartyName}
                            onChange={(e) => setThirdPartyName(e.target.value)}
                            className="h-9 text-sm"
                          />
                        </div>
                        <div className="space-y-1">
                          <Label className="text-[10px] font-medium">Téléphone</Label>
                          <Input
                            placeholder="Ex: +224 6XX XX XX XX"
                            value={thirdPartyPhone}
                            onChange={(e) => setThirdPartyPhone(e.target.value)}
                            className="h-9 text-sm"
                          />
                        </div>
                        <Button
                          className="w-full h-9 text-sm bg-amber-500 hover:bg-amber-600 text-white"
                          onClick={handleThirdPartyBooking}
                          disabled={thirdPartySubmitting || !pickupAddress || !dropoffAddress}
                        >
                          {thirdPartySubmitting ? (
                            <Loader2 className="size-3.5 animate-spin mr-1.5" />
                          ) : (
                            <Check className="size-3.5 mr-1.5" />
                          )}
                          Réserver pour {thirdPartyName.trim() || "un tiers"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      )}

      {/* ── Estimating Animation ── */}
      {phase === "estimating" && (
        <motion.div
          key="estimating"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col items-center justify-center py-12 space-y-4"
        >
          <div className="relative">
            <div className="size-16 rounded-full border-4 border-emerald-200 dark:border-emerald-800 border-t-emerald-500 animate-spin" />
            <Route className="size-6 text-emerald-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <div className="text-center space-y-1">
            <p className="font-semibold text-foreground">Calcul du tarif...</p>
            <p className="text-xs text-muted-foreground">Nous trouvons le meilleur itinéraire</p>
          </div>
          <div className="w-full space-y-2 px-4">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </motion.div>
      )}

      {/* ── Estimated Fare ── */}
      {phase === "estimated" && estimatedFare && (
        <motion.div
          key="estimated"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.4, type: "spring" }}
          className="space-y-4"
        >
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-foreground">Estimation</h2>
            <p className="text-xs text-muted-foreground">Détails de votre course</p>
          </div>

          <Card className="border-emerald-200 dark:border-emerald-800 overflow-hidden">
            <div className="mova-gradient px-4 py-3">
              <p className="text-center text-sm font-medium text-white/80">Tarif estimé</p>
              <motion.p
                className="text-center text-3xl font-bold text-white"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
              >
                {formatGNF(estimatedFare.fare)}
              </motion.p>
            </div>
            <CardContent className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center gap-2 bg-muted/50 rounded-lg p-2.5">
                  <Route className="size-4 text-emerald-500" />
                  <div>
                    <p className="text-[10px] text-muted-foreground">Distance</p>
                    <p className="text-sm font-semibold">{estimatedFare.distance} km</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-muted/50 rounded-lg p-2.5">
                  <Clock className="size-4 text-amber-500" />
                  <div>
                    <p className="text-[10px] text-muted-foreground">Durée</p>
                    <p className="text-sm font-semibold">{estimatedFare.duration} min</p>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <CircleDot className="size-4 text-emerald-500 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-muted-foreground">Départ</p>
                    <p className="text-sm font-medium truncate">{pickupAddress}</p>
                    {selectedPickup && (
                      <Badge variant="secondary" className="text-[10px] mt-0.5">{selectedPickup.zone}</Badge>
                    )}
                  </div>
                </div>
                <div className="ml-1.5 w-px h-4 bg-border" />
                <div className="flex items-start gap-2">
                  <CircleCheckBig className="size-4 text-amber-500 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] text-muted-foreground">Arrivée</p>
                    <p className="text-sm font-medium truncate">{dropoffAddress}</p>
                    {selectedDropoff && (
                      <Badge variant="secondary" className="text-[10px] mt-0.5">{selectedDropoff.zone}</Badge>
                    )}
                  </div>
                </div>
              </div>

              <Separator />

              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Waypoints className="size-3.5" />
                <span>{vehicleOptions.find((v) => v.type === selectedVehicleType)?.name} — {vehicleOptions.find((v) => v.type === selectedVehicleType)?.description}</span>
              </div>
            </CardContent>
          </Card>

          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => { setPhase("form"); setFareResult(null); setEstimatedFare(null); }}
            >
              <X className="size-4 mr-1.5" />
              Modifier
            </Button>
            <Button
              className="flex-[2] mova-gradient text-white font-semibold h-11 shadow-lg"
              onClick={handleConfirm}
            >
              <Check className="size-4 mr-2" />
              Confirmer la course
            </Button>
          </div>
        </motion.div>
      )}

      {/* ── Searching for Driver ── */}
      {phase === "searching" && (
        <motion.div
          key="searching"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col items-center justify-center py-12 space-y-6"
        >
          {/* Pulsing animation */}
          <div className="relative">
            <div className="size-24 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
              <div className="size-16 rounded-full bg-emerald-200 dark:bg-emerald-800/50 flex items-center justify-center animate-pulse">
                <div className="size-10 rounded-full bg-emerald-300 dark:bg-emerald-700/60 flex items-center justify-center">
                  <Car className="size-5 text-emerald-700 dark:text-emerald-300" />
                </div>
              </div>
            </div>
            {/* Expanding ring */}
            <div className="absolute inset-0 rounded-full border-2 border-emerald-400 animate-ping opacity-30" />
          </div>

          <div className="text-center space-y-2">
            <motion.p
              className="text-lg font-bold text-foreground"
              animate={{ opacity: [1, 0.5, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              Recherche de chauffeur...
            </motion.p>
            <p className="text-sm text-muted-foreground">
              Nous recherchons le chauffeur le plus proche de vous
            </p>
          </div>

          <div className="w-full max-w-xs space-y-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="size-3 animate-spin" />
              <span>Analyse des chauffeurs disponibles</span>
            </div>
            <Progress value={66} className="h-1.5" />
          </div>

          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={handleReset}>
            <X className="size-3.5 mr-1.5" />
            Annuler la recherche
          </Button>
        </motion.div>
      )}

      {/* ── Active Ride ── */}
      {phase === "active" && <ActiveRideSection onReset={handleReset} />}
    </AnimatePresence>
  )
}

// ─── Active Ride Section ──────────────────────────────────────────────────────

function ActiveRideSection({ onReset }: { onReset: () => void }) {
  const { currentRide, user } = useAppStore()
  const [eta, setEta] = useState(12)
  const [rideStatus, setRideStatus] = useState(0)
  const [showCancelDialog, setShowCancelDialog] = useState(false)

  const statusSteps = [
    { label: "Confirmé", icon: <Check className="size-3.5" /> },
    { label: "En route", icon: <Car className="size-3.5" /> },
    { label: "Arrivé", icon: <MapPin className="size-3.5" /> },
    { label: "En cours", icon: <Route className="size-3.5" /> },
    { label: "Terminé", icon: <CircleCheckBig className="size-3.5" /> },
  ]

  // Simulate status progression
  useEffect(() => {
    const timer = setTimeout(() => setRideStatus(1), 2000)
    return () => clearTimeout(timer)
  }, [])

  useEffect(() => {
    if (rideStatus === 1) {
      const timer = setTimeout(() => setRideStatus(2), 5000)
      return () => clearTimeout(timer)
    }
  }, [rideStatus])

  useEffect(() => {
    if (rideStatus === 2) {
      const timer = setTimeout(() => setRideStatus(3), 3000)
      return () => clearTimeout(timer)
    }
  }, [rideStatus])

  // ETA countdown
  useEffect(() => {
    if (eta <= 0 || rideStatus >= 3) return
    const timer = setInterval(() => {
      setEta((prev) => Math.max(0, prev - 1))
    }, 3000)
    return () => clearInterval(timer)
  }, [eta, rideStatus])

  // Auto-complete ride
  useEffect(() => {
    if (rideStatus === 3) {
      const timer = setTimeout(() => setRideStatus(4), 15000)
      return () => clearTimeout(timer)
    }
  }, [rideStatus])

  // Loyalty points on ride completion
  const loyaltyNotified = useRef(false)
  useEffect(() => {
    if (rideStatus === 4 && !loyaltyNotified.current && currentRide) {
      loyaltyNotified.current = true
      const fare = currentRide.estimatedFare || currentRide.actualFare || 5000
      const points = Math.max(5, Math.round(fare / 1000))
      // Fire-and-forget: earn loyalty points via API
      fetch('/api/mova/loyalty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user?.id || 'demo',
          action: 'earn',
          points,
          description: `Course ${currentRide.pickupAddress} → ${currentRide.dropoffAddress}`,
          referenceType: 'ride',
          referenceId: currentRide.id,
        }),
      })
        .then((res) => res.json())
        .then((json) => {
          if (json.success && json.data) {
            toast.success(`${json.data.message}`, {
              description: json.data.tierUpgraded
                ? `Nouveau niveau : ${json.data.newTierLabel}`
                : `Solde : ${json.data.newBalance.toLocaleString('fr-FR')} pts`,
              duration: 5000,
            })
          }
        })
        .catch(() => {
          // Fallback toast
          toast.success(`+${points} points gagnés !`, {
            description: 'Programme fidélité MOVA',
            duration: 4000,
          })
        })
    }
  }, [rideStatus, currentRide, user])

  const handleContactDriver = () => {
    toast.info(`📞 Appel en cours vers ${mockDriver.name}...`)
  }

  const handleShareRide = () => {
    if (navigator.share) {
      navigator.share({
        title: "MOVA — Partage de trajet",
        text: `Je suis en course avec MOVA: ${currentRide?.pickupAddress} → ${currentRide?.dropoffAddress}`,
      })
    } else {
      toast.success("Lien du trajet copié dans le presse-papiers !")
    }
  }

  const handleCancel = () => {
    setShowCancelDialog(false)
    toast.success("Course annulée avec succès.")
    onReset()
  }

  return (
    <motion.div
      key="active-ride"
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, type: "spring" }}
      className="space-y-4"
    >
      {/* ETA Banner */}
      {rideStatus < 3 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mova-gradient rounded-xl px-4 py-3 text-center"
        >
          <p className="text-white/80 text-xs">Arrivée dans</p>
          <motion.p
            className="text-2xl font-bold text-white"
            key={eta}
            initial={{ scale: 1.2 }}
            animate={{ scale: 1 }}
          >
            ~{eta} minutes
          </motion.p>
        </motion.div>
      )}

      {/* Driver Card */}
      <Card className="mova-card-hover">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Avatar className="size-12 ring-2 ring-emerald-200 dark:ring-emerald-800">
              <AvatarFallback className="bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 font-bold">
                {getInitials(mockDriver.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-semibold text-foreground truncate">{mockDriver.name}</p>
                <div className="mova-pulse-dot size-2 rounded-full bg-emerald-500" />
              </div>
              <RatingStars rating={mockDriver.rating} />
              <div className="flex items-center gap-1.5 mt-0.5">
                <Car className="size-3 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">
                  {mockDriver.vehicle.color} {mockDriver.vehicle.brand} {mockDriver.vehicle.model}
                </span>
                <Badge variant="outline" className="text-[10px] px-1.5 py-0 ml-1">
                  {mockDriver.vehicle.plate}
                </Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Status Steps */}
      <Card>
        <CardContent className="p-4">
          <p className="text-xs font-medium text-muted-foreground mb-3">Statut de la course</p>
          <div className="relative">
            <div className="absolute top-3.5 left-3.5 right-3.5 h-0.5 bg-muted rounded-full" />
            <div
              className="absolute top-3.5 left-3.5 h-0.5 bg-emerald-500 rounded-full transition-all duration-700"
              style={{ width: `${(rideStatus / (statusSteps.length - 1)) * 100}%` }}
            />
            <div className="flex justify-between relative">
              {statusSteps.map((step, i) => (
                <div key={step.label} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`size-7 rounded-full flex items-center justify-center transition-all duration-500 ${
                      i <= rideStatus
                        ? "bg-emerald-500 text-white shadow-md shadow-emerald-200 dark:shadow-emerald-900"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {i < rideStatus ? <Check className="size-3.5" /> : step.icon}
                  </div>
                  <span
                    className={`text-[10px] text-center leading-tight ${
                      i <= rideStatus
                        ? "font-medium text-emerald-700 dark:text-emerald-300"
                        : "text-muted-foreground"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Ride Details */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <p className="text-xs font-medium text-muted-foreground">Détails du trajet</p>
          <div className="space-y-2.5">
            <div className="flex items-start gap-2.5">
              <CircleDot className="size-4 text-emerald-500 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{currentRide?.pickupAddress}</p>
                <Badge variant="secondary" className="text-[10px] mt-0.5">{currentRide?.pickupZone}</Badge>
              </div>
            </div>
            <div className="ml-1.5 w-px h-5 bg-border" />
            <div className="flex items-start gap-2.5">
              <CircleCheckBig className="size-4 text-amber-500 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{currentRide?.dropoffAddress}</p>
                <Badge variant="secondary" className="text-[10px] mt-0.5">{currentRide?.dropoffZone}</Badge>
              </div>
            </div>
          </div>

          {currentRide?.distance && currentRide?.duration && (
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="text-center bg-muted/50 rounded-lg p-2">
                <p className="text-xs text-muted-foreground">Distance</p>
                <p className="text-sm font-semibold">{currentRide.distance} km</p>
              </div>
              <div className="text-center bg-muted/50 rounded-lg p-2">
                <p className="text-xs text-muted-foreground">Durée</p>
                <p className="text-sm font-semibold">{currentRide.duration} min</p>
              </div>
              <div className="text-center bg-muted/50 rounded-lg p-2">
                <p className="text-xs text-muted-foreground">Tarif</p>
                <p className="text-sm font-semibold">{formatGNF(currentRide.estimatedFare)}</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Buttons */}
      {rideStatus < 4 && (
        <div className="space-y-2">
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={handleContactDriver}
            >
              <Phone className="size-4 mr-1.5 text-emerald-500" />
              Contacter
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              onClick={handleShareRide}
            >
              <Share2 className="size-4 mr-1.5 text-amber-500" />
              Partager
            </Button>
          </div>
          {rideStatus < 2 && (
            <Button
              variant="ghost"
              className="w-full text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
              onClick={() => setShowCancelDialog(true)}
            >
              <X className="size-4 mr-1.5" />
              Annuler la course
            </Button>
          )}
        </div>
      )}

      {/* Completed State */}
      {rideStatus === 4 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-3"
        >
          <Card className="border-emerald-200 dark:border-emerald-800">
            <CardContent className="p-4 text-center space-y-3">
              <div className="mx-auto size-14 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                <CircleCheckBig className="size-7 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="font-bold text-foreground text-lg">Course terminée !</p>
                <p className="text-xs text-muted-foreground mt-0.5">Merci d&apos;avoir voyagé avec MOVA</p>
              </div>
              {currentRide && (
                <div className="bg-muted/50 rounded-xl p-3 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Montant</span>
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">
                      {formatGNF(currentRide.estimatedFare)}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Distance</span>
                    <span className="font-medium">{currentRide.distance} km</span>
                  </div>
                </div>
              )}
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Comment était votre course ?</p>
                <div className="flex justify-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => toast.success(`Merci pour votre note de ${star} étoiles !`)}
                      className="p-1 hover:scale-110 transition-transform"
                    >
                      <Star className="size-6 text-muted-foreground hover:text-amber-400 hover:fill-amber-400 transition-colors" />
                    </button>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
          <Button className="w-full mova-gradient text-white font-semibold" onClick={onReset}>
            <Car className="size-4 mr-2" />
            Nouvelle course
          </Button>
        </motion.div>
      )}

      {/* Cancel Dialog */}
      <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CircleAlert className="size-5 text-red-500" />
              Annuler la course
            </DialogTitle>
            <DialogDescription>
              Êtes-vous sûr de vouloir annuler cette course ? Des frais d&apos;annulation pourraient s&apos;appliquer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setShowCancelDialog(false)}>
              Continuer la course
            </Button>
            <Button variant="destructive" onClick={handleCancel}>
              Confirmer l&apos;annulation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}

// ─── Ride History Section ─────────────────────────────────────────────────────

function RideHistorySection() {
  const { rideHistory, setRideHistory } = useAppStore()
  const [filter, setFilter] = useState("all")
  const [isLoadingHistory, setIsLoadingHistory] = useState(false)

  // Initialize history with mock data if empty
  useEffect(() => {
    if (rideHistory.length === 0) {
      setRideHistory(mockHistory)
    }
  }, [rideHistory, setRideHistory])

  const displayHistory = rideHistory.length > 0 ? rideHistory : mockHistory

  const now = new Date()
  const startOfWeek = new Date(now)
  startOfWeek.setDate(now.getDate() - now.getDay())
  startOfWeek.setHours(0, 0, 0, 0)
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const filteredRides = displayHistory.filter((ride) => {
    const rideDate = new Date(ride.createdAt)
    switch (filter) {
      case "all":
        return true
      case "completed":
        return ride.status === "completed"
      case "cancelled":
        return ride.status === "cancelled"
      case "week":
        return rideDate >= startOfWeek
      case "month":
        return rideDate >= startOfMonth
      default:
        return true
    }
  })

  // Compute counts per filter
  const filterCounts = {
    all: displayHistory.length,
    week: displayHistory.filter((r) => new Date(r.createdAt) >= startOfWeek).length,
    month: displayHistory.filter((r) => new Date(r.createdAt) >= startOfMonth).length,
    cancelled: displayHistory.filter((r) => r.status === "cancelled").length,
  }

  const filterChips = [
    { id: "all", label: "Toutes" },
    { id: "week", label: "Cette semaine" },
    { id: "month", label: "Ce mois" },
    { id: "cancelled", label: "Annulées" },
  ] as const

  const handleRefresh = useCallback(() => {
    setIsLoadingHistory(true)
    setTimeout(() => {
      setIsLoadingHistory(false)
      toast.success("Historique mis à jour")
    }, 1200)
  }, [])

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-4"
    >
      <div className="space-y-1">
        <h2 className="text-lg font-bold text-foreground">Mes courses</h2>
        <p className="text-xs text-muted-foreground">Historique de vos trajets</p>
      </div>

      {/* Filter Chips with Counts */}
      <div className="flex flex-wrap gap-2">
        {filterChips.map((chip) => {
          const count = filterCounts[chip.id] ?? 0
          const isActive = filter === chip.id
          return (
            <button
              key={chip.id}
              onClick={() => setFilter(chip.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 ${
                isActive
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300 ring-1 ring-emerald-300 dark:ring-emerald-700"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {chip.label}
              <span className={`text-[10px] min-w-[16px] text-center px-1 py-0 rounded-full ${
                isActive
                  ? "bg-emerald-200 dark:bg-emerald-800 text-emerald-800 dark:text-emerald-200"
                  : "bg-background text-muted-foreground"
              }`}>
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Ride List */}
      <PullToRefresh isRefreshing={isLoadingHistory} onRefresh={handleRefresh}>
        <ScrollArea className="max-h-[calc(100vh-18rem)]">
          {isLoadingHistory ? (
            <div className="space-y-3 pb-2">
              <CardSkeleton />
              <CardSkeleton />
              <CardSkeleton />
            </div>
          ) : filteredRides.length === 0 ? (
            <EmptyState
              icon={CarFront}
              title="Aucune course pour le moment"
              description="Vos courses apparaîtront ici après votre premier trajet"
              actionLabel="Réservez votre première course !"
              onAction={() => setFilter("all")}
              variant="gradient"
            />
          ) : (
            <div className="space-y-2.5 pb-2">
              <AnimatePresence>
                {filteredRides.map((ride, index) => {
                  const statusConf = getStatusConfig(ride.status)
                  return (
                    <motion.div
                      key={ride.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <Card className="mova-card-hover overflow-hidden">
                        <CardContent className="p-3.5 space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex-1 min-w-0 space-y-1.5">
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-muted-foreground">
                                  {formatDate(ride.createdAt)}
                                </span>
                                <Badge className={`text-[10px] px-1.5 py-0 border-0 ${statusConf.color}`}>
                                  {statusConf.label}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-1.5 text-sm">
                                <MapPin className="size-3.5 text-emerald-500 shrink-0" />
                                <span className="truncate font-medium">{ride.pickupAddress}</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-sm ml-3">
                                <MoveRight className="size-3 text-muted-foreground shrink-0" />
                                <span className="truncate text-muted-foreground">{ride.dropoffAddress}</span>
                              </div>
                              {ride.passengerNote && (
                                <p className="text-[10px] text-amber-600 dark:text-amber-400 truncate italic">
                                  {ride.passengerNote}
                                </p>
                              )}
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-sm font-bold text-foreground">
                                {ride.actualFare ? formatGNF(ride.actualFare) : formatGNF(ride.estimatedFare)}
                              </p>
                              {ride.distance && (
                                <p className="text-[10px] text-muted-foreground mt-0.5">{ride.distance} km</p>
                              )}
                              {ride.passengerRating && (
                                <div className="flex items-center gap-0.5 justify-end mt-0.5">
                                  <Star className="size-2.5 fill-amber-400 text-amber-400" />
                                  <span className="text-[10px] font-medium">{ride.passengerRating}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>
          )}
        </ScrollArea>
      </PullToRefresh>
    </motion.div>
  )
}

// ─── Profile Section ─────────────────────────────────────────────────────────

function ProfileSection() {
  const { user, logout, rideHistory, setRideHistory } = useAppStore()
  const [notifications, setNotifications] = useState(true)
  const [language, setLanguage] = useState("fr")
  const { setTheme } = useTheme()

  const displayHistory = rideHistory.length > 0 ? rideHistory : mockHistory
  const completedRides = displayHistory.filter((r) => r.status === "completed")
  const avgRating = completedRides.length > 0
    ? completedRides.reduce((sum, r) => sum + (r.passengerRating || 0), 0) / completedRides.length
    : user?.rating || 0

  // Zone frequency calculation
  const zoneCount: Record<string, number> = {}
  displayHistory.forEach((r) => {
    zoneCount[r.pickupZone] = (zoneCount[r.pickupZone] || 0) + 1
    zoneCount[r.dropoffZone] = (zoneCount[r.dropoffZone] || 0) + 1
  })
  const favoriteZone = Object.entries(zoneCount).sort((a, b) => b[1] - a[1])[0]?.[0] || user?.zone || "—"

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-5"
    >
      {/* Profile Header */}
      <div className="flex flex-col items-center text-center space-y-3 pt-2">
        <Avatar className="size-20 ring-4 ring-emerald-200 dark:ring-emerald-800 shadow-lg">
          <AvatarFallback className="bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 text-xl font-bold">
            {user ? getInitials(user.name) : "?"}
          </AvatarFallback>
        </Avatar>
        <div>
          <h2 className="text-xl font-bold text-foreground">{user?.name || "Passager"}</h2>
          <p className="text-sm text-muted-foreground">{user?.email}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{user?.phone}</p>
        </div>
        {user?.rating && <RatingStars rating={user.rating} size="md" />}
      </div>

      <Separator />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="text-center mova-card-hover">
          <CardContent className="p-3 space-y-1">
            <History className="size-5 text-emerald-500 mx-auto" />
            <p className="text-lg font-bold text-foreground">{completedRides.length}</p>
            <p className="text-[10px] text-muted-foreground">Courses</p>
          </CardContent>
        </Card>
        <Card className="text-center mova-card-hover">
          <CardContent className="p-3 space-y-1">
            <Star className="size-5 text-amber-500 mx-auto" />
            <p className="text-lg font-bold text-foreground">{avgRating.toFixed(1)}</p>
            <p className="text-[10px] text-muted-foreground">Note moyenne</p>
          </CardContent>
        </Card>
        <Card className="text-center mova-card-hover">
          <CardContent className="p-3 space-y-1">
            <MapPin className="size-5 text-emerald-500 mx-auto" />
            <p className="text-lg font-bold text-foreground">{favoriteZone}</p>
            <p className="text-[10px] text-muted-foreground">Zone favorite</p>
          </CardContent>
        </Card>
      </div>

      <Separator />

      {/* Ride Preferences */}
      <PreferencesSection />

      <Separator />

      {/* Settings */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
          <TrendingUp className="size-4 text-muted-foreground" />
          Paramètres
        </h3>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="size-8 rounded-lg bg-muted flex items-center justify-center">
                <Bell className="size-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium">Notifications</p>
                <p className="text-[10px] text-muted-foreground">Alertes de course et promotions</p>
              </div>
            </div>
            <Switch
              checked={notifications}
              onCheckedChange={setNotifications}
            />
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="size-8 rounded-lg bg-muted flex items-center justify-center">
                <Globe className="size-4 text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium">Langue</p>
                <p className="text-[10px] text-muted-foreground">Langue de l&apos;application</p>
              </div>
            </div>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fr">Français</SelectItem>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="ar">العربية</SelectItem>
                <SelectItem value="nqo">N&apos;ko</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Separator />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="size-8 rounded-lg bg-muted flex items-center justify-center">
                <Sun className="size-4 text-muted-foreground dark:hidden" />
                <Moon className="size-4 text-muted-foreground hidden dark:block" />
              </div>
              <div>
                <p className="text-sm font-medium">Thème</p>
                <p className="text-[10px] text-muted-foreground">Apparence de l&apos;interface</p>
              </div>
            </div>
            <Select
              defaultValue="system"
              onValueChange={(v) => setTheme(v)}
            >
              <SelectTrigger className="w-28">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Clair</SelectItem>
                <SelectItem value="dark">Sombre</SelectItem>
                <SelectItem value="system">Système</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      <Separator />

      {/* Logout */}
      <Button
        variant="outline"
        className="w-full text-red-500 border-red-200 dark:border-red-900 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600"
        onClick={() => {
          logout()
          toast.success("Déconnexion réussie. À bientôt !")
        }}
      >
        <LogOut className="size-4 mr-2" />
        Se déconnecter
      </Button>
    </motion.div>
  )
}

// ─── Top Navigation Bar ──────────────────────────────────────────────────────

function TopNavBar({
  activeTab,
  setActiveTab,
}: {
  activeTab: string
  setActiveTab: (tab: string) => void
}) {
  const { user, logout } = useAppStore()
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    requestAnimationFrame(() => setMounted(true))
  }, [])

  return (
    <header className="h-16 flex items-center justify-between px-4 lg:px-6 border-b bg-background/80 backdrop-blur-lg sticky top-0 z-30">
      {/* Logo */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="size-8 rounded-lg mova-gradient flex items-center justify-center shadow-md">
            <Car className="size-4 text-white" />
          </div>
          <span className="text-xl font-extrabold mova-gradient-text tracking-tight">MOVA</span>
        </div>
      </div>

      {/* Desktop Tabs */}
      <nav className="hidden md:flex items-center">
        <div className="flex items-center bg-muted rounded-lg p-1">
          {[
            { id: "booking", label: "Réserver", icon: <Car className="size-3.5" /> },
            { id: "history", label: "Mes courses", icon: <History className="size-3.5" /> },
            { id: "profile", label: "Profil", icon: <UserIcon className="size-3.5" /> },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-sm font-medium transition-all duration-200 ${
                activeTab === tab.id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Right Actions */}
      <div className="flex items-center gap-2">
        {/* Theme Toggle */}
        {mounted && (
          <Button
            variant="ghost"
            size="icon"
            className="size-9"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun className="size-4 text-amber-400" /> : <Moon className="size-4" />}
          </Button>
        )}

        {/* User Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-9 w-9 rounded-full">
              <Avatar className="size-8 ring-2 ring-emerald-200 dark:ring-emerald-800">
                <AvatarFallback className="bg-emerald-100 dark:bg-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                  {user ? getInitials(user.name) : "?"}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium">{user?.name || "Passager"}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => setActiveTab("profile")} className="cursor-pointer">
              <UserIcon className="size-4 mr-2" />
              Mon profil
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setActiveTab("history")} className="cursor-pointer">
              <History className="size-4 mr-2" />
              Mes courses
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => { logout(); toast.success("Déconnexion réussie.") }}
              variant="destructive"
              className="cursor-pointer"
            >
              <LogOut className="size-4 mr-2" />
              Se déconnecter
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}

// ─── Mobile Bottom Nav ────────────────────────────────────────────────────────

function MobileBottomNav({
  activeTab,
  setActiveTab,
}: {
  activeTab: string
  setActiveTab: (tab: string) => void
}) {
  const tabs = [
    { id: "booking", label: "Réserver", icon: Car },
    { id: "history", label: "Courses", icon: History },
    { id: "profile", label: "Profil", icon: UserIcon },
  ]

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-lg border-t z-30 safe-area-bottom">
      <div className="flex items-center justify-around py-2">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center gap-0.5 px-4 py-1.5 rounded-lg transition-all duration-200 ${
                isActive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-muted-foreground"
              }`}
            >
              <div className={`p-1 rounded-lg ${isActive ? "bg-emerald-100 dark:bg-emerald-900/40" : ""}`}>
                <Icon className="size-5" />
              </div>
              <span className={`text-[10px] font-medium ${isActive ? "text-emerald-700 dark:text-emerald-300" : ""}`}>
                {tab.label}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ─── Mobile Booking Sheet ────────────────────────────────────────────────────

function MobileBookingSheet({
  phase,
  setPhase,
  estimatedFare,
  setFareResult,
  children,
}: {
  phase: BookingPhase
  setPhase: (p: BookingPhase) => void
  estimatedFare: { fare: number; distance: number; duration: number } | null
  setFareResult: (f: { fare: number; distance: number; duration: number }) => void
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(true)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="bottom" className="h-[85vh] rounded-t-2xl">
        <SheetHeader className="pb-2">
          <SheetTitle className="sr-only">Formulaire de réservation</SheetTitle>
          <SheetDescription className="sr-only">Réservez votre course MOVA</SheetDescription>
          <div className="flex items-center justify-center pt-1 pb-2">
            <div className="w-10 h-1 rounded-full bg-muted-foreground/20" />
          </div>
        </SheetHeader>
        <ScrollArea className="flex-1 px-4 pb-20 mova-scrollbar">
          {children}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  )
}

// ─── Main PassengerView Component ────────────────────────────────────────────

export default function PassengerView() {
  const [activeTab, setActiveTab] = useState("booking")
  const [bookingPhase, setBookingPhase] = useState<BookingPhase>("form")
  const [fareResult, setFareResult] = useState<{
    fare: number
    distance: number
    duration: number
  } | null>(null)
  const [isMobile, setIsMobile] = useState(false)
  const [preferences, setPreferences] = useState<RidePreferences>(defaultPreferences)

  // Load preferences on mount
  useEffect(() => {
    setPreferences(loadPreferences())
  }, [])

  // Detect mobile
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener("resize", check)
    return () => window.removeEventListener("resize", check)
  }, [])

  // When switching to booking tab, reset booking phase if no active ride
  useEffect(() => {
    if (activeTab === "booking") {
      const { currentRide } = useAppStore.getState()
      if (!currentRide) {
        setBookingPhase("form")
        setFareResult(null)
      } else {
        setBookingPhase("active")
      }
    }
  }, [activeTab])

  // Listen for preference changes via custom event
  useEffect(() => {
    const handler = () => setPreferences(loadPreferences())
    window.addEventListener("mova:preferences-changed", handler)
    return () => window.removeEventListener("mova:preferences-changed", handler)
  }, [])

  // Map coordinates from store
  const { pickupAddress, dropoffAddress, currentRide } = useAppStore()

  // Resolve location coords from address name
  const pickupCoord = useMemo(() => {
    const addr = bookingPhase === "active" && currentRide
      ? currentRide.pickupAddress
      : pickupAddress
    const loc = locations.find((l) => l.name === addr)
    return loc ? { lat: loc.lat, lng: loc.lng, name: loc.name } : null
  }, [pickupAddress, currentRide, bookingPhase])

  const dropoffCoord = useMemo(() => {
    const addr = bookingPhase === "active" && currentRide
      ? currentRide.dropoffAddress
      : dropoffAddress
    const loc = locations.find((l) => l.name === addr)
    return loc ? { lat: loc.lat, lng: loc.lng, name: loc.name } : null
  }, [dropoffAddress, currentRide, bookingPhase])

  // Simulated driver location (near pickup when active)
  const driverCoord = useMemo(() => {
    if (bookingPhase !== "active" || !pickupCoord) return null
    // Simulate driver a bit away from pickup
    return {
      lat: pickupCoord.lat + (Math.random() - 0.5) * 0.008,
      lng: pickupCoord.lng + (Math.random() - 0.5) * 0.008,
    }
  }, [bookingPhase, pickupCoord])

  // Simulated nearby drivers (when searching or on map)
  const nearbyDriversList = useMemo(() => {
    const center = pickupCoord || { lat: 9.6412, lng: -13.5784 }
    if (bookingPhase === "form") {
      return Array.from({ length: 6 }, (_, i) => ({
        id: `nearby-${i}`,
        lat: center.lat + (Math.random() - 0.5) * 0.02,
        lng: center.lng + (Math.random() - 0.5) * 0.02,
      }))
    }
    if (bookingPhase === "searching") {
      return Array.from({ length: 4 }, (_, i) => ({
        id: `nearby-${i}`,
        lat: center.lat + (Math.random() - 0.5) * 0.015,
        lng: center.lng + (Math.random() - 0.5) * 0.015,
      }))
    }
    return null
  }, [bookingPhase, pickupCoord])

  const bookingFormProps = {
    phase: bookingPhase,
    setPhase: setBookingPhase,
    estimatedFare: fareResult,
    setFareResult,
    preferences,
  }

  // Mobile Layout: Full map + bottom sheet
  if (isMobile) {
    return (
      <div className="h-[calc(100vh-4rem)] flex flex-col">
        <TopNavBar activeTab={activeTab} setActiveTab={setActiveTab} />

        {/* Map takes full space */}
        <div className="flex-1 relative">
          <MovaMap pickup={pickupCoord} dropoff={dropoffCoord} driverLocation={driverCoord} nearbyDrivers={nearbyDriversList} className="absolute inset-0 h-full w-full" />

          {/* Floating active ride info when active */}
          {bookingPhase === "active" && activeTab === "booking" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute bottom-20 left-4 right-4 mova-glass rounded-xl p-3 shadow-lg"
            >
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-full bg-emerald-500 flex items-center justify-center">
                  <Car className="size-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">Course en cours</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {useAppStore.getState().currentRide?.pickupAddress} → {useAppStore.getState().currentRide?.dropoffAddress}
                  </p>
                </div>
                <div className="mova-pulse-dot size-3 rounded-full bg-emerald-500" />
              </div>
            </motion.div>
          )}

          {/* Sheet for mobile */}
          {(activeTab === "booking" && bookingPhase !== "active") && (
            <MobileBookingSheet
              phase={bookingPhase}
              setPhase={setBookingPhase}
              estimatedFare={fareResult}
              setFareResult={setFareResult}
            >
              <BookingForm {...bookingFormProps} />
            </MobileBookingSheet>
          )}

          {/* Mobile sheet for active ride */}
          {activeTab === "booking" && bookingPhase === "active" && (
            <MobileBookingSheet
              phase={bookingPhase}
              setPhase={setBookingPhase}
              estimatedFare={fareResult}
              setFareResult={setFareResult}
            >
              <ActiveRideSection onReset={() => {
                setBookingPhase("form")
                setFareResult(null)
                useAppStore.getState().setCurrentRide(null)
              }} />
            </MobileBookingSheet>
          )}

          {/* Mobile sheet for history */}
          {activeTab === "history" && (
            <MobileBookingSheet
              phase={bookingPhase}
              setPhase={setBookingPhase}
              estimatedFare={fareResult}
              setFareResult={setFareResult}
            >
              <RideHistorySection />
            </MobileBookingSheet>
          )}

          {/* Mobile sheet for profile */}
          {activeTab === "profile" && (
            <MobileBookingSheet
              phase={bookingPhase}
              setPhase={setBookingPhase}
              estimatedFare={fareResult}
              setFareResult={setFareResult}
            >
              <ProfileSection />
            </MobileBookingSheet>
          )}
        </div>

        <MobileBottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
      </div>
    )
  }

  // Desktop Layout: Map left + Panel right
  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col">
      <TopNavBar activeTab={activeTab} setActiveTab={setActiveTab} />

      <div className="flex-1 flex overflow-hidden">
        {/* Left: Map */}
        <div className="w-[60%] relative">
          <MovaMap pickup={pickupCoord} dropoff={dropoffCoord} driverLocation={driverCoord} nearbyDrivers={nearbyDriversList} className="absolute inset-0 h-full w-full" />

          {/* Floating ETA when active */}
          {bookingPhase === "active" && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="absolute top-4 left-4 mova-glass rounded-xl px-4 py-3 shadow-lg"
            >
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-full bg-emerald-500 flex items-center justify-center shadow-md">
                  <Car className="size-5 text-white" />
                </div>
                <div>
                  <p className="text-sm font-bold text-foreground">Course en cours</p>
                  <p className="text-xs text-muted-foreground">
                    Votre chauffeur arrive...
                  </p>
                </div>
                <div className="mova-pulse-dot size-3 rounded-full bg-emerald-500 ml-2" />
              </div>
            </motion.div>
          )}
        </div>

        {/* Right: Panel */}
        <div className="w-[40%] border-l bg-background flex flex-col">
          <ScrollArea className="flex-1 mova-scrollbar">
            <div className="p-5 lg:p-6 max-h-[calc(100vh-4rem)]">
              <AnimatePresence mode="wait">
                {activeTab === "booking" && (
                  <motion.div
                    key="booking-panel"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.2 }}
                  >
                    <BookingForm {...bookingFormProps} />
                  </motion.div>
                )}
                {activeTab === "history" && (
                  <motion.div
                    key="history-panel"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.2 }}
                  >
                    <RideHistorySection />
                  </motion.div>
                )}
                {activeTab === "profile" && (
                  <motion.div
                    key="profile-panel"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ProfileSection />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </ScrollArea>
        </div>
      </div>
    </div>
  )
}
