'use client'

import { useState, useEffect } from 'react'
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
import {
  ArrowLeft,
  GraduationCap,
  MapPin,
  Clock,
  Sun,
  Moon,
  Calendar,
  CheckCircle2,
  Users,
  School,
  Home,
  Star,
  Shield,
  Baby,
  Bus,
  X,
  Loader2,
} from 'lucide-react'

const SCHOOLS = [
  'Ecole Primaire Almamya',
  'Lycee Donka',
  'Lycee Kipé',
  'Ecole Francaise de Conakry',
  'Collège Sainte-Marie',
  'Institut Pasteur',
  'Ecole Primaire Sandervalia',
  'Lycée Saint-Joseph',
  'CEFA Conakry',
  'Université Général Lansana Conté',
]

const SCHEDULES = [
  { id: 'morning', label: 'Matin', icon: Sun, desc: '07h00 - 08h30', time: 'Aller seuleument' },
  { id: 'afternoon', label: 'Apres-midi', icon: Moon, desc: '15h00 - 16h30', time: 'Retour seuleument' },
  { id: 'both', label: 'Aller-retour', icon: Clock, desc: '07h00 & 15h00', time: 'Trajets aller et retour' },
]

const PACKAGES = [
  { id: 'monthly', label: 'Mensuel', price: 150000, discount: 0, duration: '1 mois' },
  { id: 'quarterly', label: 'Trimestriel', price: 400000, discount: 50000, duration: '3 mois' },
  { id: 'yearly', label: 'Annuel', price: 1400000, discount: 400000, duration: '12 mois' },
]

function formatGNF(amount: number) {
  return amount.toLocaleString('fr-FR') + ' GNF'
}

