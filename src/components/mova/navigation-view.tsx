'use client'

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppStore } from '@/lib/mova/store'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ArrowLeft, MapPin, Search, Navigation, Footprints,
  Car, Clock, Route, AlertCircle, ChevronRight,
  Compass, Building2, Plane, Hospital, ShoppingBag, Home,
  ChevronUp, ChevronDown, LocateFixed, Volume2, RotateCcw,
  Star, Heart, Trash2, Crosshair, Bike, Timer, Gauge,
  CircleCheck, Share2, Eye, EyeOff, X, Info, Waypoints,
  Navigation as NavigationArrow, RefreshCw,
} from 'lucide-react'

// ── Types ──────────────────────────────────────────────────

type TransportMode = 'walking' | 'car' | 'moto'

interface Coordinates {
  lat: number
  lng: number
}

interface Destination {
  id: string
  name: string
  icon: React.ReactNode
  address: string
  coords: Coordinates
  description: string
}

interface DirectionStep {
  instruction: string
  direction: 'right' | 'left' | 'straight' | 'arrived'
  distance: number // meters
  duration: number // seconds
  roadName: string
}

interface RouteInfo {
  totalDistance: number // meters
  totalDuration: number // seconds
  steps: DirectionStep[]
}

interface FavoriteDestination {
  id: string
  destination: Destination
  savedAt: string
}

// ── Constants ──────────────────────────────────────────────

const CONAKRY_CENTER: Coordinates = { lat: 9.5092, lng: -13.7122 }

const SPEED_KMH: Record<TransportMode, number> = {
  walking: 5,
  car: 30,
  moto: 35,
}

const TRANSPORT_MODES: {
  id: TransportMode
  label: string
  icon: React.ReactNode
}[] = [
  { id: 'walking', label: 'Marche', icon: <Footprints className="h-5 w-5" /> },
  { id: 'moto', label: 'Moto', icon: <Bike className="h-5 w-5" /> },
  { id: 'car', label: 'Voiture', icon: <Car className="h-5 w-5" /> },
]

const POPULAR_DESTINATIONS: Destination[] = [
  {
    id: 'matam',
    name: 'Gare de Matam',
    icon: <Building2 className="h-4 w-4" />,
    address: 'Matam, Conakry',
    coords: { lat: 9.524, lng: -13.692 },
    description: 'Gare routière principale',
  },
  {
    id: 'grand-marche',
    name: 'Grand Marché',
    icon: <ShoppingBag className="h-4 w-4" />,
    address: 'Kaloum, Conakry',
    coords: { lat: 9.511, lng: -13.715 },
    description: 'Marché central de Conakry',
  },
  {
    id: 'gbessia',
    name: 'Aéroport Gbessia',
    icon: <Plane className="h-4 w-4" />,
    address: 'Gbessia, Conakry',
    coords: { lat: 9.555, lng: -13.619 },
    description: 'Aéroport international',
  },
  {
    id: 'nongo',
    name: 'Université Nongo',
    icon: <Building2 className="h-4 w-4" />,
    address: 'Ratoma, Conakry',
    coords: { lat: 9.583, lng: -13.638 },
    description: 'Campus universitaire',
  },
  {
    id: 'ignace-deen',
    name: 'Hôpital Ignace Deen',
    icon: <Hospital className="h-4 w-4" />,
    address: 'Kaloum, Conakry',
    coords: { lat: 9.509, lng: -13.713 },
    description: 'Hôpital national',
  },
  {
    id: 'palais-peuple',
    name: 'Palais du Peuple',
    icon: <Building2 className="h-4 w-4" />,
    address: 'Dixinn, Conakry',
    coords: { lat: 9.523, lng: -13.695 },
    description: 'Siège de l\'Assemblée Nationale',
  },
]

const CONAKRY_ZONES = [
  { name: 'Kaloum', coords: { lat: 9.511, lng: -13.715 } },
  { name: 'Dixinn', coords: { lat: 9.523, lng: -13.695 } },
  { name: 'Matam', coords: { lat: 9.524, lng: -13.692 } },
  { name: 'Ratoma', coords: { lat: 9.55, lng: -13.66 } },
  { name: 'Matoto', coords: { lat: 9.57, lng: -13.63 } },
]

// ── Helpers ────────────────────────────────────────────────

/**
 * Haversine formula: calculate distance between two coordinates in meters
 */
function haversineDistance(a: Coordinates, b: Coordinates): number {
  const R = 6371000 // Earth radius in meters
  const toRad = (deg: number) => (deg * Math.PI) / 180

  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const sin1 = Math.sin(dLat / 2)
  const sin2 = Math.sin(dLng / 2)
  const calc =
    sin1 * sin1 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * sin2 * sin2

  return R * 2 * Math.atan2(Math.sqrt(calc), Math.sqrt(1 - calc))
}

