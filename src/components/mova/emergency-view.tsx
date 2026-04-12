'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { useAppStore } from '@/lib/mova/store'

import {
  ShieldAlert,
  Phone,
  AlertTriangle,
  Share2,
  MapPin,
  CheckCircle2,
  Lock,
  Eye,
  MessageCircle,
  PhoneCall,
  UserPlus,
  Clock,
  Users,
  Shield,
  ShieldCheck,
  FileWarning,
  Contact2,
  Navigation,
  X,
  ChevronRight,
  Siren,
  Bell,
  Volume2,
  VolumeX,
  Copy,
  Loader2,
  Route,
  Car,
  Package,
  UtensilsCrossed,
  Send,
  Wifi,
  WifiOff,
  Battery,
  BatteryLow,
  HeartPulse,
  CircleAlert,
} from 'lucide-react'

// ─── Types ──────────────────────────────────────────────────────────────────────

interface EmergencyContact {
  id: string
  name: string
  phone: string
  relation?: string
}

interface LocationState {
  lat: number | null
  lng: number | null
  accuracy: number | null
  timestamp: number | null
  error: string | null
  loading: boolean
}

interface ActiveTrip {
  id: string
  type: 'ride' | 'delivery' | 'food'
  status: string
  driverName?: string
  driverPhone?: string
  origin?: string
  destination?: string
  startedAt?: string
  estimatedArrival?: string
}

// ─── Constants ──────────────────────────────────────────────────────────────────

const STORAGE_KEY_CONTACTS = 'mova_emergency_contacts'
const MAX_CONTACTS = 5

const EMERGENCY_NUMBERS = [
  {
    label: 'Police',
    number: '115',
    description: 'Police nationale Guinee',
    icon: ShieldAlert,
    color: 'text-red-600',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    hoverColor: 'hover:bg-red-100',
  },
  {
    label: 'SAMU',
    number: '115',
    description: 'Urgences medicales',
    icon: HeartPulse,
    color: 'text-red-500',
    bgColor: 'bg-red-50',
    borderColor: 'border-red-200',
    hoverColor: 'hover:bg-red-100',
  },
  {
    label: 'Pompiers',
    number: '118',
    description: 'Secours incendie',
    icon: AlertTriangle,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
    borderColor: 'border-orange-200',
    hoverColor: 'hover:bg-orange-100',
  },
  {
    label: 'Support MOVA',
    number: '+224620000000',
    description: 'Assistance 24h/24',
    icon: Phone,
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-200',
    hoverColor: 'hover:bg-emerald-100',
  },
]

const INCIDENT_TYPES = [
  { value: 'accident', label: 'Accident', icon: Car },
  { value: 'aggression', label: 'Agression / Insécurite', icon: ShieldAlert },
  { value: 'medical', label: 'Urgence medicale', icon: HeartPulse },
  { value: 'fraud', label: 'Fraude / Surfacturation', icon: CircleAlert },
  { value: 'route', label: 'Mauvais itineraire', icon: Route },
  { value: 'behavior', label: 'Comportement inapproprie', icon: Users },
  { value: 'lost_item', label: 'Objet perdu', icon: Package },
  { value: 'other', label: 'Autre', icon: FileWarning },
]

// ─── Helpers ────────────────────────────────────────────────────────────────────

function loadContacts(): EmergencyContact[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONTACTS)
    if (!raw) return []
    const parsed = JSON.parse(raw) as EmergencyContact[]
    if (!Array.isArray(parsed)) return []
    return parsed.slice(0, MAX_CONTACTS)
  } catch {
    return []
  }
}

function saveContacts(contacts: EmergencyContact[]): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEY_CONTACTS, JSON.stringify(contacts))
  } catch {
    // localStorage full or unavailable
  }
}

function formatCoordinates(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`
}

function buildShareText(lat: number, lng: number, name?: string): string {
  const locationStr = formatCoordinates(lat, lng)
  const mapUrl = `https://maps.google.com/?q=${lat},${lng}`
  let text = `URGENCE MOVA !\nMa position actuelle : ${locationStr}\nCarte : ${mapUrl}`
  if (name) {
    text = `${name} a besoin d'aide !\n${text}`
  }
  return text
}