export default function SchoolView() {
  const { goBack, user } = useAppStore()
  const [childName, setChildName] = useState('')
  const [childClass, setChildClass] = useState('')
  const [school, setSchool] = useState('')
  const [homeAddress, setHomeAddress] = useState('')
  const [schedule, setSchedule] = useState('both')
  const [selectedPackage, setSelectedPackage] = useState('monthly')
  const [showForm, setShowForm] = useState(false)
  const [subscriptions, setSubscriptions] = useState<Array<{
    id: string
    childName: string
    childClass?: string
    school: string
    schedule: string
    package: string
    status: string
    startDate: string
    endDate: string
    price: number
    homeAddress?: string
  }>>([])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loadingSubscriptions, setLoadingSubscriptions] = useState(true)

  const selectedScheduleData = SCHEDULES.find(s => s.id === schedule)
  const selectedPackageData = PACKAGES.find(p => p.id === selectedPackage)

  const SCHEDULE_LABELS: Record<string, string> = {
    morning: 'Matin',
    afternoon: 'Apres-midi',
    both: 'Aller-retour',
  }
  const PACKAGE_LABELS: Record<string, string> = {
    monthly: 'Mensuel',
    quarterly: 'Trimestriel',
    yearly: 'Annuel',
  }

  // Fetch existing subscriptions from API on mount
  useEffect(() => {
    async function fetchSubscriptions() {
      try {
        const token = localStorage.getItem('mova_token')
        const headers: Record<string, string> = {}
        if (token) headers['Authorization'] = `Bearer ${token}`
        if (user?.id) headers['x-user-id'] = user.id

        const res = await fetch('/api/mova/school', { headers })
        if (!res.ok) throw new Error('Erreur serveur')
        const data = await res.json()
        if (data.subscriptions && data.subscriptions.length > 0) {
          const mapped = data.subscriptions.map((s: Record<string, unknown>) => ({
            id: s.id as string,
            childName: (s.childName as string) || '',
            school: (s.schoolName as string) || '',
            schedule: SCHEDULE_LABELS[(s.schedule as string)] || (s.schedule as string),
            package: PACKAGE_LABELS[(s.packageType as string)] || (s.packageType as string),
            status: (s.status as string) || 'active',
            startDate: s.startsAt
              ? new Date(s.startsAt as string).toISOString().split('T')[0]
              : '',
            endDate: s.expiresAt
              ? new Date(s.expiresAt as string).toISOString().split('T')[0]
              : '',
            price: (s.price as number) || 0,
            homeAddress: (s.homeAddress as string) || undefined,
          }))
          setSubscriptions(mapped)
        }
      } catch {
        // Keep empty — no fallback to mock data
      } finally {
        queueMicrotask(() => setLoadingSubscriptions(false))
      }
    }
    fetchSubscriptions()
  }, [user?.id])

  const handleSubmit = async () => {
    if (!childName || !school || !homeAddress) {
      toast.error('Veuillez remplir tous les champs obligatoires')
      return
    }

    setIsSubmitting(true)

    const newSubscription = {
      id: `sub-${Date.now()}`,
      childName,
      childClass: childClass || undefined,
      school,
      schedule: selectedScheduleData?.label ?? schedule,
      package: selectedPackageData?.label ?? selectedPackage,
      status: 'active' as const,
      startDate: new Date().toISOString().split('T')[0],
      endDate: (() => {
        const d = new Date()
        const months = selectedPackage === 'quarterly' ? 3 : selectedPackage === 'yearly' ? 12 : 1
        d.setMonth(d.getMonth() + months)
        return d.toISOString().split('T')[0]
      })(),
      price: selectedPackageData?.price ?? PACKAGES[0].price,
      homeAddress,
    }

    // Persist via bookings API with schema-compatible fields
    try {
      const token = localStorage.getItem('mova_token')
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      tomorrow.setHours(7, 0, 0, 0)

      const res = await fetch('/api/mova/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          passengerId: user?.id || 'demo',
          pickupAddress: homeAddress,
          pickupLat: 9.5092,
          pickupLng: -13.7122,
          pickupZone: 'Conakry',
          dropoffAddress: school,
          dropoffLat: 9.51,
          dropoffLng: -13.71,
          dropoffZone: 'Conakry',
          scheduledFor: tomorrow.toISOString(),
          vehicleType: 'van',
          notes: JSON.stringify({
            type: 'school',
            ...newSubscription,
          }),
        }),
      })
      const data = await res.json()
      if (!data.success) {
        toast.error(data.error || "Erreur lors de la creation de l'abonnement")
        return
      }
    } catch {
      toast.error("Erreur de connexion. L'abonnement a ete cree localement.")
    } finally {
      setIsSubmitting(false)
    }

    setSubscriptions((prev) => [newSubscription, ...prev])
    toast.success(`Abonnement cree pour ${childName}${childClass ? ` (${childClass})` : ''}. Confirmation par SMS.`)
    setShowForm(false)
    setChildName('')
    setChildClass('')
    setSchool('')
    setHomeAddress('')
    setSchedule('both')
    setSelectedPackage('monthly')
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
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold">MOVA Ecole</h1>
              <p className="text-xs text-muted-foreground">Transport scolaire securise</p>
            </div>
          </div>
        </div>
      </div>

      <ScrollArea className="h-[calc(100vh-64px)]">
        <div className="p-4 space-y-4 pb-24">
          {/* Stats */}
          <div className="grid grid-cols-3 gap-3">
            <Card className="mova-card-hover">
              <CardContent className="p-3 text-center">
                <Baby className="h-5 w-5 text-amber-500 mx-auto mb-1" />
                <p className="text-xs text-muted-foreground">Enfants</p>
                <p className="text-sm font-bold">+2 500</p>
              </CardContent>
            </Card>
            <Card className="mova-card-hover">
              <CardContent className="p-3 text-center">
                <School className="h-5 w-5 text-emerald-500 mx-auto mb-1" />
                <p className="text-xs text-muted-foreground">Ecoles</p>
                <p className="text-sm font-bold">45</p>
              </CardContent>
            </Card>
            <Card className="mova-card-hover">
              <CardContent className="p-3 text-center">
                <Shield className="h-5 w-5 text-emerald-500 mx-auto mb-1" />
                <p className="text-xs text-muted-foreground">Securise</p>
                <p className="text-sm font-bold">100%</p>
              </CardContent>
            </Card>
          </div>

          {/* Active Subscriptions */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Abonnements actifs</CardTitle>
                <Badge variant="secondary" className="bg-emerald-100 text-emerald-700">
                  {subscriptions.filter(s => s.status === 'active').length} actif{subscriptions.filter(s => s.status === 'active').length > 1 ? 's' : ''}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {loadingSubscriptions ? (
                <div className="space-y-3">
                  {Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="p-3 rounded-xl border border-border">
                      <div className="flex items-center gap-3 mb-3">
                        <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
                        <div className="flex-1 space-y-2">
                          <div className="h-4 w-24 bg-muted rounded animate-pulse" />
                          <div className="h-3 w-36 bg-muted rounded animate-pulse" />
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div className="h-3 w-16 bg-muted rounded animate-pulse" />
                        <div className="h-3 w-16 bg-muted rounded animate-pulse" />
                        <div className="h-3 w-16 bg-muted rounded animate-pulse" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : subscriptions.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
                    <GraduationCap className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="font-semibold text-base mb-1">Aucun abonnement</h3>
                  <p className="text-sm text-muted-foreground max-w-xs">Creez votre premier abonnement de transport scolaire.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {subscriptions.map((sub) => (
                    <div
                      key={sub.id}
                      className="p-3 rounded-xl border border-border"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center">
                            <Baby className="h-4 w-4 text-amber-600" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold">{sub.childName}</p>
                            <p className="text-xs text-muted-foreground">{sub.school}</p>
                          </div>
                        </div>
                        <Badge
                          variant={sub.status === 'active' ? 'default' : 'secondary'}
                          className={
                            sub.status === 'active'
                              ? 'bg-emerald-100 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-gray-100 text-gray-500'
                          }
                        >
                          {sub.status === 'active' ? 'Actif' : 'Expire'}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <p className="text-muted-foreground">Horaire</p>
                          <p className="font-medium">{sub.schedule}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Formule</p>
                          <p className="font-medium">{sub.package}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Prix</p>
                          <p className="font-medium text-emerald-600">{formatGNF(sub.price)}</p>
                        </div>
                      </div>
                      {sub.status === 'active' && (
                        <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          <span>Expire le {sub.endDate}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* New Subscription Form */}
          {!showForm ? (
            <Button
              className="w-full bg-emerald-600 hover:bg-emerald-700 h-12 text-base font-semibold mova-gradient"
              onClick={() => setShowForm(true)}
            >
              <GraduationCap className="h-5 w-5 mr-2" />
              Nouvel abonnement
            </Button>
          ) : (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">Nouvel abonnement</CardTitle>
                  <Button variant="ghost" size="icon" onClick={() => setShowForm(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Route Visualization */}
                <div className="flex items-center gap-3 p-4 bg-emerald-50 dark:bg-emerald-950/20 rounded-xl">
                  <div className="flex flex-col items-center">
                    <Home className="h-4 w-4 text-emerald-500" />
                    <div className="w-0.5 h-6 bg-emerald-300" />
                    <Bus className="h-4 w-4 text-amber-500" />
                    <div className="w-0.5 h-6 bg-emerald-300" />
                    <School className="h-4 w-4 text-emerald-500" />
                  </div>
                  <div className="flex-1 space-y-3">
                    <div>
                      <p className="text-xs text-muted-foreground">Domicile</p>
                      <p className="text-sm font-medium">{homeAddress || 'Non defini'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Transport scolaire</p>
                      <p className="text-sm font-medium text-amber-600">Bus MOVA Ecole</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Ecole</p>
                      <p className="text-sm font-medium">{school || 'Non definie'}</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Nom de l'enfant *</Label>
                  <Input
                    placeholder="Ex: Aminata Diallo"
                    value={childName}
                    onChange={(e) => setChildName(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Classe</Label>
                  <Input
                    placeholder="Ex: CM2, 6eme, 3eme..."
                    value={childClass}
                    onChange={(e) => setChildClass(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Ecole *</Label>
                  <Select value={school} onValueChange={setSchool}>
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Choisir l'ecole" />
                    </SelectTrigger>
                    <SelectContent>
                      {SCHOOLS.map((s) => (
                        <SelectItem key={s} value={s}>{s}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium">Adresse du domicile *</Label>
                  <Input
                    placeholder="Ex: Kaloum, pres du marche"
                    value={homeAddress}
                    onChange={(e) => setHomeAddress(e.target.value)}
                  />
                </div>

                {/* Schedule */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Horaire</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {SCHEDULES.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => setSchedule(s.id)}
                        className={`p-3 rounded-xl border-2 text-center transition-all ${
                          schedule === s.id
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20'
                            : 'border-transparent bg-muted hover:bg-muted/80'
                        }`}
                      >
                        <s.icon className={`h-4 w-4 mx-auto mb-1 ${
                          schedule === s.id ? 'text-emerald-600' : 'text-muted-foreground'
                        }`} />
                        <p className={`text-xs font-medium ${
                          schedule === s.id ? 'text-emerald-700' : ''
                        }`}>{s.label}</p>
                      </button>
                    ))}
                  </div>
                  {selectedScheduleData && (
                    <p className="text-xs text-muted-foreground text-center">
                      {selectedScheduleData.desc} - {selectedScheduleData.time}
                    </p>
                  )}
                </div>

                {/* Package */}
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Formule</Label>
                  <div className="space-y-2">
                    {PACKAGES.map((pkg) => (
                      <button
                        key={pkg.id}
                        onClick={() => setSelectedPackage(pkg.id)}
                        className={`w-full flex items-center justify-between p-3 rounded-xl border-2 transition-all ${
                          selectedPackage === pkg.id
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/20'
                            : 'border-transparent bg-muted hover:bg-muted/80'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                            selectedPackage === pkg.id ? 'bg-emerald-100' : 'bg-gray-200 dark:bg-gray-700'
                          }`}>
                            <Calendar className={`h-4 w-4 ${
                              selectedPackage === pkg.id ? 'text-emerald-600' : 'text-muted-foreground'
                            }`} />
                          </div>
                          <div className="text-left">
                            <p className={`text-sm font-medium ${
                              selectedPackage === pkg.id ? 'text-emerald-700' : ''
                            }`}>{pkg.label}</p>
                            <p className="text-xs text-muted-foreground">{pkg.duration}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-emerald-600">{formatGNF(pkg.price)}</p>
                          {pkg.discount > 0 && (
                            <p className="text-xs text-amber-600 line-through">{formatGNF(pkg.price + pkg.discount)}</p>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Summary */}
                {selectedPackageData && (
                  <div className="bg-emerald-50 dark:bg-emerald-950/30 rounded-xl p-4 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Enfant</span>
                      <span className="font-medium">{childName || '-'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Ecole</span>
                      <span className="font-medium">{school || '-'}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Horaire</span>
                      <span className="font-medium">{selectedScheduleData?.label}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Formule</span>
                      <span className="font-medium">{selectedPackageData.label}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between">
                      <span className="font-semibold">Total</span>
                      <span className="font-bold text-emerald-700 text-lg">{formatGNF(selectedPackageData.price)}</span>
                    </div>
                  </div>
                )}

                <Button
                  className="w-full bg-emerald-600 hover:bg-emerald-700 h-12 mova-gradient"
                  onClick={handleSubmit}
                  disabled={!childName || !school || !homeAddress || isSubmitting}
                >
                  {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
                  {isSubmitting ? 'Envoi en cours...' : "Confirmer l'abonnement"}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Safety Info */}
          <Card className="border-amber-200 bg-amber-50/30 dark:bg-amber-950/10">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <Shield className="h-5 w-5 text-amber-600 mt-0.5 shrink-0" />
                <div className="space-y-2">
                  <p className="text-sm font-semibold">Securite enfants MOVA</p>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    <li>Chauffeurs verifies et formes au transport d'enfants</li>
                    <li>Notification SMS a chaque arret (depart, arrivee ecole, retour)</li>
                    <li>Bus equipes de ceintures de securite</li>
                    <li>Suivi GPS en temps reel pour les parents</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </ScrollArea>
    </div>
  )
}
