'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppStore } from '@/lib/mova/store'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  ArrowLeft, MapPin, Search, Navigation, Footprints, Bike,
  Car, Bus, Clock, Route, AlertCircle, ChevronRight,
  Compass, Building2, Plane, Hospital, ShoppingBag, Home,
  ChevronUp, ChevronDown, LocateFixed, Volume2, RotateCcw,
} from 'lucide-react'

// ── Types ──────────────────────────────────────────────────

type TransportMode = 'walking' | 'bicycle' | 'car' | 'bus'

interface TransportOption {
  id: TransportMode
  label: string
  icon: React.ReactNode
  duration: string
}

interface QuickDestination {
  id: string
  label: string
  icon: React.ReactNode
  address: string
}

interface StepInstruction {
  id: string
  icon: React.ReactNode
  text: string
  distance: string
}

// ── Constants ──────────────────────────────────────────────

const TRANSPORT_MODES: TransportOption[] = [
  { id: 'walking', label: 'À pied', icon: <Footprints className="h-5 w-5" />, duration: '~45 min' },
  { id: 'bicycle', label: 'Vélo', icon: <Bike className="h-5 w-5" />, duration: '~20 min' },
  { id: 'car', label: 'Voiture', icon: <Car className="h-5 w-5" />, duration: '~12 min' },
  { id: 'bus', label: 'Transport en commun', icon: <Bus className="h-5 w-5" />, duration: '~25 min' },
]

const QUICK_DESTINATIONS: QuickDestination[] = [
  { id: 'home', label: 'Maison', icon: <Home className="h-4 w-4" />, address: 'Kaloum - Centre-ville' },
  { id: 'office', label: 'Bureau', icon: <Building2 className="h-4 w-4" />, address: 'Ratoma - Kipé' },
  { id: 'airport', label: 'Aéroport', icon: <Plane className="h-4 w-4" />, address: 'Gbessia - Aéroport' },
  { id: 'hospital', label: 'Hôpital', icon: <Hospital className="h-4 w-4" />, address: 'Matam - Ignace Deen' },
  { id: 'mall', label: 'Centre commercial', icon: <ShoppingBag className="h-4 w-4" />, address: 'Ratoma - Niger' },
]

const MOCK_INSTRUCTIONS: StepInstruction[] = [
  { id: 's1', icon: <ChevronRight className="h-4 w-4 text-emerald-600" />, text: 'Tournez à droite sur Avenue de la République', distance: '200 m' },
  { id: 's2', icon: <ChevronUp className="h-4 w-4 text-emerald-600" />, text: 'Continuez tout droit sur 500 m', distance: '500 m' },
  { id: 's3', icon: <ChevronRight className="h-4 w-4 text-emerald-600" />, text: 'Prenez le rond-point, 2ème sortie', distance: '150 m' },
  { id: 's4', icon: <ChevronDown className="h-4 w-4 text-amber-500" />, text: 'Tournez à gauche vers Carrefour Madina', distance: '300 m' },
  { id: 's5', icon: <ChevronUp className="h-4 w-4 text-emerald-600" />, text: 'Continuez sur le Boulevard du Commerce', distance: '800 m' },
  { id: 's6', icon: <Navigation className="h-4 w-4 text-red-500" />, text: 'Vous êtes arrivé à destination', distance: '' },
]

// ── Helpers ────────────────────────────────────────────────

function getModeConfig(mode: TransportMode) {
  switch (mode) {
    case 'walking':
      return { distance: '3.2 km', eta: '45 min', arrival: '14:45' }
    case 'bicycle':
      return { distance: '3.2 km', eta: '20 min', arrival: '14:20' }
    case 'car':
      return { distance: '5.8 km', eta: '12 min', arrival: '14:12' }
    case 'bus':
      return { distance: '4.1 km', eta: '25 min', arrival: '14:25' }
  }
}

// ── Map Placeholder Component ─────────────────────────────