/**
 * Calculate initial bearing between two points (for compass)
 */
function calculateBearing(from: Coordinates, to: Coordinates): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const toDeg = (rad: number) => (rad * 180) / Math.PI

  const dLng = toRad(to.lng - from.lng)
  const y = Math.sin(dLng) * Math.cos(toRad(to.lat))
  const x =
    Math.cos(toRad(from.lat)) * Math.sin(toRad(to.lat)) -
    Math.sin(toRad(from.lat)) *
      Math.cos(toRad(to.lat)) *
      Math.cos(dLng)

  return (toDeg(Math.atan2(y, x)) + 360) % 360
}

function getCardinalDirection(bearing: number): string {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO']
  return directions[Math.round(bearing / 45) % 8]
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toFixed(1)} km`
}

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${Math.round(seconds)}s`
  const mins = Math.floor(seconds / 60)
  if (mins < 60) return `${mins} min`
  const hours = Math.floor(mins / 60)
  const remainMins = mins % 60
  return `${hours}h${remainMins > 0 ? `${remainMins}min` : ''}`
}

function formatArrivalTime(seconds: number): string {
  const now = new Date()
  const arrival = new Date(now.getTime() + seconds * 1000)
  return arrival.toLocaleTimeString('fr-FR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function generateSteps(from: Coordinates, to: Coordinates): DirectionStep[] {
  const totalDist = haversineDistance(from, to)
  const steps: DirectionStep[] = []
  const bearing = calculateBearing(from, to)

  // Simulate realistic turn-by-turn directions
  const roadNames = [
    'Avenue de la République',
    'Boulevard du Commerce',
    'Route de Niger',
    'Avenue Kwame N\'Krumah',
    'Rue du Port',
    'Boulevard Jean-Paul II',
  ]

  // Generate 3-6 steps based on distance
  const numSteps = Math.max(3, Math.min(6, Math.floor(totalDist / 500)))
  let remainingDist = totalDist
  let currentBearing = bearing

  for (let i = 0; i < numSteps; i++) {
    const segDist =
      i === numSteps - 1
        ? remainingDist
        : remainingDist / (numSteps - i) * (0.6 + Math.random() * 0.4)
    remainingDist -= segDist

    const isLast = i === numSteps - 1
    const isSecondLast = i === numSteps - 2

    let direction: DirectionStep['direction']
    let instruction: string

    if (isLast) {
      direction = 'arrived'
      instruction = 'Vous êtes arrivé à destination'
    } else if (isSecondLast) {
      direction = Math.random() > 0.5 ? 'right' : 'left'
      instruction = `Tournez à ${direction === 'right' ? 'droite' : 'gauche'} vers ${roadNames[(i + 1) % roadNames.length]}`
    } else if (i === 0) {
      direction = 'straight'
      instruction = `Suivez ${roadNames[0]} vers le nord`
    } else {
      const turnRoll = Math.random()
      if (turnRoll < 0.3) direction = 'left'
      else if (turnRoll < 0.6) direction = 'right'
      else direction = 'straight'

      const road = roadNames[i % roadNames.length]
      if (direction === 'straight') {
        instruction = `Continuez tout droit sur ${road}`
      } else {
        instruction = `Tournez à ${direction === 'right' ? 'droite' : 'gauche'} sur ${road}`
      }
    }

    const speed = 15 + Math.random() * 25 // m/s for segments
    const segDuration = segDist / speed

    steps.push({
      instruction,
      direction,
      distance: Math.round(segDist),
      duration: Math.round(segDuration),
      roadName: roadNames[i % roadNames.length],
    })

    // Randomly adjust bearing
    currentBearing += (Math.random() - 0.5) * 30
  }

  return steps
}

function generateRouteInfo(
  from: Coordinates,
  to: Coordinates,
  mode: TransportMode
): RouteInfo {
  // Direct distance
  const directDist = haversineDistance(from, to)
  // Road distance is usually 1.3-1.5x direct
  const roadFactor = 1.3 + Math.random() * 0.2
  const totalDistance = directDist * roadFactor

  // Duration based on mode
  const speedMs = SPEED_KMH[mode] * 1000 / 3600
  const totalDuration = totalDistance / speedMs

  const steps = generateSteps(from, to)
  // Adjust step durations based on mode
  const modeFactor = SPEED_KMH[mode] / 30
  steps.forEach((step) => {
    step.duration = Math.round(step.duration / modeFactor)
  })

  return {
    totalDistance: Math.round(totalDistance),
    totalDuration: Math.round(totalDuration),
    steps,
  }
}

// ── Sub-components ─────────────────────────────────────────

function ConakryMap({
  userPosition,
  destinationPos,
  isNavigating,
  heading,
}: {
  userPosition: Coordinates | null
  destinationPos: Coordinates | null
  isNavigating: boolean
  heading: number
}) {
  const containerRef = useRef<HTMLDivElement>(null)

  // Convert lat/lng to percentage positions on the map grid
  function toMapPos(coords: Coordinates): { x: number; y: number } {
    const bounds = {
      minLat: 9.48,
      maxLat: 9.60,
      minLng: -13.75,
      maxLng: -13.58,
    }
    const x =
      ((coords.lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * 100
    const y =
      ((bounds.maxLat - coords.lat) / (bounds.maxLat - bounds.minLat)) * 100
    return {
      x: Math.max(5, Math.min(95, x)),
      y: Math.max(5, Math.min(95, y)),
    }
  }

  const userPos = userPosition ? toMapPos(userPosition) : { x: 50, y: 50 }
  const destPos = destinationPos
    ? toMapPos(destinationPos)
    : null

  // Generate a route path between two points
  const routePath = useMemo(() => {
    if (!destPos) return null
    const midX = (userPos.x + destPos.x) / 2
    const midY = (userPos.y + destPos.y) / 2 - 8
    return `M ${userPos.x} ${userPos.y} Q ${midX} ${midY} ${destPos.x} ${destPos.y}`
  }, [userPos, destPos])

  return (
    <div
      ref={containerRef}
      className="relative bg-gradient-to-br from-emerald-50 via-teal-50/50 to-cyan-50 dark:from-emerald-950/30 dark:via-emerald-900/20 dark:to-cyan-950/30 h-[55vh] rounded-2xl overflow-hidden border border-emerald-200/50 dark:border-emerald-800/30"
    >
      {/* SVG Grid - Simulated map */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Grid lines */}
        <defs>
          <pattern
            id="map-grid-small"
            x="0"
            y="0"
            width="25"
            height="25"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 25 0 L 0 0 0 25"
              fill="none"
              stroke="rgb(16 185 129)"
              strokeWidth="0.3"
              opacity="0.15"
            />
          </pattern>
          <pattern
            id="map-grid-large"
            x="0"
            y="0"
            width="100"
            height="100"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 100 0 L 0 0 0 100"
              fill="none"
              stroke="rgb(16 185 129)"
              strokeWidth="0.5"
              opacity="0.2"
            />
          </pattern>
          {/* Water pattern */}
          <pattern
            id="water-pattern"
            x="0"
            y="0"
            width="60"
            height="60"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 0 30 Q 15 25 30 30 T 60 30"
              fill="none"
              stroke="rgb(59 130 246)"
              strokeWidth="0.5"
              opacity="0.15"
            />
          </pattern>
        </defs>

        <rect width="100%" height="100%" fill="url(#map-grid-small)" />
        <rect width="100%" height="100%" fill="url(#map-grid-large)" />

        {/* Simulated roads */}
        {/* Horizontal main roads */}
        <line x1="5%" y1="25%" x2="95%" y2="25%" stroke="#94a3b8" strokeWidth="1.5" opacity="0.25" />
        <line x1="5%" y1="50%" x2="95%" y2="50%" stroke="#94a3b8" strokeWidth="2.5" opacity="0.3" />
        <line x1="5%" y1="75%" x2="95%" y2="75%" stroke="#94a3b8" strokeWidth="1.5" opacity="0.25" />
        {/* Vertical main roads */}
        <line x1="20%" y1="5%" x2="20%" y2="95%" stroke="#94a3b8" strokeWidth="1.5" opacity="0.25" />
        <line x1="50%" y1="5%" x2="50%" y2="95%" stroke="#94a3b8" strokeWidth="2.5" opacity="0.3" />
        <line x1="80%" y1="5%" x2="80%" y2="95%" stroke="#94a3b8" strokeWidth="1.5" opacity="0.25" />
        {/* Diagonal road */}
        <line x1="10%" y1="80%" x2="70%" y2="15%" stroke="#94a3b8" strokeWidth="1.5" opacity="0.2" />

        {/* Water area (right side - Atlantic) */}
        <rect x="85%" y="0%" width="15%" height="100%" fill="url(#water-pattern)" />
        <rect x="80%" y="10%" width="20%" height="30%" fill="url(#water-pattern)" rx="10" />

        {/* Zone labels */}
        {CONAKRY_ZONES.map((zone) => {
          const pos = toMapPos(zone.coords)
          return (
            <g key={zone.name}>
              <circle
                cx={`${pos.x}%`}
                cy={`${pos.y}%`}
                r="8"
                fill="rgb(16 185 129)"
                opacity="0.08"
              />
              <text
                x={`${pos.x}%`}
                y={`${pos.y}%`}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-emerald-500 dark:fill-emerald-400"
                fontSize="6"
                fontWeight="600"
                opacity="0.5"
              >
                {zone.name}
              </text>
            </g>
          )
        })}

        {/* Route line */}
        {isNavigating && routePath && (
          <motion.path
            d={routePath}
            fill="none"
            stroke="#f59e0b"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="8 5"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 1.5, ease: 'easeInOut' }}
          />
        )}
      </svg>

      {/* User position marker */}
      <motion.div
        className="absolute z-20"
        style={{
          left: `${userPos.x}%`,
          top: `${userPos.y}%`,
          transform: 'translate(-50%, -50%)',
        }}
        animate={{
          x: [0, 0],
          y: [0, 0],
        }}
        transition={{ duration: 0.3 }}
      >
        {/* Pulse ring */}
        <motion.div
          className="absolute -inset-3 rounded-full bg-blue-500/20"
          animate={{ scale: [1, 1.8, 1], opacity: [0.6, 0, 0.6] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="relative w-5 h-5">
          <div className="absolute inset-0 rounded-full bg-blue-500 shadow-lg shadow-blue-500/40" />
          <div className="absolute inset-1 rounded-full bg-white" />
          <div className="absolute inset-[5px] rounded-full bg-blue-500" />
        </div>
      </motion.div>

      {/* Destination marker */}
      {destPos && (
        <motion.div
          className="absolute z-20"
          style={{
            left: `${destPos.x}%`,
            top: `${destPos.y}%`,
            transform: 'translate(-50%, -100%)',
          }}
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.8, type: 'spring', stiffness: 200 }}
        >
          <div className="relative">
            <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/40">
              <MapPin className="h-4 w-4 text-white" />
            </div>
            <div className="w-2 h-2 rounded-full bg-emerald-600 mx-auto mt-0.5 rotate-45 shadow" />
          </div>
        </motion.div>
      )}

      {/* Compass */}
      <div className="absolute top-4 left-4 z-30">
        <div
          className="w-11 h-11 rounded-full bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm flex items-center justify-center border border-border/50 shadow-sm cursor-pointer hover:shadow-md transition-shadow"
          style={{
            transform: `rotate(${-heading}deg)`,
          }}
        >
          <div className="relative w-full h-full flex items-center justify-center">
            <span className="absolute top-1 text-[10px] font-bold text-red-500">N</span>
            <Compass className="h-5 w-5 text-emerald-600" />
          </div>
        </div>
      </div>

      {/* Zoom controls */}
      <div className="absolute top-4 right-4 z-30 flex flex-col gap-1">
        <button className="w-9 h-9 rounded-lg bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm flex items-center justify-center border border-border/50 shadow-sm hover:bg-white dark:hover:bg-gray-900 transition-colors">
          <ChevronUp className="h-4 w-4" />
        </button>
        <button className="w-9 h-9 rounded-lg bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm flex items-center justify-center border border-border/50 shadow-sm hover:bg-white dark:hover:bg-gray-900 transition-colors">
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>

      {/* Center on user button */}
      <div className="absolute bottom-4 right-4 z-30">
        <button className="w-9 h-9 rounded-lg bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm flex items-center justify-center border border-border/50 shadow-sm hover:bg-white dark:hover:bg-gray-900 transition-colors">
          <Crosshair className="h-4 w-4 text-emerald-600" />
        </button>
      </div>

      {/* No destination overlay */}
      {!destinationPos && !isNavigating && (
        <div className="absolute inset-0 flex flex-col items-center justify-center z-10 pointer-events-none">
          <motion.div
            animate={{ y: [0, -6, 0] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            className="flex flex-col items-center gap-2"
          >
            <div className="w-14 h-14 rounded-2xl bg-emerald-600/90 backdrop-blur-sm flex items-center justify-center shadow-lg shadow-emerald-500/30">
              <Navigation className="h-7 w-7 text-white" />
            </div>
          </motion.div>
          <p className="text-sm text-emerald-700/60 dark:text-emerald-400/60 mt-3 font-medium">
            Sélectionnez une destination
          </p>
        </div>
      )}
    </div>
  )
}

function CoordinatesDisplay({ coords }: { coords: Coordinates | null }) {
  if (!coords) return null
  return (
    <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-mono">
      <span>{coords.lat.toFixed(4)}°N</span>
      <span>|</span>
      <span>{Math.abs(coords.lng).toFixed(4)}°W</span>
    </div>
  )
}

function StepInstructionCard({
  step,
  index,
  total,
}: {
  step: DirectionStep
  index: number
  total: number
}) {
  const directionIcon = () => {
    switch (step.direction) {
      case 'right':
        return <ChevronRight className="h-4 w-4 text-emerald-600" />
      case 'left':
        return (
          <svg
            className="h-4 w-4 text-emerald-600 rotate-180"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        )
      case 'straight':
        return <ChevronUp className="h-4 w-4 text-emerald-600" />
      case 'arrived':
        return (
          <CircleCheck className="h-4 w-4 text-emerald-600" />
        )
    }
  }

  return (
    <div>
      <div className="flex items-center gap-3 py-2.5">
        <div className="flex flex-col items-center gap-0.5">
          <div className="flex items-center justify-center w-7 h-7 rounded-full bg-muted shrink-0">
            {directionIcon()}
          </div>
          {index < total - 1 && (
            <div className="w-px h-4 bg-border" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium leading-relaxed">
            {step.instruction}
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">
            {step.roadName}
          </p>
        </div>
        <div className="flex flex-col items-end shrink-0 gap-0.5">
          <span className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
            {formatDistance(step.distance)}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {formatDuration(step.duration)}
          </span>
        </div>
      </div>
      {index < total - 1 && (
        <Separator className="ml-10" />
      )}
    </div>
  )
}

// ── Main Component ─────────────────────────────────────────

export default function NavigationView() {
  const { goBack } = useAppStore()

  // Geolocation state
  const [userPosition, setUserPosition] = useState<Coordinates | null>(null)
  const [heading, setHeading] = useState(0)
  const [geoError, setGeoError] = useState<string | null>(null)
  const [isLocating, setIsLocating] = useState(true)
  const watchIdRef = useRef<number | null>(null)

  // Search & navigation
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<Destination[]>([])
  const [selectedDestination, setSelectedDestination] =
    useState<Destination | null>(null)
  const [selectedMode, setSelectedMode] = useState<TransportMode>('car')
  const [isNavigating, setIsNavigating] = useState(false)
  const [showSteps, setShowSteps] = useState(false)
  const [routeInfo, setRouteInfo] = useState<RouteInfo | null>(null)

  // Saved destinations
  const [favorites, setFavorites] = useState<FavoriteDestination[]>([])
  const [recentSearches, setRecentSearches] = useState<Destination[]>([])

  // Computed
  const destinationCoords = selectedDestination?.coords ?? null

  // ── Geolocation ──
  useEffect(() => {
    if (!navigator.geolocation) {
      setGeoError(
        'La géolocalisation n\'est pas supportée par votre navigateur'
      )
      setUserPosition(CONAKRY_CENTER)
      setIsLocating(false)
      return
    }

    // Get initial position
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPosition({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        })
        setIsLocating(false)
        setGeoError(null)
      },
      (err) => {
        let msg = 'Impossible d\'obtenir votre position'
        switch (err.code) {
          case 1:
            msg = 'Autorisation de géolocalisation refusée. Veuillez autoriser l\'accès dans les paramètres de votre navigateur.'
            break
          case 2:
            msg = 'Position non disponible. Vérifiez que votre GPS est activé.'
            break
          case 3:
            msg = 'Délai d\'attente dépassé. Réessayez.'
            break
        }
        setGeoError(msg)
        setUserPosition(CONAKRY_CENTER) // Fallback to Conakry center
        setIsLocating(false)
        toast.error('Géolocalisation', { description: msg })
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      }
    )

    // Watch position for real-time updates
    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const newPos: Coordinates = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        }
        setUserPosition(newPos)
        if (pos.coords.heading && !isNaN(pos.coords.heading)) {
          setHeading(pos.coords.heading)
        }

        // Recalculate route if navigating
        if (isNavigating && selectedDestination) {
          const newRoute = generateRouteInfo(
            newPos,
            selectedDestination.coords,
            selectedMode
          )
          setRouteInfo(newRoute)
        }
      },
      () => {
        // Silent fail for watch
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000,
      }
    )

    // Device orientation for compass
    function handleOrientation(e: DeviceOrientationEvent) {
      if (e.alpha && !isNaN(e.alpha)) {
        setHeading(e.alpha)
      }
    }
    window.addEventListener('deviceorientation', handleOrientation)

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current)
      }
      window.removeEventListener('deviceorientation', handleOrientation)
    }
  }, [isNavigating, selectedDestination, selectedMode])

  // ── Search ──
  function handleSearch(query: string) {
    setSearchQuery(query)
    if (query.trim().length < 2) {
      setSearchResults([])
      return
    }
    const lower = query.toLowerCase()
    const results = POPULAR_DESTINATIONS.filter(
      (d) =>
        d.name.toLowerCase().includes(lower) ||
        d.address.toLowerCase().includes(lower) ||
        d.description.toLowerCase().includes(lower)
    )
    setSearchResults(results)
  }

  function selectDestination(dest: Destination) {
    setSelectedDestination(dest)
    setSearchQuery(dest.name)
    setSearchResults([])
    setIsNavigating(false)
    setShowSteps(false)
    setRouteInfo(null)

    // Add to recent
    setRecentSearches((prev) => {
      const filtered = prev.filter((d) => d.id !== dest.id)
      return [dest, ...filtered].slice(0, 5)
    })

    toast.success(`Destination : ${dest.name}`)
  }

  // ── Route calculation ──
  function calculateRoute() {
    if (!userPosition || !selectedDestination) return

    const route = generateRouteInfo(
      userPosition,
      selectedDestination.coords,
      selectedMode
    )
    setRouteInfo(route)
    setIsNavigating(true)
    setShowSteps(true)
    toast.success('Itinéraire calculé', {
      description: `${formatDistance(route.totalDistance)} — ${formatDuration(route.totalDuration)}`,
    })
  }

  // ── Favorites ──
  function toggleFavorite(dest: Destination) {
    setFavorites((prev) => {
      const exists = prev.find((f) => f.id === dest.id)
      if (exists) {
        toast.success(`${dest.name} retiré des favoris`)
        return prev.filter((f) => f.id !== dest.id)
      }
      toast.success(`${dest.name} ajouté aux favoris`)
      return [
        ...prev,
        { id: `fav-${Date.now()}`, destination: dest, savedAt: new Date().toISOString() },
      ]
    })
  }

  function removeFavorite(favId: string) {
    setFavorites((prev) => prev.filter((f) => f.id !== favId))
  }

  function isFavorite(destId: string): boolean {
    return favorites.some((f) => f.destination.id === destId)
  }

  // ── Share location ──
  async function shareLocation() {
    const shareData = {
      title: 'Ma position MOVA',
      text: userPosition
        ? `Je suis ici : https://maps.google.com/?q=${userPosition.lat},${userPosition.lng}`
        : 'Position non disponible',
    }

    if (navigator.share) {
      try {
        await navigator.share(shareData)
      } catch {
        // User cancelled
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(shareData.text)
        toast.success('Position copiée dans le presse-papiers')
      } catch {
        toast.error('Impossible de partager la position')
      }
    }
  }

  // ── Reset navigation ──
  function resetNavigation() {
    setIsNavigating(false)
    setShowSteps(false)
    setRouteInfo(null)
    setSelectedDestination(null)
    setSearchQuery('')
  }

  // Quick navigation stats when navigating
  const bearing = useMemo(() => {
    if (!userPosition || !destinationCoords) return 0
    return calculateBearing(userPosition, destinationCoords)
  }, [userPosition, destinationCoords])

  const directDistance = useMemo(() => {
    if (!userPosition || !destinationCoords) return 0
    return haversineDistance(userPosition, destinationCoords)
  }, [userPosition, destinationCoords])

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
              <Navigation className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Navigation GPS</h1>
              <p className="text-xs text-muted-foreground">
                Guidage en temps réel à Conakry
              </p>
            </div>
          </div>
          <div className="ml-auto">
            <CoordinatesDisplay coords={userPosition} />
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-4 space-y-4 pb-24">
        {/* ── Geolocation Error Banner ── */}
        {geoError && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-900/10">
              <CardContent className="p-3 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                <div className="flex-1">
                  <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">
                    {geoError}
                  </p>
                  <p className="text-[10px] text-amber-600/70 dark:text-amber-400/70 mt-0.5">
                    Position par défaut : Centre de Conakry
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-amber-600"
                  onClick={() => setGeoError(null)}
                >
                  <X className="h-3 w-3" />
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* ── Loading location indicator ── */}
        {isLocating && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex items-center justify-center gap-2 py-2"
          >
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
            >
              <RefreshCw className="h-4 w-4 text-emerald-600" />
            </motion.div>
            <span className="text-xs text-muted-foreground">
              Localisation en cours...
            </span>
          </motion.div>
        )}

        {/* ── Search Bar ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative"
        >
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Où allez-vous ?"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const match = searchResults[0]
                    if (match) selectDestination(match)
                  }
                }}
                onFocus={() => {
                  if (searchQuery.trim().length >= 2) {
                    handleSearch(searchQuery)
                  }
                }}
                className="pl-9 pr-4 h-11 rounded-xl bg-muted/50 border-border/50"
              />
              {searchQuery && (
                <button
                  onClick={() => {
                    setSearchQuery('')
                    setSearchResults([])
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                >
                  <X className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              )}
            </div>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 rounded-xl px-4"
              onClick={() => {
                const match = searchResults[0]
                if (match) selectDestination(match)
              }}
              disabled={!searchResults.length}
            >
              <Navigation className="h-4 w-4" />
            </Button>
          </div>

          {/* Search Results Dropdown */}
          <AnimatePresence>
            {searchResults.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                className="absolute top-full left-0 right-12 mt-1 z-40"
              >
                <Card className="shadow-lg">
                  <CardContent className="p-2 max-h-60 overflow-y-auto">
                    {searchResults.map((dest) => (
                      <button
                        key={dest.id}
                        onClick={() => selectDestination(dest)}
                        className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors text-left"
                      >
                        <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400">
                          {dest.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {dest.name}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {dest.address} — {dest.description}
                          </p>
                        </div>
                        {isFavorite(dest.id) && (
                          <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                        )}
                      </button>
                    ))}
                  </CardContent>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* ── Quick Destinations Scroll ── */}
        {!isNavigating && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <ScrollArea className="w-full">
              <div className="flex gap-2 pb-2">
                {POPULAR_DESTINATIONS.map((dest) => (
                  <motion.button
                    key={dest.id}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => selectDestination(dest)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${
                      selectedDestination?.id === dest.id
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-500/20'
                        : 'bg-card border-border hover:border-emerald-300 text-foreground'
                    }`}
                  >
                    {dest.icon}
                    <span className="hidden sm:inline">{dest.name}</span>
                  </motion.button>
                ))}
              </div>
            </ScrollArea>
          </motion.div>
        )}

        {/* ── Map ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <ConakryMap
            userPosition={userPosition}
            destinationPos={destinationCoords}
            isNavigating={isNavigating}
            heading={heading}
          />
        </motion.div>

        {/* ── Destination Info (when selected but not navigating) ── */}
        {selectedDestination && !isNavigating && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card>
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400">
                    {selectedDestination.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold truncate">
                        {selectedDestination.name}
                      </h3>
                      <button
                        onClick={() =>
                          toggleFavorite(selectedDestination)
                        }
                        className="shrink-0"
                      >
                        <Star
                          className={`h-4 w-4 transition-colors ${
                            isFavorite(selectedDestination.id)
                              ? 'text-amber-500 fill-amber-500'
                              : 'text-muted-foreground hover:text-amber-500'
                          }`}
                        />
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {selectedDestination.address}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedDestination.description}
                    </p>
                    {userPosition && (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                        À {formatDistance(directDistance)} • Direction{' '}
                        {getCardinalDirection(bearing)}
                      </p>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* ── Route Info Card ── */}
        {isNavigating && routeInfo && selectedDestination && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="border-emerald-200 dark:border-emerald-800">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Route className="h-4 w-4 text-emerald-600" />
                  <h2 className="text-sm font-semibold">Itinéraire</h2>
                  <Badge
                    variant="secondary"
                    className="text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 border-0 ml-auto"
                  >
                    <CircleCheck className="h-2.5 w-2.5 mr-0.5" />
                    Calculé
                  </Badge>
                </div>
                <div className="grid grid-cols-3 gap-3 mb-3">
                  <div className="text-center">
                    <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-1">
                      <Route className="h-3 w-3" />
                      Distance
                    </p>
                    <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                      {formatDistance(routeInfo.totalDistance)}
                    </p>
                  </div>
                  <div className="text-center border-x border-border/50">
                    <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-1">
                      <Clock className="h-3 w-3" />
                      Durée
                    </p>
                    <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                      {formatDuration(routeInfo.totalDuration)}
                    </p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-muted-foreground flex items-center justify-center gap-1">
                      <Timer className="h-3 w-3" />
                      Arrivée
                    </p>
                    <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                      {formatArrivalTime(routeInfo.totalDuration)}
                    </p>
                  </div>
                </div>

                {/* Destination name */}
                <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/50 rounded-lg p-2">
                  <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="truncate">{selectedDestination.name}</span>
                  <span className="text-[10px] ml-auto">
                    {getCardinalDirection(bearing)}
                  </span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* ── Transport Mode Selector ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Card>
            <CardContent className="p-4">
              <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Footprints className="h-4 w-4 text-emerald-600" />
                Mode de transport
              </h2>
              <div className="grid grid-cols-3 gap-3">
                {TRANSPORT_MODES.map((mode) => (
                  <motion.button
                    key={mode.id}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setSelectedMode(mode.id)}
                    className={`flex flex-col items-center gap-2 p-3 rounded-xl text-xs font-medium transition-all border ${
                      selectedMode === mode.id
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-500/20'
                        : 'bg-card border-border hover:border-emerald-300 text-foreground'
                    }`}
                  >
                    {mode.icon}
                    <span>{mode.label}</span>
                    <span
                      className={`text-[10px] ${
                        selectedMode === mode.id
                          ? 'text-emerald-100'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {SPEED_KMH[mode.id]} km/h
                    </span>
                  </motion.button>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ── Turn-by-turn Instructions ── */}
        {isNavigating && routeInfo && routeInfo.steps.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card>
              <CardContent className="p-4">
                <button
                  className="w-full flex items-center justify-between"
                  onClick={() => setShowSteps(!showSteps)}
                >
                  <div className="flex items-center gap-2">
                    <Waypoints className="h-4 w-4 text-emerald-600" />
                    <h2 className="text-sm font-semibold">Instructions</h2>
                    <Badge variant="secondary" className="text-[10px]">
                      {routeInfo.steps.length} étapes
                    </Badge>
                  </div>
                  <motion.div
                    animate={{ rotate: showSteps ? 90 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </motion.div>
                </button>

                <AnimatePresence>
                  {showSteps && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 space-y-0 max-h-80 overflow-y-auto">
                        {routeInfo.steps.map((step, idx) => (
                          <StepInstructionCard
                            key={idx}
                            step={step}
                            index={idx}
                            total={routeInfo.steps.length}
                          />
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* ── Action Buttons ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="space-y-3"
        >
          {selectedDestination && !isNavigating ? (
            <Button
              className="w-full bg-emerald-600 hover:bg-emerald-700 h-13 text-base font-semibold mova-gradient gap-2 rounded-xl"
              onClick={calculateRoute}
              disabled={!userPosition}
            >
              <Route className="h-5 w-5" />
              Calculer l&apos;itinéraire
            </Button>
          ) : isNavigating ? (
            <div className="grid grid-cols-2 gap-3">
              <Button
                className="h-12 rounded-xl bg-red-600 hover:bg-red-700 font-semibold"
                onClick={resetNavigation}
              >
                <RotateCcw className="h-4 w-4 mr-1" />
                Arrêter
              </Button>
              <Button
                className="h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 font-semibold"
                onClick={() => {
                  toast.success('Navigation en cours', {
                    description: `Mode : ${TRANSPORT_MODES.find((m) => m.id === selectedMode)?.label}`,
                  })
                }}
              >
                <Navigation className="h-4 w-4 mr-1" />
                Naviguer
              </Button>
            </div>
          ) : (
            <Button
              className="w-full h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 font-semibold mova-gradient gap-2"
              disabled={true}
            >
              <Navigation className="h-5 w-5" />
              Sélectionnez une destination
            </Button>
          )}
        </motion.div>

        {/* ── Favorites & Recent ── */}
        {!isNavigating && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="space-y-4"
          >
            {/* Share Location Button */}
            <Button
              variant="outline"
              className="w-full rounded-xl gap-2"
              onClick={shareLocation}
            >
              <Share2 className="h-4 w-4" />
              Partager ma position
            </Button>

            {/* Compass heading */}
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <motion.div
                      animate={{ rotate: -heading }}
                      transition={{ duration: 0.5, ease: 'easeOut' }}
                      className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center"
                    >
                      <Compass className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                    </motion.div>
                    <div>
                      <p className="text-sm font-semibold">
                        {getCardinalDirection(heading)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Cap : {Math.round(heading)}°
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Précision</p>
                    <div className="flex items-center gap-1 mt-0.5">
                      <Gauge className="h-3 w-3 text-emerald-600" />
                      <span className="text-xs font-medium">
                        {userPosition ? 'Haute' : 'Moyenne'}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Favorites */}
            {favorites.length > 0 && (
              <Card>
                <CardContent className="p-4">
                  <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                    <Heart className="h-4 w-4 text-amber-500" />
                    Destinations favorites
                  </h2>
                  <div className="space-y-2">
                    {favorites.map((fav) => (
                      <div
                        key={fav.id}
                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors group"
                      >
                        <button
                          onClick={() => selectFavorite(fav.destination)}
                          className="flex-1 flex items-center gap-3 text-left"
                        >
                          <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center text-amber-600">
                            {fav.destination.icon}
                          </div>
                          <div>
                            <p className="text-xs font-medium">
                              {fav.destination.name}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {fav.destination.address}
                            </p>
                          </div>
                        </button>
                        <button
                          onClick={() => removeFavorite(fav.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-red-500" />
                        </button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Recent Searches */}
            {recentSearches.length > 0 && (
              <Card>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-sm font-semibold flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      Recherches récentes
                    </h2>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-[10px] h-6 px-2"
                      onClick={() => setRecentSearches([])}
                    >
                      Effacer
                    </Button>
                  </div>
                  <div className="space-y-1">
                    {recentSearches.map((dest) => (
                      <button
                        key={`recent-${dest.id}-${dest.name}`}
                        onClick={() => selectDestination(dest)}
                        className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors text-left"
                      >
                        <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="text-xs truncate">{dest.name}</span>
                        <span className="text-[10px] text-muted-foreground ml-auto shrink-0">
                          {dest.address}
                        </span>
                      </button>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Info card */}
            <Card className="border-emerald-200/50 bg-emerald-50/30 dark:bg-emerald-950/10">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Info className="h-4 w-4 text-emerald-600 mt-0.5 shrink-0" />
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      Navigation GPS MOVA
                    </p>
                    <p className="text-[10px] text-muted-foreground leading-relaxed">
                      Utilisez le GPS de votre appareil pour une navigation
                      précise à Conakry. Les distances sont calculées en temps
                      réel. La boussole indique la direction de votre destination.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  )

  // Helper to select from favorites
  function selectFavorite(dest: Destination) {
    selectDestination(dest)
  }
}