function getWhatsAppUrl(phone: string, text: string): string {
  const cleaned = phone.replace(/[^0-9+]/g, '')
  return `https://wa.me/${cleaned.replace('+', '')}?text=${encodeURIComponent(text)}`
}

// ─── SOS Button Component ───────────────────────────────────────────────────────

function SosButton({ onClick, isDuringTrip }: { onClick: () => void; isDuringTrip: boolean }) {
  const [isPressed, setIsPressed] = useState(false)

  return (
    <motion.button
      onClick={() => {
        setIsPressed(true)
        setTimeout(() => setIsPressed(false), 600)
        onClick()
      }}
      className="flex flex-col items-center gap-2 cursor-pointer relative w-full"
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      aria-label="Declencher l'alerte SOS"
    >
      {/* Pulsing rings */}
      <div className="relative">
        <motion.span
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          animate={
            isPressed
              ? { scale: [1, 3], opacity: [0.6, 0] }
              : { scale: [1, 1.6], opacity: [0.5, 0] }
          }
          transition={{
            duration: isPressed ? 0.5 : 2,
            repeat: Infinity,
            ease: 'easeOut',
          }}
        >
          <div className="h-32 w-32 rounded-full bg-red-500/30" />
        </motion.span>
        <motion.span
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          animate={{ scale: [1, 1.4], opacity: [0.4, 0] }}
          transition={{
            duration: isPressed ? 0.5 : 2,
            repeat: Infinity,
            ease: 'easeOut',
            delay: 0.3,
          }}
        >
          <div className="h-28 w-28 rounded-full bg-red-500/25" />
        </motion.span>

        {/* Main SOS circle */}
        <motion.div
          className="relative flex h-28 w-28 items-center justify-center rounded-full bg-red-600 shadow-2xl shadow-red-600/50"
          animate={
            isPressed
              ? { scale: [1, 0.85, 1.1], backgroundColor: '#dc2626' }
              : {
                  boxShadow: [
                    '0 0 0 0 rgba(220,38,38,0.5)',
                    '0 0 0 16px rgba(220,38,38,0)',
                  ],
                }
          }
          transition={{
            duration: isPressed ? 0.3 : 2,
            repeat: isPressed ? 0 : Infinity,
            ease: 'easeOut',
          }}
        >
          <motion.div
            animate={isPressed ? { rotate: [0, -10, 10, 0] } : {}}
            transition={{ duration: 0.3 }}
          >
            <Siren className="h-14 w-14 text-white" />
          </motion.div>
        </motion.div>
      </div>

      {/* Label */}
      <motion.div
        animate={isPressed ? { scale: 1.1 } : { scale: 1 }}
        className="text-center"
      >
        <p className="font-extrabold text-2xl tracking-widest text-red-600">SOS</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {isDuringTrip ? 'Appuyez en cas d&apos;urgence' : 'Centre de securite'}
        </p>
      </motion.div>
    </motion.button>
  )
}

// ─── Location Display ──────────────────────────────────────────────────────────