function MapPlaceholder({ destination }: { destination: string }) {
  return (
    <div className="relative bg-gradient-to-br from-emerald-50 via-emerald-100/50 to-teal-50 dark:from-emerald-950/30 dark:via-emerald-900/20 dark:to-teal-950/30 h-[60vh] rounded-xl overflow-hidden border border-emerald-200/50 dark:border-emerald-800/30">
      {/* Grid pattern overlay */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.08] pointer-events-none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="map-grid" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#map-grid)" className="text-emerald-600" />
      </svg>

      {/* Simulated road lines */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.12] pointer-events-none" xmlns="http://www.w3.org/2000/svg">
        <line x1="10%" y1="20%" x2="90%" y2="20%" stroke="#10b981" strokeWidth="2" />
        <line x1="10%" y1="50%" x2="90%" y2="50%" stroke="#10b981" strokeWidth="3" />
        <line x1="10%" y1="80%" x2="90%" y2="80%" stroke="#10b981" strokeWidth="2" />
        <line x1="20%" y1="5%" x2="20%" y2="95%" stroke="#10b981" strokeWidth="2" />
        <line x1="50%" y1="5%" x2="50%" y2="95%" stroke="#10b981" strokeWidth="3" />
        <line x1="80%" y1="5%" x2="80%" y2="95%" stroke="#10b981" strokeWidth="2" />
        {/* Route line */}
        <path d="M 30% 80% Q 40% 60%, 50% 50% T 70% 20%" fill="none" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" strokeDasharray="8 4" />
      </svg>

      {/* Center content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center z-10">
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="flex flex-col items-center gap-3"
        >
          <div className="w-16 h-16 rounded-full bg-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/30">
            <MapPin className="h-8 w-8 text-white" />
          </div>
          <h2 className="text-lg font-bold text-emerald-800 dark:text-emerald-300">Carte GPS</h2>
          <p className="text-sm text-emerald-700/70 dark:text-emerald-400/70 max-w-[200px] text-center">
            {destination || 'Sélectionnez une destination pour commencer'}
          </p>
        </motion.div>

        {/* Pulsing current location indicator */}
        <motion.div
          className="absolute bottom-20 left-1/2 -translate-x-1/2"
          animate={{ scale: [1, 1.5, 1], opacity: [0.6, 0, 0.6] }}
          transition={{ duration: 2, repeat: Infinity }}
        >
          <div className="w-4 h-4 rounded-full bg-blue-500" />
        </motion.div>
        <div className="absolute bottom-[76px] left-1/2 -translate-x-1/2">
          <LocateFixed className="h-4 w-4 text-blue-600" />
        </div>
      </div>

      {/* Top-left compass */}
      <div className="absolute top-4 left-4 z-20">
        <div className="w-10 h-10 rounded-full bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm flex items-center justify-center border border-border/50 shadow-sm">
          <Compass className="h-5 w-5 text-emerald-600" />
        </div>
      </div>

      {/* Zoom controls */}
      <div className="absolute top-4 right-4 z-20 flex flex-col gap-1">
        <button className="w-10 h-10 rounded-lg bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm flex items-center justify-center border border-border/50 shadow-sm hover:bg-white dark:hover:bg-gray-900 transition-colors">
          <ChevronUp className="h-4 w-4" />
        </button>
        <button className="w-10 h-10 rounded-lg bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm flex items-center justify-center border border-border/50 shadow-sm hover:bg-white dark:hover:bg-gray-900 transition-colors">
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

// ── Main Component ─────────────────────────────────────────

export default function NavigationView() {
  const { goBack } = useAppStore()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedMode, setSelectedMode] = useState<TransportMode>('car')
  const [showInstructions, setShowInstructions] = useState(false)
  const [selectedDestination, setSelectedDestination] = useState<string>('')

  const routeInfo = getModeConfig(selectedMode)

  function handleSearch() {
    if (!searchQuery.trim()) {
      toast.error('Veuillez entrer une destination')
      return
    }
    setSelectedDestination(searchQuery)
    toast.success(`Itinéraire vers "${searchQuery}" calculé`)
  }

  function handleQuickDestination(dest: QuickDestination) {
    setSearchQuery(dest.address)
    setSelectedDestination(dest.address)
    toast.success(`Destination : ${dest.label}`)
  }

  function handleStartNavigation() {
    toast.success('Navigation GPS activée', {
      description: `Mode : ${TRANSPORT_MODES.find(m => m.id === selectedMode)?.label}`,
    })
  }

  return (
    <div className="min-h-screen bg-background">
      {/* ── Dev Banner ── */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-amber-50 dark:bg-amber-900/20 border-b border-amber-200 dark:border-amber-800"
      >
        <div className="max-w-4xl mx-auto px-4 py-2 flex items-center justify-center gap-2">
          <AlertCircle className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
          <p className="text-xs text-amber-700 dark:text-amber-300 font-medium">
            Cette fonctionnalité est en cours de développement
          </p>
        </div>
      </motion.div>

      {/* ── Header ── */}
      <header className="sticky top-0 z-50 mova-glass border-b border-border/50">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" className="rounded-full" onClick={goBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center">
              <Navigation className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Navigation GPS</h1>
              <p className="text-xs text-muted-foreground">Guidage en temps réel</p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-4 space-y-4 pb-24">
        {/* ── Search Bar ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="relative flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Où allez-vous ?"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                className="pl-9 pr-4 h-11 rounded-xl bg-muted/50 border-border/50"
              />
            </div>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 rounded-xl px-4"
              onClick={handleSearch}
            >
              <Navigation className="h-4 w-4" />
            </Button>
          </div>
        </motion.div>

        {/* ── Quick Destinations ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
        >
          <ScrollArea className="w-full">
            <div className="flex gap-2 pb-2">
              {QUICK_DESTINATIONS.map((dest) => (
                <button
                  key={dest.id}
                  onClick={() => handleQuickDestination(dest)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${
                    selectedDestination === dest.address
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-500/20'
                      : 'bg-card border-border hover:border-emerald-300 text-foreground'
                  }`}
                >
                  {dest.icon}
                  <span className="hidden sm:inline">{dest.label}</span>
                </button>
              ))}
            </div>
          </ScrollArea>
        </motion.div>

        {/* ── Map Placeholder ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <MapPlaceholder destination={selectedDestination} />
        </motion.div>

        {/* ── Route Info ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Route className="h-4 w-4 text-emerald-600" />
                <h2 className="text-sm font-semibold">Itinéraire</h2>
                {selectedDestination && (
                  <Badge variant="secondary" className="text-[10px] bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 border-0 ml-auto">
                    Calculé
                  </Badge>
                )}
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center">
                  <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                    <Route className="h-3 w-3" />
                    Distance
                  </p>
                  <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                    {selectedDestination ? routeInfo.distance : '-- km'}
                  </p>
                </div>
                <div className="text-center border-x border-border/50">
                  <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                    <Clock className="h-3 w-3" />
                    Durée
                  </p>
                  <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                    {selectedDestination ? routeInfo.eta : '-- min'}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground flex items-center justify-center gap-1">
                    <Navigation className="h-3 w-3" />
                    Arrivée
                  </p>
                  <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                    {selectedDestination ? routeInfo.arrival : '--:--'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ── Transport Mode Selector ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <CardContent className="p-4">
              <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Footprints className="h-4 w-4 text-emerald-600" />
                Mode de transport
              </h2>
              <div className="grid grid-cols-4 gap-2">
                {TRANSPORT_MODES.map((mode) => (
                  <button
                    key={mode.id}
                    onClick={() => setSelectedMode(mode.id)}
                    className={`flex flex-col items-center gap-2 p-3 rounded-xl text-xs font-medium transition-all border ${
                      selectedMode === mode.id
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-500/20'
                        : 'bg-card border-border hover:border-emerald-300 text-foreground'
                    }`}
                  >
                    {mode.icon}
                    <span>{mode.label}</span>
                    {selectedMode === mode.id && (
                      <span className={`text-[9px] ${selectedMode === mode.id ? 'text-emerald-100' : 'text-muted-foreground'}`}>
                        {mode.duration}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* ── Turn-by-turn Instructions ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <Card>
            <CardContent className="p-4">
              <button
                className="w-full flex items-center justify-between"
                onClick={() => setShowInstructions(!showInstructions)}
              >
                <div className="flex items-center gap-2">
                  <Volume2 className="h-4 w-4 text-emerald-600" />
                  <h2 className="text-sm font-semibold">Instructions</h2>
                  <Badge variant="secondary" className="text-[10px]">{MOCK_INSTRUCTIONS.length} étapes</Badge>
                </div>
                <ChevronRight className={`h-4 w-4 transition-transform ${showInstructions ? 'rotate-90' : ''}`} />
              </button>

              <AnimatePresence>
                {showInstructions && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-3 space-y-0 max-h-64 overflow-y-auto">
                      {MOCK_INSTRUCTIONS.map((step, idx) => (
                        <div key={step.id}>
                          <div className="flex items-center gap-3 py-2.5">
                            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-muted shrink-0">
                              {step.icon}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium">{step.text}</p>
                            </div>
                            {step.distance && (
                              <span className="text-[10px] text-muted-foreground shrink-0">{step.distance}</span>
                            )}
                          </div>
                          {idx < MOCK_INSTRUCTIONS.length - 1 && (
                            <Separator className="ml-8" />
                          )}
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </CardContent>
          </Card>
        </motion.div>

        {/* ── Start Navigation Button ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <Button
            className="w-full bg-emerald-600 hover:bg-emerald-700 h-14 text-base font-semibold mova-gradient gap-2"
            onClick={handleStartNavigation}
            disabled={!selectedDestination}
          >
            <Navigation className="h-5 w-5" />
            {selectedDestination ? 'Commencer la navigation' : 'Sélectionnez une destination'}
          </Button>
        </motion.div>
      </div>
    </div>
  )
}
