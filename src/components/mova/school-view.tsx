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
  GraduationCap,
  MapPin,
  Shield,
  Bell,
  CheckCircle2,
  Clock,
  Users,
  Star,
  Heart,
  Eye,
  User,
  School,
  Home,
  Calendar,
  Package,
  ChevronRight,
  CircleCheck,
  Pause,
  XCircle,
  Sparkles,
  TrendingUp,
} from 'lucide-react'

/* ─── Static data ──────────────────────────────────────────────────────────── */

const CONAKRY_LOCATIONS = [
  { name: 'Aéroport Gbessia', zone: 'Matoto' },
  { name: 'Marché Madina', zone: 'Matam' },
  { name: 'Hôtel Riviera', zone: 'Kaloum' },
  { name: 'Palais du Peuple', zone: 'Dixinn' },
  { name: 'Centre-ville Kaloum', zone: 'Kaloum' },
  { name: 'Kipé', zone: 'Ratoma' },
  { name: 'Cosa', zone: 'Matoto' },
  { name: 'Belle Vue', zone: 'Matam' },
  { name: 'Corniche Nord', zone: 'Dixinn' },
  { name: 'Université Gammal', zone: 'Ratoma' },
]

const SCHOOLS = [
  'Lycée Kipé', 'Lycée Donka', 'Lycée Sainte-Marie',
  'École primaire Almamya', 'Lycée Alpha Condé', 'Lycée Jean Paul II',
  'École les Petits Lutins', 'Complexe Scolaire Le Progrès',
  'Lycée Boulbinet', 'École Internationale de Conakry',
  'Collège Saint-Joseph', 'Groupe Scolaire Marie Curie',
]

const PRICING_PACKAGES = [
  {
    id: 'monthly' as const,
    label: 'Mensuel',
    price: 150000,
    months: 1,
    icon: Calendar,
    color: 'emerald' as const,
    popular: false,
    features: ['Transport aller-retour', 'Suivi GPS en temps réel', 'Notifications parents'],
  },
  {
    id: 'quarterly' as const,
    label: 'Trimestriel',
    price: 400000,
    months: 3,
    icon: Package,
    color: 'amber' as const,
    popular: true,
    features: ['Transport aller-retour', 'Suivi GPS en temps réel', 'Notifications parents', 'Priorité de réservation', 'Support prioritaire'],
  },
  {
    id: 'yearly' as const,
    label: 'Annuel',
    price: 1400000,
    months: 12,
    icon: Sparkles,
    color: 'emerald' as const,
    popular: false,
    features: ['Transport aller-retour', 'Suivi GPS en temps réel', 'Notifications parents', 'Priorité de réservation', 'Support dédié', 'Assurance incluse'],
  },
]

const SAFETY_FEATURES = [
  {
    icon: Eye,
    title: 'Courses suivies',
    description: 'Suivi en temps réel de chaque trajet',
  },
  {
    icon: CheckCircle2,
    title: 'Chauffeurs vérifiés',
    description: 'Vérification casier judiciaire et expérience',
  },
  {
    icon: Bell,
    title: 'Notifications en direct',
    description: 'Alertes embarquement, arrivée et retard',
  },
]

interface DemoChild {
  id: string
  childName: string
  schoolName: string
  homeZone: string
  schoolZone: string
  schedule: string
  packageType: string
  price: number
  status: 'active' | 'paused' | 'expired' | 'cancelled'
  startDate: string
  expiryDate: string | null
}