function LocationDisplay({ location }: { location: LocationState }) {
  return (
    <Card className="p-3 mova-card-hover">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100">
          {location.loading ? (
            <Loader2 className="h-5 w-5 text-blue-600 animate-spin" />
          ) : location.error ? (
            <WifiOff className="h-5 w-5 text-red-500" />
          ) : (
            <MapPin className="h-5 w-5 text-blue-600" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-muted-foreground">
            Position actuelle
          </p>
          {location.loading ? (
            <p className="text-sm text-foreground font-medium animate-pulse">
              Localisation en cours...
            </p>
          ) : location.error ? (
            <p className="text-sm text-red-500">{location.error}</p>
          ) : location.lat !== null && location.lng !== null ? (
            <div className="flex items-center gap-2">
              <p className="text-sm font-mono font-medium text-foreground">
                {formatCoordinates(location.lat, location.lng)}
              </p>
              {location.accuracy && (
                <Badge variant="outline" className="text-[9px] px-1.5 py-0">
                  ~{Math.round(location.accuracy)}m
                </Badge>
              )}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Non disponible</p>
          )}
        </div>
        {location.lat !== null && location.lng !== null && (
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8 shrink-0 text-blue-600 hover:bg-blue-50"
            onClick={() => {
              const text = buildShareText(location.lat!, location.lng!)
              navigator.clipboard.writeText(text).then(() => {
                toast.success('Position copiee dans le presse-papiers')
              }).catch(() => {
                toast.error('Impossible de copier')
              })
            }}
            aria-label="Copier la position"
          >
            <Copy className="h-4 w-4" />
          </Button>
        )}
      </div>
    </Card>
  )
}

// ─── Emergency Numbers Grid ────────────────────────────────────────────────────

function EmergencyNumbersGrid() {
  return (
    <div className="space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Phone className="h-4 w-4 text-red-500" />
        Appels d&apos;urgence
      </h3>
      <div className="grid grid-cols-2 gap-2">
        {EMERGENCY_NUMBERS.map((item) => {
          const Icon = item.icon
          return (
            <motion.button
              key={item.label}
              onClick={() => window.open(`tel:${item.number}`, '_self')}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border ${item.borderColor} ${item.bgColor} ${item.hoverColor} transition-colors cursor-pointer`}
            >
              <Icon className={`h-6 w-6 ${item.color}`} />
              <span className="text-sm font-bold">{item.label}</span>
              <span className={`text-lg font-extrabold tabular-nums ${item.color}`}>
                {item.number}
              </span>
              <span className="text-[10px] text-muted-foreground text-center leading-tight">
                {item.description}
              </span>
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

// ─── Emergency Contacts List ───────────────────────────────────────────────────

function EmergencyContactsList({
  contacts,
  onRemove,
  onShareLocation,
  location,
}: {
  contacts: EmergencyContact[]
  onRemove: (id: string) => void
  onShareLocation: (contact: EmergencyContact, via: 'sms' | 'whatsapp' | 'call') => void
  location: LocationState
}) {
  if (contacts.length === 0) return null

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">
        Contacts de confiance ({contacts.length}/{MAX_CONTACTS})
      </p>
      {contacts.map((contact) => (
        <motion.div
          key={contact.id}
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 10, height: 0 }}
          className="flex items-center justify-between rounded-lg border bg-card p-3 mova-card-hover"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100">
              <Contact2 className="h-4 w-4 text-emerald-700" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{contact.name}</p>
              <p className="text-xs text-muted-foreground truncate">{contact.phone}</p>
              {contact.relation && (
                <p className="text-[10px] text-muted-foreground/70">{contact.relation}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-0.5 shrink-0 ml-1">
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-blue-600 hover:bg-blue-50"
              onClick={() => onShareLocation(contact, 'call')}
              aria-label={`Appeler ${contact.name}`}
            >
              <PhoneCall className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-emerald-600 hover:bg-emerald-50"
              onClick={() => onShareLocation(contact, 'sms')}
              aria-label={`SMS ${contact.name}`}
            >
              <MessageCircle className="h-3.5 w-3.5" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-green-600 hover:bg-green-50"
              onClick={() => onShareLocation(contact, 'whatsapp')}
              aria-label={`WhatsApp ${contact.name}`}
            >
              <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
              </svg>
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8 text-red-500 hover:bg-red-50"
              onClick={() => onRemove(contact.id)}
              aria-label={`Supprimer ${contact.name}`}
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        </motion.div>
      ))}
    </div>
  )
}

// ─── Add Contact Dialog ────────────────────────────────────────────────────────

function AddContactDialog({
  open,
  onOpenChange,
  onSave,
  remaining,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  onSave: (contact: EmergencyContact) => void
  remaining: number
}) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [relation, setRelation] = useState('')

  const handleSave = () => {
    if (!name.trim() || !phone.trim()) {
      toast.error('Veuillez remplir le nom et le numero')
      return
    }

    if (remaining <= 0) {
      toast.error(`Maximum ${MAX_CONTACTS} contacts autorises`)
      return
    }

    onSave({
      id: crypto.randomUUID(),
      name: name.trim(),
      phone: phone.trim(),
      relation: relation.trim() || undefined,
    })

    setName('')
    setPhone('')
    setRelation('')
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mova-glass">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-emerald-600" />
            Ajouter un contact de confiance
          </DialogTitle>
          <DialogDescription>
            Ce contact sera contacte en cas d&apos;urgence. ({remaining} restant
            {remaining > 1 ? 's' : ''})
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div className="space-y-2">
            <Label htmlFor="ec-name">Nom complet</Label>
            <Input
              id="ec-name"
              placeholder="Ex: Mamadou Diallo"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ec-phone">Numero de telephone</Label>
            <Input
              id="ec-phone"
              placeholder="Ex: +224 661 00 00 00"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              type="tel"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ec-relation">
              Relation <span className="text-muted-foreground font-normal">(optionnel)</span>
            </Label>
            <Select value={relation} onValueChange={setRelation}>
              <SelectTrigger>
                <SelectValue placeholder="Selectionnez" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="family">Famille</SelectItem>
                <SelectItem value="friend">Ami(e)</SelectItem>
                <SelectItem value="colleague">Collegue</SelectItem>
                <SelectItem value="spouse">Conjoint(e)</SelectItem>
                <SelectItem value="other">Autre</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button
            className="bg-emerald-600 hover:bg-emerald-700 text-white"
            onClick={handleSave}
            disabled={!name.trim() || !phone.trim()}
          >
            <UserPlus className="h-4 w-4 mr-2" />
            Ajouter
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Trip Info Card ────────────────────────────────────────────────────────────

function TripInfoCard({ trip }: { trip: ActiveTrip | null }) {
  if (!trip) return null

  const typeIcon = {
    ride: Car,
    delivery: Package,
    food: UtensilsCrossed,
  }
  const typeLabel = {
    ride: 'Course',
    delivery: 'Livraison',
    food: 'Commande repas',
  }
  const Icon = typeIcon[trip.type]

  return (
    <Card className="p-3 border-emerald-200 bg-emerald-50/50">
      <div className="flex items-center gap-2 mb-2">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100">
          <Icon className="h-4 w-4 text-emerald-700" />
        </div>
        <span className="text-sm font-semibold text-emerald-800">
          {typeLabel[trip.type]} en cours
        </span>
        <Badge variant="outline" className="ml-auto text-[10px] border-emerald-300 text-emerald-700">
          {trip.status}
        </Badge>
      </div>
      {trip.driverName && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
          <Users className="h-3 w-3" />
          <span>{trip.driverName}</span>
          {trip.driverPhone && (
            <Button
              size="icon"
              variant="ghost"
              className="h-6 w-6 ml-auto"
              onClick={() => window.open(`tel:${trip.driverPhone}`, '_self')}
            >
              <PhoneCall className="h-3 w-3 text-emerald-600" />
            </Button>
          )}
        </div>
      )}
      {(trip.origin || trip.destination) && (
        <div className="space-y-1 mt-2">
          {trip.origin && (
            <div className="flex items-center gap-2 text-xs">
              <div className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="text-muted-foreground truncate">{trip.origin}</span>
            </div>
          )}
          {trip.destination && (
            <div className="flex items-center gap-2 text-xs">
              <div className="h-2 w-2 rounded-full bg-red-500" />
              <span className="text-muted-foreground truncate">{trip.destination}</span>
            </div>
          )}
        </div>
      )}
      {trip.estimatedArrival && (
        <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-700">
          <Clock className="h-3 w-3" />
          <span className="font-medium">Arrivee estimee : {trip.estimatedArrival}</span>
        </div>
      )}
    </Card>
  )
}

// ─── Incident Report Dialog ────────────────────────────────────────────────────

function IncidentReportDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  const [incidentType, setIncidentType] = useState('')
  const [severity, setSeverity] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async () => {
    if (!incidentType || !severity) {
      toast.error('Veuillez selectionner le type et la severite')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/mova/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: incidentType,
          severity,
          description: description.trim() || undefined,
          reporterRole: 'passenger',
        }),
      })

      if (res.ok) {
        toast.success('Incident signale. Notre equipe vous contactera rapidement.', {
          duration: 5000,
        })
        setIncidentType('')
        setSeverity('')
        setDescription('')
        onOpenChange(false)
      } else {
        const json = await res.json().catch(() => null)
        toast.error(json?.error ?? "Erreur lors du signalement")
      }
    } catch {
      toast.error('Erreur de connexion. Reessayez.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mova-glass max-h-[85vh] overflow-y-auto mova-scrollbar">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileWarning className="h-5 w-5 text-red-500" />
            Signaler un incident
          </DialogTitle>
          <DialogDescription>
            Decrivez la situation pour que nous puissions intervenir rapidement.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          {/* Incident Type */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Type d&apos;incident</Label>
            <div className="grid grid-cols-2 gap-1.5">
              {INCIDENT_TYPES.map((item) => {
                const Icon = item.icon
                return (
                  <motion.button
                    key={item.value}
                    type="button"
                    onClick={() => setIncidentType(item.value)}
                    whileTap={{ scale: 0.97 }}
                    className={`flex items-center gap-2 p-2.5 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                      incidentType === item.value
                        ? 'border-red-300 bg-red-50 text-red-800'
                        : 'border-muted bg-card hover:border-red-200 hover:bg-red-50/50'
                    }`}
                  >
                    <Icon className={`h-4 w-4 shrink-0 ${
                      incidentType === item.value ? 'text-red-600' : 'text-muted-foreground'
                    }`} />
                    <span className="font-medium">{item.label}</span>
                  </motion.button>
                )
              })}
            </div>
          </div>

          {/* Severity */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Severite</Label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { value: 'faible', label: 'Faible', color: 'text-amber-600', border: 'border-amber-200 bg-amber-50' },
                { value: 'moyen', label: 'Moyen', color: 'text-orange-600', border: 'border-orange-200 bg-orange-50' },
                { value: 'eleve', label: 'Eleve', color: 'text-red-500', border: 'border-red-200 bg-red-50' },
                { value: 'critique', label: 'Critique', color: 'text-red-700', border: 'border-red-300 bg-red-100' },
              ].map((item) => (
                <motion.button
                  key={item.value}
                  type="button"
                  onClick={() => setSeverity(item.value)}
                  whileTap={{ scale: 0.97 }}
                  className={`flex items-center justify-center gap-2 p-2.5 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                    severity === item.value
                      ? `${item.border} ${item.color}`
                      : 'border-muted bg-card hover:bg-muted/50'
                  }`}
                >
                  <AlertTriangle className={`h-4 w-4 ${severity === item.value ? item.color : 'text-muted-foreground'}`} />
                  {item.label}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Description</Label>
            <Textarea
              placeholder="Decrivez l'incident..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="min-h-[80px] resize-none text-sm"
            />
          </div>
        </div>
        <DialogFooter className="flex-col gap-2 sm:flex-col pt-2">
          <Button
            variant="destructive"
            className="w-full bg-red-600 hover:bg-red-700 text-white"
            onClick={handleSubmit}
            disabled={submitting || !incidentType || !severity}
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Send className="h-4 w-4 mr-2" />
            )}
            Envoyer le signalement
          </Button>
          <Button variant="outline" className="w-full" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── SOS Alert Dialog ──────────────────────────────────────────────────────────

function SosAlertDialog({
  open,
  onOpenChange,
  contacts,
  location,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  contacts: EmergencyContact[]
  location: LocationState
}) {
  const handleShareAll = useCallback(() => {
    if (location.lat === null || location.lng === null) {
      toast.error('Position non disponible')
      return
    }

    const text = buildShareText(location.lat, location.lng)

    if (contacts.length === 0) {
      // Use Web Share API as fallback
      if (navigator.share) {
        navigator.share({ title: 'URGENCE MOVA', text })
      } else {
        navigator.clipboard.writeText(text).then(() => {
          toast.success('Message d\'urgence copie. Envoyez-le a vos contacts.')
        })
      }
    } else {
      // Send SMS to all contacts
      contacts.forEach((c) => {
        window.open(`sms:${c.phone.replace(/\s/g, '')}?body=${encodeURIComponent(text)}`, '_self')
      })
      toast.success(`Alerte envoyee a ${contacts.length} contact(s)`)
    }

    onOpenChange(false)
  }, [contacts, location, onOpenChange])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="mova-glass">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-red-600">
            <Siren className="h-5 w-5" />
            Alerte SOS
          </DialogTitle>
          <DialogDescription>
            Voulez-vous envoyer votre position a vos contacts de confiance et aux secours ?
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 pt-2">
          {contacts.length > 0 ? (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3">
              <p className="text-sm text-red-800 font-medium mb-1">
                {contacts.length} contact(s) seront informes
              </p>
              <div className="flex flex-wrap gap-1">
                {contacts.map((c) => (
                  <Badge key={c.id} variant="outline" className="text-[10px] border-red-200">
                    {c.name}
                  </Badge>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-3">
              <p className="text-sm text-amber-800">
                Aucun contact de confiance configure. Un lien de partage sera ouvert.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="border-red-200 text-red-600 hover:bg-red-50"
              onClick={() => window.open('tel:115', '_self')}
            >
              <Phone className="h-4 w-4 mr-2" />
              Police (115)
            </Button>
            <Button
              variant="outline"
              className="border-orange-200 text-orange-600 hover:bg-orange-50"
              onClick={() => window.open('tel:118', '_self')}
            >
              <Phone className="h-4 w-4 mr-2" />
              Pompiers (118)
            </Button>
          </div>
        </div>
        <DialogFooter className="flex-col gap-2 sm:flex-col">
          <Button
            variant="destructive"
            className="w-full bg-red-600 hover:bg-red-700 text-white"
            onClick={handleShareAll}
          >
            <Share2 className="h-4 w-4 mr-2" />
            Envoyer ma position
          </Button>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Main Emergency View Component ─────────────────────────────────────────────

export default function EmergencyView() {
  const { goBack, user } = useAppStore()

  // ── State ──
  const [contacts, setContacts] = useState<EmergencyContact[]>([])
  const [addContactOpen, setAddContactOpen] = useState(false)
  const [sosAlertOpen, setSosAlertOpen] = useState(false)
  const [incidentOpen, setIncidentOpen] = useState(false)
  const [liveSharing, setLiveSharing] = useState(false)
  const [location, setLocation] = useState<LocationState>({
    lat: null,
    lng: null,
    accuracy: null,
    timestamp: null,
    error: null,
    loading: false,
  })

  // Mock trip data for display purposes
  const [activeTrip] = useState<ActiveTrip | null>(null)

  const locationWatchRef = useRef<number | null>(null)

  // ── Load contacts on mount ──
  const contactsRef = useRef(loadContacts())

  useEffect(() => {
    if (contactsRef.current.length > 0) {
      setContacts(contactsRef.current)
    }
  }, [])

  // ── Get current location ──
  const geoSupported = typeof navigator !== 'undefined' && !!navigator.geolocation

  useEffect(() => {
    if (!geoSupported) {
      return
    }

    const controller = new AbortController()

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
          timestamp: pos.timestamp,
          error: null,
          loading: false,
        })
      },
      (err) => {
        let errorMsg = 'Impossible d\'obtenir la position'
        if (err.code === 1) errorMsg = 'Permission de localisation refusee'
        if (err.code === 2) errorMsg = 'Position non disponible'
        if (err.code === 3) errorMsg = 'Delai d\'attente depasse'
        setLocation((prev) => ({
          ...prev,
          error: errorMsg,
          loading: false,
        }))
      },
      {
        enableHighAccuracy: true,
        timeout: 10_000,
        maximumAge: 30_000,
      }
    )

    // Watch position for live updates
    if (liveSharing) {
      locationWatchRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          setLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            timestamp: pos.timestamp,
            error: null,
            loading: false,
          })
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 5_000 }
      )
    }

    return () => {
      if (locationWatchRef.current !== null) {
        navigator.geolocation.clearWatch(locationWatchRef.current)
      }
    }
  }, [liveSharing])

  // ── Handlers ──
  const handleAddContact = useCallback((contact: EmergencyContact) => {
    setContacts((prev) => {
      if (prev.length >= MAX_CONTACTS) {
        toast.error(`Maximum ${MAX_CONTACTS} contacts autorises`)
        return prev
      }
      const updated = [...prev, contact]
      saveContacts(updated)
      toast.success(`${contact.name} ajoute aux contacts d'urgence`)
      return updated
    })
  }, [])

  const handleRemoveContact = useCallback((id: string) => {
    setContacts((prev) => {
      const contact = prev.find((c) => c.id === id)
      const updated = prev.filter((c) => c.id !== id)
      saveContacts(updated)
      if (contact) toast(`Contact ${contact.name} supprime`)
      return updated
    })
  }, [])

  const handleShareTrip = useCallback(async () => {
    if (location.lat === null || location.lng === null) {
      toast.error('Position non disponible')
      return
    }

    const text = buildShareText(location.lat, location.lng, user?.name)

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'MOVA - Partage de trajet',
          text,
        })
      } catch {
        // User cancelled or share failed
      }
    } else {
      await navigator.clipboard.writeText(text)
      toast.success('Lien de partage copie dans le presse-papiers')
    }
  }, [location, user?.name])

  const handleShareLocation = useCallback(
    (contact: EmergencyContact, via: 'sms' | 'whatsapp' | 'call') => {
      if (via === 'call') {
        window.open(`tel:${contact.phone.replace(/\s/g, '')}`, '_self')
        return
      }

      if (location.lat === null || location.lng === null) {
        toast.error('Position non disponible')
        return
      }

      const text = buildShareText(location.lat, location.lng)
      const cleanedPhone = contact.phone.replace(/\s/g, '')

      if (via === 'sms') {
        window.open(`sms:${cleanedPhone}?body=${encodeURIComponent(text)}`, '_self')
      } else if (via === 'whatsapp') {
        window.open(getWhatsAppUrl(cleanedPhone, text), '_blank')
      }
    },
    [location]
  )

  const handleToggleLiveSharing = useCallback((enabled: boolean) => {
    setLiveSharing(enabled)
    if (enabled) {
      toast.success('Partage de position active')
    } else {
      toast('Partage de position desactive')
      if (locationWatchRef.current !== null) {
        navigator.geolocation.clearWatch(locationWatchRef.current)
        locationWatchRef.current = null
      }
    }
  }, [])

  const handleNavigateToSupport = useCallback(() => {
    // Navigate to support center with pre-filled incident type
    window.location.hash = '#support?incident=true'
    toast.info('Redirection vers le support...')
  }, [])

  const remaining = MAX_CONTACTS - contacts.length

  // ── Render ──
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-40 mova-glass border-b">
        <div className="flex items-center gap-3 px-4 py-3">
          <Button variant="ghost" size="icon" onClick={goBack} className="shrink-0">
            <ChevronRight className="h-5 w-5 rotate-180" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-red-600 flex items-center justify-center">
              <ShieldAlert className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Securite & Urgence</h1>
              <p className="text-xs text-muted-foreground">Protegez-vous en tout temps</p>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 py-5 space-y-5 max-w-lg mx-auto pb-24">
        {/* SOS Button */}
        <div className="flex justify-center py-4">
          <SosButton
            onClick={() => setSosAlertOpen(true)}
            isDuringTrip={activeTrip !== null}
          />
        </div>

        {/* Location Display */}
        <LocationDisplay location={location} />

        {/* Trip Info */}
        <TripInfoCard trip={activeTrip} />

        <Separator />

        {/* Share Trip */}
        <div className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Share2 className="h-4 w-4 text-emerald-600" />
            Partager mon trajet
          </h3>
          <div className="flex items-center justify-between rounded-lg border bg-card p-3 mova-card-hover">
            <div className="flex items-center gap-2">
              <Navigation className="h-4 w-4 text-emerald-600" />
              <span className="text-sm font-medium">Partage en direct</span>
            </div>
            <Switch
              checked={liveSharing}
              onCheckedChange={handleToggleLiveSharing}
              className="data-[state=checked]:bg-emerald-600"
            />
          </div>
          <Button
            variant="outline"
            className="w-full justify-start gap-2 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
            onClick={handleShareTrip}
          >
            <Share2 className="h-4 w-4" />
            Partager ma position avec mes contacts
          </Button>
        </div>

        <Separator />

        {/* Emergency Contacts */}
        <div className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Users className="h-4 w-4 text-emerald-600" />
            Contacts de confiance
          </h3>
          <EmergencyContactsList
            contacts={contacts}
            onRemove={handleRemoveContact}
            onShareLocation={handleShareLocation}
            location={location}
          />
          {remaining > 0 && (
            <Button
              variant="outline"
              className="w-full justify-center gap-2 border-dashed border-emerald-300 text-emerald-700 hover:bg-emerald-50"
              onClick={() => setAddContactOpen(true)}
            >
              <UserPlus className="h-4 w-4" />
              Ajouter un contact ({remaining} restant{remaining > 1 ? 's' : ''})
            </Button>
          )}
        </div>

        <Separator />

        {/* Emergency Numbers */}
        <EmergencyNumbersGrid />

        <Separator />

        {/* Report Incident */}
        <div className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <FileWarning className="h-4 w-4 text-amber-500" />
            Signaler un incident
          </h3>
          <Card className="p-4 mova-card-hover">
            <p className="text-sm text-muted-foreground mb-3">
              Vous avez rencontre un probleme pendant votre trajet ? Signalez-le pour que nous puissions agir.
            </p>
            <Button
              variant="outline"
              className="w-full border-amber-200 text-amber-700 hover:bg-amber-50"
              onClick={() => setIncidentOpen(true)}
            >
              <FileWarning className="h-4 w-4 mr-2" />
              Signaler un incident
            </Button>
          </Card>
        </div>

        <Separator />

        {/* Safety Tips */}
        <div className="space-y-3">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Conseils de securite
          </h3>
          <div className="space-y-2">
            {[
              { tip: 'Verifiez toujours le nom et la plaque du vehicule avant de monter', icon: Eye },
              { tip: 'Partagez votre trajet avec un proche a chaque course', icon: Share2 },
              { tip: 'Activez le partage de position en direct', icon: Navigation },
              { tip: 'En cas d\'urgence, utilisez le bouton SOS immediatement', icon: ShieldAlert },
              { tip: 'Ne partagez jamais vos informations de paiement', icon: Lock },
            ].map((item, idx) => {
              const Icon = item.icon
              return (
                <div
                  key={idx}
                  className="flex items-start gap-3 rounded-lg border bg-card p-3 mova-card-hover"
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 mt-0.5">
                    <Icon className="h-3.5 w-3.5 text-emerald-700" />
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {item.tip}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Dialogs */}
      <AddContactDialog
        open={addContactOpen}
        onOpenChange={setAddContactOpen}
        onSave={handleAddContact}
        remaining={remaining}
      />
      <SosAlertDialog
        open={sosAlertOpen}
        onOpenChange={setSosAlertOpen}
        contacts={contacts}
        location={location}
      />
      <IncidentReportDialog
        open={incidentOpen}
        onOpenChange={setIncidentOpen}
      />
    </div>
  )
}
