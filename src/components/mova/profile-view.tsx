'use client'

import { useEffect, useState, useCallback } from 'react'
import { useAppStore } from '@/lib/mova/store'
import { formatGNF } from '@/lib/mova/api'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  Star,
  Calendar,
  MapPin,
  Car,
  Route,
  PiggyBank,
  UserPlus,
  LogOut,
  Shield,
  Bell,
  Moon,
  Globe,
  ChevronRight,
  Camera,
  Check,
  Loader2,
  Edit3,
  X,
  Save,
} from 'lucide-react'

// ─── Helper Functions ─────────────────────────────────────────────────────

function getInitials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

function getMemberSince() {
  return 'Janvier 2024'
}

// ─── Star Rating Display ──────────────────────────────────────────────────

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-4 w-4 ${
            star <= Math.round(rating)
              ? 'text-amber-500 fill-amber-500'
              : 'text-gray-300 dark:text-gray-600'
          }`}
        />
      ))}
      <span className="ml-1.5 text-sm font-semibold text-foreground">{rating.toFixed(1)}</span>
    </div>
  )
}

// ─── Settings Row ─────────────────────────────────────────────────────────

function SettingsRow({
  icon,
  label,
  description,
  children,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  description?: string
  children?: React.ReactNode
  onClick?: () => void
}) {
  const Component = onClick ? 'button' : 'div'
  return (
    <Component
      className={`flex items-center gap-3 py-3 px-1 ${onClick ? 'w-full text-left hover:bg-accent/50 rounded-lg -mx-1 px-3 transition-colors cursor-pointer' : ''}`}
      onClick={onClick}
    >
      <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">{label}</p>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      {children || (onClick && <ChevronRight className="h-4 w-4 text-muted-foreground" />)}
    </Component>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────

export default function ProfileView() {
  const { user, goBack, logout, setView } = useAppStore()
  const [mounted, setMounted] = useState(false)

  // Edit state
  const [isEditing, setIsEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [editEmail, setEditEmail] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Preferences
  const [notifications, setNotifications] = useState(true)
  const [darkMode, setDarkMode] = useState(false)

  // Change password dialog
  const [showPasswordDialog, setShowPasswordDialog] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  useEffect(() => {
    queueMicrotask(() => setMounted(true))
  }, [])

  // Init edit fields
  useEffect(() => {
    if (user) {
      setEditName(user.name || '')
      setEditEmail(user.email || '')
      setEditPhone(user.phone || '')
    }
  }, [user])

  // Dark mode toggle
  const handleDarkModeToggle = useCallback(() => {
    const newValue = !darkMode
    setDarkMode(newValue)
    if (typeof window !== 'undefined') {
      document.documentElement.classList.toggle('dark', newValue)
    }
    toast.success(newValue ? 'Mode sombre activé' : 'Mode clair activé')
  }, [darkMode])

  // Handle save profile
  const handleSaveProfile = useCallback(async () => {
    if (!editName.trim()) {
      toast.error('Le nom est requis.')
      return
    }
    if (!editEmail.trim() || !editEmail.includes('@')) {
      toast.error('Veuillez entrer un email valide.')
      return
    }
    if (!editPhone.trim()) {
      toast.error('Le numéro de téléphone est requis.')
      return
    }

    setIsSaving(true)
    try {
      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 1000))
      toast.success('Profil mis à jour avec succès !')
      setIsEditing(false)
    } catch {
      toast.error('Erreur lors de la mise à jour du profil.')
    } finally {
      setIsSaving(false)
    }
  }, [editName, editEmail, editPhone])

  // Handle change password
  const handleChangePassword = useCallback(async () => {
    if (!currentPassword.trim() || !newPassword.trim() || !confirmPassword.trim()) {
      toast.error('Veuillez remplir tous les champs.')
      return
    }
    if (newPassword.length < 6) {
      toast.error('Le nouveau mot de passe doit contenir au moins 6 caractères.')
      return
    }
    if (newPassword !== confirmPassword) {
      toast.error('Les mots de passe ne correspondent pas.')
      return
    }

    setIsChangingPassword(true)
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      toast.success('Mot de passe modifié avec succès !')
      setShowPasswordDialog(false)
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch {
      toast.error('Erreur lors du changement de mot de passe.')
    } finally {
      setIsChangingPassword(false)
    }
  }, [currentPassword, newPassword, confirmPassword])

  // Handle logout
  const handleLogout = useCallback(() => {
    logout()
    toast.success('Déconnexion réussie')
  }, [logout])

  // Handle navigate to referral
  const handleGoToReferral = useCallback(() => {
    setView('referral')
  }, [setView])

  if (!mounted) return null

  const firstName = user?.name?.split(' ')[0] || 'Utilisateur'
  const initials = getInitials(user?.name || 'U')

  // Mock stats
  const mockStats = {
    totalCourses: user?.totalRides || 47,
    distanceKm: 312,
    argentEconomise: 85000,
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 mova-glass border-b border-border/50">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" className="rounded-full" onClick={goBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
            <User className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <h1 className="text-lg font-bold text-foreground">Mon Profil</h1>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-4 space-y-5">

        {/* Profile Card */}
        <Card className="overflow-hidden">
          <div className="mova-gradient p-6 text-center">
            <div className="relative inline-block">
              <Avatar className="h-20 w-20 mx-auto ring-4 ring-white/30">
                {user?.avatar && <AvatarImage src={user.avatar} />}
                <AvatarFallback className="bg-white/20 text-white text-2xl font-bold">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <Button
                variant="ghost"
                size="icon"
                className="absolute bottom-0 right-0 h-7 w-7 rounded-full bg-white/20 hover:bg-white/30 text-white border border-white/30"
              >
                <Camera className="h-3.5 w-3.5" />
              </Button>
            </div>
            <h2 className="text-xl font-bold text-white mt-3">{user?.name || 'Utilisateur'}</h2>
            <div className="flex items-center justify-center gap-1 mt-1">
              <MapPin className="h-3.5 w-3.5 text-white/70" />
              <span className="text-sm text-white/80">{user?.zone || 'Kaloum'}, Conakry</span>
            </div>
            <div className="flex items-center justify-center gap-3 mt-3">
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`h-4 w-4 ${
                      star <= Math.round(user?.rating || 4.8)
                        ? 'text-amber-300 fill-amber-300'
                        : 'text-white/30'
                    }`}
                  />
                ))}
                <span className="text-sm font-semibold text-white ml-1">{(user?.rating || 4.8).toFixed(1)}</span>
              </div>
            </div>
          </div>

          <CardContent className="p-4">
            <div className="grid grid-cols-1 gap-3">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="text-sm font-medium">{user?.email || '—'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Téléphone</p>
                  <p className="text-sm font-medium">{user?.phone || '—'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Membre depuis</p>
                  <p className="text-sm font-medium">{getMemberSince()}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 gap-3">
          <Card className="p-3 text-center">
            <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto mb-2">
              <Car className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{mockStats.totalCourses}</p>
            <p className="text-[11px] text-muted-foreground">Total courses</p>
          </Card>
          <Card className="p-3 text-center">
            <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center mx-auto mb-2">
              <Route className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            </div>
            <p className="text-lg font-bold text-amber-600 dark:text-amber-400">{mockStats.distanceKm}</p>
            <p className="text-[11px] text-muted-foreground">km parcourus</p>
          </Card>
          <Card className="p-3 text-center">
            <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center mx-auto mb-2">
              <PiggyBank className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{formatGNF(mockStats.argentEconomise)}</p>
            <p className="text-[11px] text-muted-foreground">Économisé</p>
          </Card>
        </div>

        {/* Personal Information */}
        <section>
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <Edit3 className="h-4 w-4 text-emerald-500" />
                  Informations personnelles
                </CardTitle>
                {!isEditing ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs text-emerald-600 hover:text-emerald-700"
                    onClick={() => setIsEditing(true)}
                  >
                    Modifier
                  </Button>
                ) : (
                  <div className="flex gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs text-muted-foreground"
                      onClick={() => {
                        setIsEditing(false)
                        setEditName(user?.name || '')
                        setEditEmail(user?.email || '')
                        setEditPhone(user?.phone || '')
                      }}
                    >
                      <X className="h-3 w-3 mr-1" /> Annuler
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs text-emerald-600 hover:text-emerald-700"
                      onClick={handleSaveProfile}
                      disabled={isSaving}
                    >
                      {isSaving ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Save className="h-3 w-3 mr-1" />}
                      Enregistrer
                    </Button>
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent className="pt-0 space-y-3">
              <div>
                <Label className="text-xs font-medium text-muted-foreground mb-1 block">Nom complet</Label>
                {isEditing ? (
                  <Input
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="h-9 text-sm"
                    placeholder="Votre nom"
                  />
                ) : (
                  <p className="text-sm font-medium py-1">{user?.name || '—'}</p>
                )}
              </div>
              <div>
                <Label className="text-xs font-medium text-muted-foreground mb-1 block">Email</Label>
                {isEditing ? (
                  <Input
                    type="email"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="h-9 text-sm"
                    placeholder="votre@email.com"
                  />
                ) : (
                  <p className="text-sm font-medium py-1">{user?.email || '—'}</p>
                )}
              </div>
              <div>
                <Label className="text-xs font-medium text-muted-foreground mb-1 block">Téléphone</Label>
                {isEditing ? (
                  <Input
                    type="tel"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="h-9 text-sm"
                    placeholder="+224 6XX XX XX XX"
                  />
                ) : (
                  <p className="text-sm font-medium py-1">{user?.phone || '—'}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Preferences */}
        <section>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Globe className="h-4 w-4 text-amber-500" />
                Préférences
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="divide-y divide-border">
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                      <Globe className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Langue</p>
                      <p className="text-xs text-muted-foreground">Langue de l&apos;application</p>
                    </div>
                  </div>
                  <Badge variant="secondary" className="text-xs">Français</Badge>
                </div>

                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                      <Bell className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Notifications</p>
                      <p className="text-xs text-muted-foreground">Recevoir les alertes et offres</p>
                    </div>
                  </div>
                  <Switch
                    checked={notifications}
                    onCheckedChange={(checked) => {
                      setNotifications(checked)
                      toast.success(checked ? 'Notifications activées' : 'Notifications désactivées')
                    }}
                  />
                </div>

                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                      <Moon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Mode sombre</p>
                      <p className="text-xs text-muted-foreground">Apparence de l&apos;interface</p>
                    </div>
                  </div>
                  <Switch checked={darkMode} onCheckedChange={handleDarkModeToggle} />
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* Security */}
        <section>
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Shield className="h-4 w-4 text-emerald-500" />
                Sécurité
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-0">
              <button
                onClick={() => setShowPasswordDialog(true)}
                className="flex items-center gap-3 w-full py-3 px-1 hover:bg-accent/50 rounded-lg -mx-1 px-3 transition-colors"
              >
                <div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                  <Shield className="h-4 w-4 text-muted-foreground" />
                </div>
                <div className="flex-1 text-left">
                  <p className="text-sm font-medium">Changer le mot de passe</p>
                  <p className="text-xs text-muted-foreground">Modifier votre mot de passe de connexion</p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </button>
            </CardContent>
          </Card>
        </section>

        {/* Quick Actions */}
        <section>
          <Card>
            <CardContent className="p-0">
              <div className="divide-y divide-border">
                <button
                  onClick={handleGoToReferral}
                  className="flex items-center gap-3 w-full py-3 px-4 hover:bg-accent/50 transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
                    <UserPlus className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-medium">Parrainer un ami</p>
                    <p className="text-xs text-muted-foreground">Gagnez 5,000 GNF par ami inscrit</p>
                  </div>
                  <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 text-[10px] border-0">
                    5,000 GNF
                  </Badge>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </button>

                <button
                  onClick={() => setView('promotions')}
                  className="flex items-center gap-3 w-full py-3 px-4 hover:bg-accent/50 transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0">
                    <Star className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-medium">Mes promotions</p>
                    <p className="text-xs text-muted-foreground">Vos codes promo et offres</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </button>

                <button
                  onClick={() => setView('wallet')}
                  className="flex items-center gap-3 w-full py-3 px-4 hover:bg-accent/50 transition-colors"
                >
                  <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center flex-shrink-0">
                    <PiggyBank className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-medium">Mon portefeuille</p>
                    <p className="text-xs text-muted-foreground">Solde, transactions et recharges</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </button>
              </div>
            </CardContent>
          </Card>
        </section>

        <Separator />

        {/* Logout */}
        <Button
          variant="outline"
          className="w-full h-11 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20 dark:hover:text-red-300 rounded-xl"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4 mr-2" />
          Se déconnecter
        </Button>

        {/* Version Info */}
        <p className="text-center text-xs text-muted-foreground pb-4">
          MOVA v1.0.0 — Conakry, Guinée
        </p>
      </main>

      {/* Change Password Dialog */}
      {showPasswordDialog && (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center">
          <div className="absolute inset-0 bg-black/50" onClick={() => setShowPasswordDialog(false)} />
          <div className="relative bg-background rounded-t-2xl sm:rounded-2xl w-full max-w-md p-5 space-y-4 mx-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Changer le mot de passe</h3>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full"
                onClick={() => setShowPasswordDialog(false)}
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="space-y-3">
              <div>
                <Label className="mb-1 text-xs font-medium block">Mot de passe actuel</Label>
                <Input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="h-9 text-sm"
                  placeholder="••••••••"
                />
              </div>
              <div>
                <Label className="mb-1 text-xs font-medium block">Nouveau mot de passe</Label>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="h-9 text-sm"
                  placeholder="Minimum 6 caractères"
                />
              </div>
              <div>
                <Label className="mb-1 text-xs font-medium block">Confirmer le mot de passe</Label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="h-9 text-sm"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 h-10"
                onClick={() => setShowPasswordDialog(false)}
              >
                Annuler
              </Button>
              <Button
                className="flex-1 mova-gradient text-white font-semibold h-10 shadow-md"
                onClick={handleChangePassword}
                disabled={isChangingPassword || !currentPassword || !newPassword || !confirmPassword}
              >
                {isChangingPassword ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4 mr-1.5" />
                )}
                Confirmer
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