function generateDemoChildren(): DemoChild[] {
  return [
    {
      id: 'demo-sch-1',
      childName: 'Aminata Diallo',
      schoolName: 'Lycée Kipé',
      homeZone: 'Matam',
      schoolZone: 'Ratoma',
      schedule: 'both',
      packageType: 'quarterly',
      price: 400000,
      status: 'active',
      startDate: '2025-01-15',
      expiryDate: '2025-04-15',
    },
    {
      id: 'demo-sch-2',
      childName: 'Ibrahim Camara',
      schoolName: 'École les Petits Lutins',
      homeZone: 'Kaloum',
      schoolZone: 'Dixinn',
      schedule: 'morning',
      packageType: 'monthly',
      price: 150000,
      status: 'active',
      startDate: '2025-02-01',
      expiryDate: '2025-03-01',
    },
    {
      id: 'demo-sch-3',
      childName: 'Fatoumata Bah',
      schoolName: 'Lycée Sainte-Marie',
      homeZone: 'Matoto',
      schoolZone: 'Kaloum',
      schedule: 'both',
      packageType: 'yearly',
      price: 1400000,
      status: 'active',
      startDate: '2024-09-01',
      expiryDate: '2025-09-01',
    },
    {
      id: 'demo-sch-4',
      childName: 'Mamadou Sylla',
      schoolName: 'Collège Saint-Joseph',
      homeZone: 'Ratoma',
      schoolZone: 'Matam',
      schedule: 'afternoon',
      packageType: 'monthly',
      price: 150000,
      status: 'paused',
      startDate: '2024-11-01',
      expiryDate: '2024-12-01',
    },
  ]
}

function getScheduleLabel(schedule: string): string {
  switch (schedule) {
    case 'morning': return 'Matin uniquement'
    case 'afternoon': return 'Après-midi uniquement'
    case 'both': return 'Aller-retour'
    default: return schedule
  }
}

function getPackageLabel(pkg: string): string {
  return PRICING_PACKAGES.find((p) => p.id === pkg)?.label || pkg
}

