'use client'

import { useState, useEffect } from 'react'
import { useAppStore } from '@/lib/mova/store'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  ArrowLeft,
  Settings,
  Bell,
  Lock,
  Globe,
  Moon,
  Shield,
  Trash2,
  HardDrive,
  Info,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Vibrate,
  MapPin,
  Eye,
} from 'lucide-react'

export default function SettingsView() {
  const { goBack, logout } = useAppStore()
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [showComingSoon, setShowComingSoon] = useState(false)

  // Load persisted settings from localStorage
  const loadSettings = () => {
    if (typeof window === 'undefined') return {}
    try {
      return JSON.parse(localStorage.getItem('mova_settings') || '{}')
    } catch { return {} }
  }
  const persisted = typeof window !== 'undefined' ? loadSettings() : {}

  // General settings
  const [autoLocation, setAutoLocation] = useState(persisted.autoLocation ?? true)
  const [autoDetectZone, setAutoDetectZone] = useState(persisted.autoDetectZone ?? true)

  // Notification settings
  const [pushNotifications, setPushNotifications] = useState(persisted.pushNotifications ?? true)
  const [smsNotifications, setSmsNotifications] = useState(persisted.smsNotifications ?? false)
  const [emailNotifications, setEmailNotifications] = useState(persisted.emailNotifications ?? true)
  const [promoNotifications, setPromoNotifications] = useState(persisted.promoNotifications ?? true)
  const [rideUpdates, setRideUpdates] = useState(persisted.rideUpdates ?? true)

  // Privacy settings
  const [shareLocation, setShareLocation] = useState(persisted.shareLocation ?? false)
  const [showOnlineStatus, setShowOnlineStatus] = useState(persisted.showOnlineStatus ?? true)
  const [dataAnalytics, setDataAnalytics] = useState(persisted.dataAnalytics ?? true)

  // Language & Theme
  const [language, setLanguage] = useState(persisted.language ?? 'fr')
  const [darkMode, setDarkMode] = useState(persisted.darkMode ?? false)

  // Persist all settings to localStorage whenever they change
  useEffect(() => {
    if (typeof window === 'undefined') return
    try {
      localStorage.setItem('mova_settings', JSON.stringify({
        autoLocation,
        autoDetectZone,
        pushNotifications,
        smsNotifications,
        emailNotifications,
        promoNotifications,
        rideUpdates,
        shareLocation,
        showOnlineStatus,
        dataAnalytics,
        language,
        darkMode,
      }))
    } catch { /* ignore quota errors */ }
  }, [
    autoLocation, autoDetectZone,
    pushNotifications, smsNotifications, emailNotifications,
    promoNotifications, rideUpdates,
    shareLocation, showOnlineStatus, dataAnalytics,
    language, darkMode,
  ])

  // Apply dark mode to the document when it changes
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode)
  }, [darkMode])

  const handleClearCache = async () => {
    localStorage.removeItem('mova_settings')
    localStorage.removeItem('mova_token')
    localStorage.removeItem('mova_delivery_favorites')
    localStorage.removeItem('mova_merchants')
    sessionStorage.clear()
    if ('caches' in window) {
      caches.keys().then((names) => names.forEach((name) => caches.delete(name)))
    }
    toast.success('Cache efface')
  }

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'SUPPRIMER') {
      toast.error('Veuillez taper SUPPRIMER pour confirmer')
      return
    }
    const token = localStorage.getItem('mova_token')
    try {
      const res = await fetch('/api/mova/auth/account', {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      })
      if (res.ok) {
        setShowDeleteDialog(false)
        setDeleteConfirmText('')
        logout()
        toast.success('Compte supprimé')
      } else {
        const data = await res.json().catch(() => ({}))
        toast.error(data.error || 'Erreur lors de la suppression')
      }
    } catch {
      toast.error('Erreur réseau')
    }
  }

  const languageNames: Record<string, string> = {
    fr: 'Francais',
    en: 'English',
    ar: 'العربية',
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
              <Settings className="h-5 w-5 text-white" />
            </div>
            <h1 className="text-lg font-bold">Parametres</h1>
          </div>
        </div>
      </div>

      <ScrollArea className="h-[calc(100vh-64px)]">
        <div className="p-4 space-y-4 pb-24">
          {/* General */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Settings className="h-4 w-4 text-emerald-600" />
                General
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Localisation automatique</p>
                    <p className="text-xs text-muted-foreground">Detecter votre position</p>
                  </div>
                </div>
                <Switch
                  checked={autoLocation}
                  onCheckedChange={(checked) => {
                    setAutoLocation(checked)
                    toast.success(checked ? 'Localisation automatique activée' : 'Localisation automatique désactivée')
                  }}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Eye className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Detection de zone</p>
                    <p className="text-xs text-muted-foreground">Identifier automatiquement votre zone</p>
                  </div>
                </div>
                <Switch
                  checked={autoDetectZone}
                  onCheckedChange={(checked) => {
                    setAutoDetectZone(checked)
                    toast.success(checked ? 'Detection de zone activée' : 'Detection de zone désactivée')
                  }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Notifications */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Bell className="h-4 w-4 text-amber-500" />
                Notifications
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Bell className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Notifications push</p>
                    <p className="text-xs text-muted-foreground">Alertes sur votre téléphone</p>
                  </div>
                </div>
                <Switch
                  checked={pushNotifications}
                  onCheckedChange={(checked) => setPushNotifications(checked)}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Vibrate className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Notifications SMS</p>
                    <p className="text-xs text-muted-foreground">Alertes par SMS</p>
                  </div>
                </div>
                <Switch
                  checked={smsNotifications}
                  onCheckedChange={(checked) => setSmsNotifications(checked)}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Lock className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Notifications email</p>
                    <p className="text-xs text-muted-foreground">Mises a jour par email</p>
                  </div>
                </div>
                <Switch
                  checked={emailNotifications}
                  onCheckedChange={(checked) => setEmailNotifications(checked)}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Info className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Offres promotionnelles</p>
                    <p className="text-xs text-muted-foreground">Recevoir les offres spéciales</p>
                  </div>
                </div>
                <Switch
                  checked={promoNotifications}
                  onCheckedChange={(checked) => {
                    setPromoNotifications(checked)
                    toast.success(checked ? 'Offres promotionnelles activées' : 'Offres promotionnelles désactivées')
                  }}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Mises a jour de course</p>
                    <p className="text-xs text-muted-foreground">Statut en temps réel</p>
                  </div>
                </div>
                <Switch
                  checked={rideUpdates}
                  onCheckedChange={(checked) => setRideUpdates(checked)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Privacy */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Shield className="h-4 w-4 text-emerald-600" />
                Confidentialite
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <MapPin className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Partager ma position</p>
                    <p className="text-xs text-muted-foreground">Avec les chauffeurs et contacts d'urgence</p>
                  </div>
                </div>
                <Switch
                  checked={shareLocation}
                  onCheckedChange={(checked) => setShareLocation(checked)}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Eye className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Statut en ligne</p>
                    <p className="text-xs text-muted-foreground">Afficher quand vous etes en ligne</p>
                  </div>
                </div>
                <Switch
                  checked={showOnlineStatus}
                  onCheckedChange={(checked) => setShowOnlineStatus(checked)}
                />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Info className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Analyse de données</p>
                    <p className="text-xs text-muted-foreground">Aider a ameliorer MOVA</p>
                  </div>
                </div>
                <Switch
                  checked={dataAnalytics}
                  onCheckedChange={(checked) => {
                    setDataAnalytics(checked)
                    toast.success(checked ? 'Analyse de données activée' : 'Analyse de données désactivée')
                  }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Language */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Globe className="h-4 w-4 text-emerald-600" />
                Langue
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Select value={language} onValueChange={(val) => {
                setLanguage(val)
                toast.success(`Langue changee : ${languageNames[val]}`)
              }}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fr">Francais</SelectItem>
                  <SelectItem value="en">English</SelectItem>
                  <SelectItem value="ar">العربية</SelectItem>
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Moon className="h-4 w-4 text-amber-500" />
                Apparence
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Moon className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Mode sombre</p>
                    <p className="text-xs text-muted-foreground">Reduire la luminosite de l'ecran</p>
                  </div>
                </div>
                <Switch
                  checked={darkMode}
                  onCheckedChange={(checked) => {
                    setDarkMode(checked)
                    toast.success(checked ? 'Mode sombre active' : 'Mode clair active')
                  }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                variant="outline"
                className="w-full justify-between h-auto py-3"
                onClick={handleClearCache}
              >
                <div className="flex items-center gap-3">
                  <HardDrive className="h-5 w-5 text-muted-foreground" />
                  <div className="text-left">
                    <p className="text-sm font-medium">Effacer le cache</p>
                    <p className="text-xs text-muted-foreground">Liberer de l'espace de stockage</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </Button>
              <Separator />
              <Button
                variant="outline"
                className="w-full justify-between h-auto py-3 text-red-600 border-red-200 hover:bg-red-50"
                onClick={() => setShowDeleteDialog(true)}
              >
                <div className="flex items-center gap-3">
                  <Trash2 className="h-5 w-5 text-red-500" />
                  <div className="text-left">
                    <p className="text-sm font-medium">Supprimer le compte</p>
                    <p className="text-xs text-muted-foreground">Action irreversible</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-red-400" />
              </Button>
            </CardContent>
          </Card>

          {/* About */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Info className="h-4 w-4 text-emerald-600" />
                A propos
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm">Version de l'application</span>
                <Badge variant="secondary">2.1.0</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-sm">Build</span>
                <span className="text-sm text-muted-foreground">2025.01.15</span>
              </div>
              <Separator />
              <button className="flex items-center justify-between w-full text-left"
                onClick={() => setShowComingSoon(true)}>
                <span className="text-sm">Conditions d'utilisation</span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
              <Separator />
              <button className="flex items-center justify-between w-full text-left"
                onClick={() => setShowComingSoon(true)}>
                <span className="text-sm">Politique de confidentialite</span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
              <Separator />
              <button className="flex items-center justify-between w-full text-left"
                onClick={() => setShowComingSoon(true)}>
                <span className="text-sm">Licences</span>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
              <div className="pt-2 text-center">
                <p className="text-xs text-muted-foreground">
                  MOVA — Super-App Mobilite Africaine
                </p>
                <p className="text-xs text-muted-foreground">
                  Conakry, Guinee
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Delete Account Dialog */}
          <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-red-600">
                  <AlertTriangle className="h-5 w-5" />
                  Supprimer le compte
                </DialogTitle>
                <DialogDescription>
                  Cette action est irreversible. Toutes vos données, historique de courses,
                  abonnements et informations de paiement seront définitivement supprimés.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-2">
                <div className="bg-red-50 dark:bg-red-950/20 rounded-xl p-4 border border-red-200">
                  <p className="text-sm text-red-700 dark:text-red-400">
                    Pour confirmer, tapez <strong>SUPPRIMER</strong> ci-dessous
                  </p>
                </div>
                <Label>Tapez SUPPRIMER pour confirmer</Label>
                <input
                  type="text"
                  className="w-full px-3 py-2 rounded-lg border border-input bg-background text-sm"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="SUPPRIMER"
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => {
                  setShowDeleteDialog(false)
                  setDeleteConfirmText('')
                }}>
                  Annuler
                </Button>
                <Button
                  variant="destructive"
                  onClick={handleDeleteAccount}
                  disabled={deleteConfirmText !== 'SUPPRIMER'}
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Supprimer définitivement
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Coming Soon Dialog */}
          <Dialog open={showComingSoon} onOpenChange={setShowComingSoon}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Page bientôt disponible</DialogTitle>
                <DialogDescription>
                  Cette page est en cours de construction. Revenez bientôt !
                </DialogDescription>
              </DialogHeader>
              <div className="flex justify-end">
                <Button onClick={() => setShowComingSoon(false)} className="mova-gradient rounded-xl">Compris</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </ScrollArea>
    </div>
  )
}