function getStatusInfo(status: string) {
  switch (status) {
    case 'active':
      return (
        <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">
          <CircleCheck className="w-3 h-3 mr-1" />Actif
        </Badge>
      )
    case 'paused':
      return (
        <Badge className="bg-amber-100 text-amber-700 border-amber-200">
          <Pause className="w-3 h-3 mr-1" />En pause
        </Badge>
      )
    case 'expired':
      return (
        <Badge className="bg-gray-100 text-gray-600 border-gray-200">
          <Clock className="w-3 h-3 mr-1" />Expiré
        </Badge>
      )
    case 'cancelled':
      return (
        <Badge className="bg-red-100 text-red-700 border-red-200">
          <XCircle className="w-3 h-3 mr-1" />Annulé
        </Badge>
      )
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

/* ─── Main component ───────────────────────────────────────────────────────── */

export default function SchoolView() {
  const { user, goBack } = useAppStore()
  const [mounted, setMounted] = useState(false)

  // Form state
  const [childName, setChildName] = useState('')
  const [schoolName, setSchoolName] = useState('')
  const [homeAddress, setHomeAddress] = useState('')
  const [homeZone, setHomeZone] = useState('')
  const [schedule, setSchedule] = useState('both')
  const [packageType, setPackageType] = useState<string>('monthly')

  // Children state
  const [children] = useState<DemoChild[]>(() => generateDemoChildren())
  const [childFilter, setChildFilter] = useState('all')

  // Dialog state
  const [registerDialogOpen, setRegisterDialogOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [selectedChild, setSelectedChild] = useState<DemoChild | null>(null)

  useEffect(() => {
    queueMicrotask(() => setMounted(true))
  }, [])

  const selectedPackage = PRICING_PACKAGES.find((p) => p.id === packageType) || PRICING_PACKAGES[0]

  const handleSubmitRegistration = useCallback(async () => {
    if (!user || !childName || !schoolName || !homeAddress) {
      toast.error('Veuillez remplir tous les champs requis')
      return
    }

    setIsSubmitting(true)
    try {
      const res = await fetch('/api/mova/school', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parentId: user.id,
          childName,
          schoolName,
          homeAddress,
          pickupLat: 9.5090,
          pickupLng: -13.7120,
          pickupZone: homeZone || 'Kaloum',
          schoolAddress: schoolName,
          dropoffLat: 9.5380,
          dropoffLng: -13.6950,
          dropoffZone: 'Dixinn',
          schedule,
          packageType,
        }),
      })

      const data = await res.json()
      if (res.ok && data.success) {
        toast.success(`${childName} inscrit(e) avec succès au transport scolaire !`)
        setRegisterDialogOpen(false)
        // Reset form
        setChildName('')
        setSchoolName('')
        setHomeAddress('')
        setHomeZone('')
        setSchedule('both')
        setPackageType('monthly')
      } else {
        toast.error(data.error || 'Erreur lors de l\'inscription')
      }
    } catch {
      toast.error('Erreur de connexion au serveur')
    } finally {
      setIsSubmitting(false)
    }
  }, [user, childName, schoolName, homeAddress, homeZone, schedule, packageType])

  // Filter children
  const filteredChildren = childFilter === 'all'
    ? children
    : children.filter((c) => c.status === childFilter)

  const activeCount = children.filter((c) => c.status === 'active').length
  const totalMonthlySpent = children
    .filter((c) => c.status === 'active')
    .reduce((sum, c) => {
      const months = PRICING_PACKAGES.find((p) => p.id === c.packageType)?.months || 1
      return sum + Math.round(c.price / months)
    }, 0)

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
              <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center">
                <GraduationCap className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h1 className="text-lg font-bold">Transport Scolaire</h1>
                <p className="text-xs text-muted-foreground">Sécurité & confiance</p>
              </div>
            </div>
          </div>
        </header>

        <div className="p-4 space-y-6">
          {/* ─── Safety Info Card ─── */}
          <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-950/20 dark:to-card">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4 text-emerald-500" />
                <span className="text-sm font-semibold">Sécurité garantie</span>
              </div>
              <div className="space-y-3">
                {SAFETY_FEATURES.map((feature) => {
                  const FeatureIcon = feature.icon
                  return (
                    <div key={feature.title} className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
                        <FeatureIcon className="w-4.5 h-4.5 text-emerald-600" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{feature.title}</p>
                        <p className="text-xs text-muted-foreground">{feature.description}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>

          {/* ─── Stats Summary ─── */}
          <div className="grid grid-cols-2 gap-3">
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <Users className="w-4 h-4 text-emerald-500" />
                <span className="text-xs text-muted-foreground">Enfants actifs</span>
              </div>
              <p className="text-xl font-bold">{activeCount}</p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-1">
                <TrendingUp className="w-4 h-4 text-amber-500" />
                <span className="text-xs text-muted-foreground">Dépense mensuelle</span>
              </div>
              <p className="text-xl font-bold">{formatGNF(totalMonthlySpent)}</p>
            </Card>
          </div>

          {/* ─── Tabs ─── */}
          <Tabs defaultValue="register" className="w-full">
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="register" className="gap-1.5">
                <User className="w-3.5 h-3.5" />
                Inscrire
              </TabsTrigger>
              <TabsTrigger value="children" className="gap-1.5">
                <Users className="w-3.5 h-3.5" />
                Mes enfants ({children.length})
              </TabsTrigger>
            </TabsList>

            {/* ─── Registration Tab ─── */}
            <TabsContent value="register" className="space-y-4 mt-4">
              {/* Pricing Packages */}
              <div>
                <Label className="text-sm font-semibold mb-2 block flex items-center gap-1.5">
                  <Star className="w-3.5 h-3.5 text-amber-500" />
                  Forfaits disponibles
                </Label>
                <div className="grid gap-3">
                  {PRICING_PACKAGES.map((pkg) => {
                    const PkgIcon = pkg.icon
                    const isSelected = packageType === pkg.id
                    const monthlyPrice = Math.round(pkg.price / pkg.months)
                    return (
                      <button
                        key={pkg.id}
                        onClick={() => setPackageType(pkg.id)}
                        className={`relative rounded-xl border p-4 text-left transition-all ${
                          isSelected
                            ? pkg.popular
                              ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-200 dark:bg-amber-950/30'
                              : 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200 dark:bg-emerald-950/30'
                            : 'border-border bg-card hover:border-emerald-300'
                        }`}
                      >
                        {pkg.popular && (
                          <Badge className="absolute -top-2 right-3 bg-amber-500 text-white text-[10px] px-2 py-0">
                            Populaire
                          </Badge>
                        )}
                        <div className="flex items-start gap-3">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            pkg.color === 'amber' ? 'bg-amber-100' : 'bg-emerald-100'
                          }`}>
                            <PkgIcon className={`w-5 h-5 ${
                              pkg.color === 'amber' ? 'text-amber-600' : 'text-emerald-600'
                            }`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <span className="font-semibold">{pkg.label}</span>
                              <span className="text-lg font-bold text-emerald-600">{formatGNF(pkg.price)}</span>
                            </div>
                            <p className="text-xs text-muted-foreground">
                              soit {formatGNF(monthlyPrice)}/mois · {pkg.months} mois
                            </p>
                            {pkg.id === 'quarterly' && (
                              <p className="text-[10px] text-amber-600 font-medium mt-0.5">
                                Économisez {formatGNF(150000 * 3 - 400000)} vs mensuel
                              </p>
                            )}
                            {pkg.id === 'yearly' && (
                              <p className="text-[10px] text-emerald-600 font-medium mt-0.5">
                                Économisez {formatGNF(150000 * 12 - 1400000)} vs mensuel
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-1.5 mt-3">
                          {pkg.features.map((feature) => (
                            <span
                              key={feature}
                              className="text-[10px] bg-background/60 text-muted-foreground px-2 py-0.5 rounded-full border"
                            >
                              {feature}
                            </span>
                          ))}
                        </div>
                      </button>
                    )
                  })}
                </div>
              </div>

              <Separator />

              {/* Registration Form */}
              <div className="space-y-3">
                <Label className="text-sm font-semibold flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5" />
                  Informations de l'enfant
                </Label>

                <div className="space-y-1.5">
                  <Label htmlFor="sch-child" className="text-xs text-muted-foreground">Nom complet de l'enfant</Label>
                  <Input
                    id="sch-child"
                    placeholder="Ex: Aminata Diallo"
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sch-school" className="text-xs text-muted-foreground">École</Label>
                  <Select value={schoolName} onValueChange={setSchoolName}>
                    <SelectTrigger id="sch-school">
                      <SelectValue placeholder="Sélectionner l'école" />
                    </SelectTrigger>
                    <SelectContent>
                      {SCHOOLS.map((school) => (
                        <SelectItem key={school} value={school}>{school}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="sch-home" className="text-xs text-muted-foreground">Adresse du domicile</Label>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <Select value={homeZone} onValueChange={setHomeZone}>
                        <SelectTrigger>
                          <SelectValue placeholder="Quartier" />
                        </SelectTrigger>
                        <SelectContent>
                          {['Kaloum', 'Dixinn', 'Matam', 'Ratoma', 'Matoto'].map((zone) => (
                            <SelectItem key={zone} value={zone}>{zone}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex-[2]">
                      <Select value={homeAddress} onValueChange={setHomeAddress}>
                        <SelectTrigger>
                          <SelectValue placeholder="Adresse précise" />
                        </SelectTrigger>
                        <SelectContent>
                          {CONAKRY_LOCATIONS
                            .filter((loc) => !homeZone || loc.zone === homeZone)
                            .map((loc) => (
                              <SelectItem key={loc.name} value={loc.name}>
                                {loc.name} ({loc.zone})
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Horaire</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { value: 'morning', label: 'Matin', icon: '🌅' },
                      { value: 'afternoon', label: 'Après-midi', icon: '🌇' },
                      { value: 'both', label: 'Aller-retour', icon: '🔄' },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setSchedule(opt.value)}
                        className={`rounded-lg border p-2.5 text-center text-xs transition-all ${
                          schedule === opt.value
                            ? 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200 dark:bg-emerald-950/30'
                            : 'border-border bg-card hover:border-emerald-300'
                        }`}
                      >
                        <div className="text-lg mb-0.5">{opt.icon}</div>
                        <div className="font-medium">{opt.label}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Submit button */}
              <Button
                className="w-full bg-amber-500 hover:bg-amber-600 text-white font-semibold py-6"
                size="lg"
                disabled={!childName || !schoolName || !homeAddress}
                onClick={() => setRegisterDialogOpen(true)}
              >
                Inscrire mon enfant
                <GraduationCap className="w-4 h-4 ml-2" />
              </Button>
            </TabsContent>

            {/* ─── Children Tab ─── */}
            <TabsContent value="children" className="mt-4 space-y-3">
              {/* Filter buttons */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {[
                  { value: 'all', label: 'Tous' },
                  { value: 'active', label: 'Actifs' },
                  { value: 'paused', label: 'En pause' },
                  { value: 'expired', label: 'Expirés' },
                ].map((f) => (
                  <Button
                    key={f.value}
                    variant={childFilter === f.value ? 'default' : 'outline'}
                    size="sm"
                    className={`shrink-0 text-xs ${childFilter === f.value ? 'bg-amber-500 hover:bg-amber-600' : ''}`}
                    onClick={() => setChildFilter(f.value)}
                  >
                    {f.label}
                  </Button>
                ))}
              </div>

              {/* Children list */}
              <ScrollArea className="max-h-[500px]">
                <div className="space-y-3">
                  {filteredChildren.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Users className="w-10 h-10 mx-auto mb-3 opacity-30" />
                      <p className="text-sm">Aucun enfant inscrit</p>
                      <p className="text-xs mt-1">Inscrivez votre premier enfant pour commencer</p>
                    </div>
                  ) : (
                    filteredChildren.map((child) => (
                      <Card key={child.id} className="mova-card-hover overflow-hidden">
                        <CardContent className="p-0">
                          {/* Status strip */}
                          <div className={`h-1 w-full ${
                            child.status === 'active' ? 'bg-emerald-500' :
                            child.status === 'paused' ? 'bg-amber-400' :
                            child.status === 'expired' ? 'bg-gray-300' : 'bg-red-400'
                          }`} />
                          <div className="p-4">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center">
                                  <span className="text-lg">
                                    {child.childName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                                  </span>
                                </div>
                                <div>
                                  <p className="font-semibold text-sm">{child.childName}</p>
                                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                                    <School className="w-3 h-3" />
                                    {child.schoolName}
                                  </p>
                                </div>
                              </div>
                              {getStatusInfo(child.status)}
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <Home className="w-3 h-3" />
                                <span>Domicile: {child.homeZone}</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <MapPin className="w-3 h-3" />
                                <span>École: {child.schoolZone}</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <Clock className="w-3 h-3" />
                                <span>{getScheduleLabel(child.schedule)}</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <Package className="w-3 h-3" />
                                <span>Forfait {getPackageLabel(child.packageType)}</span>
                              </div>
                            </div>

                            <Separator className="my-3" />

                            <div className="flex items-center justify-between">
                              <div>
                                <p className="text-xs text-muted-foreground">Forfait</p>
                                <p className="text-sm font-bold text-emerald-600">{formatGNF(child.price)}</p>
                              </div>
                              {child.expiryDate && (
                                <p className="text-xs text-muted-foreground">
                                  Expire: {child.expiryDate}
                                </p>
                              )}
                              <Button
                                variant="outline"
                                size="sm"
                                className="text-xs h-8"
                                onClick={() => setSelectedChild(child)}
                              >
                                Détails
                                <ChevronRight className="w-3 h-3 ml-1" />
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>

          {/* ─── Testimonials / Trust ─── */}
          <section>
            <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50 to-amber-50/50 dark:from-emerald-950/20 dark:to-amber-950/10">
              <CardContent className="p-4 text-center">
                <Heart className="w-6 h-6 text-red-400 mx-auto mb-2" />
                <p className="text-sm font-semibold mb-1">La confiance de +500 familles à Conakry</p>
                <div className="flex items-center justify-center gap-1 mb-2">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className="w-4 h-4 text-amber-400 fill-amber-400" />
                  ))}
                  <span className="text-xs text-muted-foreground ml-1">4.9/5</span>
                </div>
                <p className="text-xs text-muted-foreground italic">
                  &ldquo;MOVA Transport Scolaire me donne une tranquillité d'esprit totale.
                  Je sais exactement quand mon fils est arrivé à l'école.&rdquo;
                </p>
                <p className="text-xs font-medium text-muted-foreground mt-1">
                  — Aïssatou, mère de 2 enfants
                </p>
              </CardContent>
            </Card>
          </section>
        </div>

        {/* ─── Registration Confirmation Dialog ─── */}
        <Dialog open={registerDialogOpen} onOpenChange={setRegisterDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-amber-500" />
                Confirmer l'inscription
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Enfant</span>
                  <span className="font-medium">{childName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">École</span>
                  <span className="font-medium">{schoolName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Domicile</span>
                  <span className="font-medium">{homeAddress} ({homeZone})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Horaire</span>
                  <span className="font-medium">{getScheduleLabel(schedule)}</span>
                </div>
                <Separator />
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Forfait</span>
                  <span className="font-medium">{selectedPackage.label}</span>
                </div>
              </div>
              <div className="bg-amber-50 rounded-xl p-4 text-center dark:bg-amber-950/30">
                <p className="text-sm text-muted-foreground">Montant à payer</p>
                <p className="text-3xl font-bold text-amber-600">{formatGNF(selectedPackage.price)}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {formatGNF(Math.round(selectedPackage.price / selectedPackage.months))}/mois pendant {selectedPackage.months} mois
                </p>
              </div>
            </div>
            <DialogFooter className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setRegisterDialogOpen(false)}
                disabled={isSubmitting}
              >
                Annuler
              </Button>
              <Button
                className="bg-amber-500 hover:bg-amber-600 text-white"
                onClick={handleSubmitRegistration}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Inscription...' : 'Confirmer'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ─── Child Detail Dialog ─── */}
        <Dialog open={!!selectedChild} onOpenChange={() => setSelectedChild(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <User className="w-5 h-5 text-amber-500" />
                Détails de l'inscription
              </DialogTitle>
            </DialogHeader>
            {selectedChild && (
              <div className="space-y-4 py-2">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-amber-100 flex items-center justify-center">
                    <span className="text-xl">
                      {selectedChild.childName.split(' ').map(n => n[0]).join('').slice(0, 2)}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold">{selectedChild.childName}</p>
                    {getStatusInfo(selectedChild.status)}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="space-y-0.5">
                    <p className="text-xs text-muted-foreground">École</p>
                    <p className="font-medium flex items-center gap-1">
                      <School className="w-3 h-3 text-muted-foreground" />
                      {selectedChild.schoolName}
                    </p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs text-muted-foreground">Zone école</p>
                    <p className="font-medium">{selectedChild.schoolZone}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs text-muted-foreground">Zone domicile</p>
                    <p className="font-medium">{selectedChild.homeZone}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs text-muted-foreground">Horaire</p>
                    <p className="font-medium">{getScheduleLabel(selectedChild.schedule)}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs text-muted-foreground">Forfait</p>
                    <p className="font-medium">{getPackageLabel(selectedChild.packageType)}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs text-muted-foreground">Date début</p>
                    <p className="font-medium">{selectedChild.startDate}</p>
                  </div>
                  {selectedChild.expiryDate && (
                    <div className="space-y-0.5 col-span-2">
                      <p className="text-xs text-muted-foreground">Date d'expiration</p>
                      <p className="font-medium">{selectedChild.expiryDate}</p>
                    </div>
                  )}
                </div>
                <Separator />
                <div className="bg-amber-50 rounded-xl p-3 text-center dark:bg-amber-950/30">
                  <p className="text-xs text-muted-foreground">Prix du forfait</p>
                  <p className="text-2xl font-bold text-amber-600">{formatGNF(selectedChild.price)}</p>
                </div>
                <div className="flex gap-2">
                  {selectedChild.status === 'active' && (
                    <Button variant="outline" className="flex-1" size="sm">
                      <Pause className="w-3 h-3 mr-1" />
                      Mettre en pause
                    </Button>
                  )}
                  {selectedChild.status === 'paused' && (
                    <Button variant="outline" className="flex-1 bg-emerald-50 text-emerald-600 border-emerald-200" size="sm">
                      <CircleCheck className="w-3 h-3 mr-1" />
                      Réactiver
                    </Button>
                  )}
                  <Button variant="outline" className="flex-1 text-red-600 hover:bg-red-50 hover:text-red-700 border-red-200" size="sm">
                    <XCircle className="w-3 h-3 mr-1" />
                    Annuler
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
