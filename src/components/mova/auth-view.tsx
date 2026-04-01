'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useAppStore } from '@/lib/mova/store'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Checkbox } from '@/components/ui/checkbox'
import { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator } from '@/components/ui/input-otp'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Smartphone,
  User,
  Mail,
  MapPin,
  Camera,
  ChevronRight,
  Shield,
  Car,
  Phone,
  Zap,
  Clock,
  ArrowLeft,
} from 'lucide-react'

// ─── Animation Variants ──────────────────────────────────────────────────────
const slideVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? 300 : -300,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction < 0 ? 300 : -300,
    opacity: 0,
  }),
}

const fadeUp = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
}

// ─── Conakry Communes ────────────────────────────────────────────────────────
const COMMUNES = [
  { value: 'kaloum', label: 'Kaloum' },
  { value: 'dixinn', label: 'Dixinn' },
  { value: 'matam', label: 'Matam' },
  { value: 'ratoma', label: 'Ratoma' },
  { value: 'matoto', label: 'Matoto' },
]

// ─── MOVA Logo SVG ───────────────────────────────────────────────────────────
function MovaLogo({ size = 80 }: { size?: number }) {
  return (
    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.5, type: 'spring', stiffness: 200 }}
      className="flex items-center justify-center"
    >
      <div
        className="relative flex items-center justify-center"
        style={{ width: size, height: size }}
      >
        {/* Outer glow ring */}
        <motion.div
          animate={{ scale: [1, 1.08, 1], opacity: [0.3, 0.6, 0.3] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 rounded-full bg-emerald-500/20"
          style={{ width: size * 1.3, height: size * 1.3, left: -(size * 0.15), top: -(size * 0.15) }}
        />
        {/* Main triangle container */}
        <div
          className="mova-gradient rounded-2xl flex items-center justify-center shadow-lg"
          style={{ width: size, height: size }}
        >
          <svg
            width={size * 0.55}
            height={size * 0.55}
            viewBox="0 0 44 44"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M8 34L22 6L36 34H8Z"
              fill="white"
              fillOpacity="0.95"
            />
            <circle cx="22" cy="30" r="4" fill="rgba(255,255,255,0.4)" />
            <circle cx="22" cy="30" r="2.5" fill="white" />
          </svg>
        </div>
      </div>
    </motion.div>
  )
}

// ─── Step 1: Phone Number ────────────────────────────────────────────────────
function StepPhone({
  onNext,
}: {
  onNext: (phone: string) => void
}) {
  const [phone, setPhone] = useState('')
  const [accepted, setAccepted] = useState(false)
  const loginAs = useAppStore((s) => s.loginAs)
  const setView = useAppStore((s) => s.setView)

  const isValid = accepted && phone.length === 9

  const handleContinue = useCallback(() => {
    if (!isValid) return
    onNext(`+224${phone}`)
  }, [isValid, phone, onNext])

  const handleDemoLogin = useCallback(
    (role: 'passenger' | 'driver' | 'admin') => {
      loginAs(role)
      setView(role)
      toast.success(`Bienvenue ! Connecté en tant que ${role === 'passenger' ? 'Passager' : role === 'driver' ? 'Chauffeur' : 'Admin'}`)
    },
    [loginAs, setView]
  )

  return (
    <motion.div
      className="w-full max-w-md mx-auto px-4"
      variants={fadeUp}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.4, staggerChildren: 0.1 }}
    >
      {/* Logo */}
      <div className="flex justify-center mb-6">
        <MovaLogo size={80} />
      </div>

      {/* Title */}
      <motion.div className="text-center mb-8" variants={fadeUp} transition={{ delay: 0.1 }}>
        <h1 className="text-2xl md:text-3xl font-bold text-foreground">
          Bienvenue sur <span className="mova-gradient-text">MOVA</span>
        </h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Conakry, en mouvement 🇬🇳
        </p>
      </motion.div>

      {/* Phone Input Card */}
      <motion.div variants={fadeUp} transition={{ delay: 0.2 }}>
        <Card className="border-0 shadow-md bg-card/80 backdrop-blur-sm">
          <CardContent className="p-6 space-y-5">
            {/* Phone field */}
            <div className="space-y-2">
              <Label htmlFor="phone" className="text-sm font-medium">
                Numéro de téléphone
              </Label>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-3 h-11 rounded-lg bg-muted border border-input text-sm font-medium text-muted-foreground shrink-0">
                  <span className="text-base">🇬🇳</span>
                  <span>+224</span>
                </div>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="661 000 010"
                  maxLength={9}
                  value={phone}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '')
                    setPhone(digits.slice(0, 9))
                  }}
                  className="flex-1 h-11 text-base tracking-wider"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Entrez votre numéro guinéen (9 chiffres)
              </p>
            </div>

            {/* Terms checkbox */}
            <div className="flex items-start gap-3">
              <Checkbox
                id="terms"
                checked={accepted}
                onCheckedChange={(checked) => setAccepted(checked === true)}
                className="mt-0.5 data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
              />
              <Label
                htmlFor="terms"
                className="text-xs text-muted-foreground leading-relaxed cursor-pointer"
              >
                J&apos;accepte les{' '}
                <span className="text-emerald-600 font-medium hover:underline cursor-pointer">
                  Conditions d&apos;utilisation
                </span>{' '}
                et la{' '}
                <span className="text-emerald-600 font-medium hover:underline cursor-pointer">
                  Politique de confidentialité
                </span>
              </Label>
            </div>

            {/* Continue button */}
            <Button
              onClick={handleContinue}
              disabled={!isValid}
              className="w-full h-12 text-base font-semibold mova-gradient text-white shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all duration-300 disabled:opacity-50 disabled:shadow-none"
            >
              Continuer
              <ChevronRight className="ml-2 w-5 h-5" />
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      {/* Separator */}
      <motion.div className="flex items-center gap-4 my-6" variants={fadeUp} transition={{ delay: 0.3 }}>
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
          ou
        </span>
        <Separator className="flex-1" />
      </motion.div>

      {/* Demo quick access */}
      <motion.div variants={fadeUp} transition={{ delay: 0.4 }}>
        <Card className="border-dashed border-2 border-amber-300/40 bg-amber-50/50 dark:bg-amber-950/20">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4 text-amber-500" />
              <span className="text-sm font-semibold text-amber-700 dark:text-amber-400">
                Accès rapide démo
              </span>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              Explorez MOVA sans créer de compte
            </p>
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDemoLogin('passenger')}
                className="h-11 flex flex-col items-center gap-1 border-emerald-200 hover:bg-emerald-50 hover:border-emerald-300 dark:border-emerald-800 dark:hover:bg-emerald-950/30 transition-all"
              >
                <span className="text-lg">🚗</span>
                <span className="text-[11px] font-medium">Passager</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDemoLogin('driver')}
                className="h-11 flex flex-col items-center gap-1 border-emerald-200 hover:bg-emerald-50 hover:border-emerald-300 dark:border-emerald-800 dark:hover:bg-emerald-950/30 transition-all"
              >
                <span className="text-lg">🚕</span>
                <span className="text-[11px] font-medium">Chauffeur</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleDemoLogin('admin')}
                className="h-11 flex flex-col items-center gap-1 border-amber-200 hover:bg-amber-50 hover:border-amber-300 dark:border-amber-800 dark:hover:bg-amber-950/30 transition-all"
              >
                <span className="text-lg">🛡️</span>
                <span className="text-[11px] font-medium">Admin</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Security note */}
      <motion.p
        className="text-center text-[11px] text-muted-foreground mt-6 flex items-center justify-center gap-1"
        variants={fadeUp}
        transition={{ delay: 0.5 }}
      >
        <Shield className="w-3 h-3" />
        Vos données sont protégées et sécurisées
      </motion.p>
    </motion.div>
  )
}

// ─── Step 2: OTP Verification ────────────────────────────────────────────────
function StepOTP({
  phone,
  onVerified,
  onBack,
}: {
  phone: string
  onVerified: () => void
  onBack: () => void
}) {
  const [otp, setOtp] = useState('')
  const [countdown, setCountdown] = useState(58)
  const canResend = countdown <= 0
  const [verifying, setVerifying] = useState(false)

  // Countdown timer
  useEffect(() => {
    if (countdown <= 0) return
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1)
    }, 1000)
    return () => clearInterval(timer)
  }, [countdown])

  // Auto-verify when 6 digits entered (called from InputOTP onChange)
  const handleOtpChange = useCallback((value: string) => {
    setOtp(value)
    if (value.length === 6) {
      setVerifying(true)
      setTimeout(() => {
        setVerifying(false)
        toast.success('Code vérifié avec succès !')
        onVerified()
      }, 800)
    }
  }, [onVerified])

  // Manual verify (for button click)
  const handleVerify = useCallback(() => {
    if (otp.length !== 6 || verifying) return
    setVerifying(true)
    setTimeout(() => {
      setVerifying(false)
      toast.success('Code vérifié avec succès !')
      onVerified()
    }, 800)
  }, [otp, verifying, onVerified])

  const handleResend = useCallback(() => {
    setCountdown(58)
    setOtp('')
    toast.info('Un nouveau code a été envoyé')
  }, [])

  const minutes = String(Math.floor(countdown / 60)).padStart(2, '0')
  const seconds = String(countdown % 60).padStart(2, '0')

  return (
    <motion.div
      className="w-full max-w-md mx-auto px-4"
      variants={fadeUp}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.4 }}
    >
      {/* Back button */}
      <motion.div
        className="mb-6"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="text-muted-foreground hover:text-foreground -ml-2"
        >
          <ArrowLeft className="w-4 h-4 mr-1" />
          Retour
        </Button>
      </motion.div>

      {/* Phone icon */}
      <motion.div
        className="flex justify-center mb-6"
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}
      >
        <div className="relative">
          <div className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center">
            <motion.div
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <Smartphone className="w-10 h-10 text-emerald-600" />
            </motion.div>
          </div>
          {/* Notification dot */}
          <motion.div
            animate={{ scale: [1, 1.3, 1], opacity: [0.7, 1, 0.7] }}
            transition={{ duration: 1.2, repeat: Infinity }}
            className="absolute -top-1 -right-1 w-5 h-5 bg-amber-400 rounded-full flex items-center justify-center shadow-md"
          >
            <span className="text-[10px] font-bold text-white">1</span>
          </motion.div>
        </div>
      </motion.div>

      {/* Text */}
      <motion.div className="text-center mb-8" variants={fadeUp} transition={{ delay: 0.2 }}>
        <h2 className="text-xl font-bold text-foreground">
          Vérification OTP
        </h2>
        <p className="text-sm text-muted-foreground mt-2">
          Entrez le code envoyé au{' '}
          <span className="font-semibold text-foreground">{phone}</span>
        </p>
      </motion.div>

      {/* OTP Input */}
      <motion.div
        className="flex justify-center mb-6"
        variants={fadeUp}
        transition={{ delay: 0.3 }}
      >
        <InputOTP
          maxLength={6}
          value={otp}
          onChange={handleOtpChange}
          className="gap-3"
        >
          <InputOTPGroup>
            <InputOTPSlot index={0} className="w-12 h-14 text-xl rounded-xl data-[active=true]:border-emerald-500 data-[active=true]:ring-emerald-500/20 data-[active=true]:ring-[3px] font-bold" />
            <InputOTPSlot index={1} className="w-12 h-14 text-xl rounded-xl data-[active=true]:border-emerald-500 data-[active=true]:ring-emerald-500/20 data-[active=true]:ring-[3px] font-bold" />
            <InputOTPSlot index={2} className="w-12 h-14 text-xl rounded-xl data-[active=true]:border-emerald-500 data-[active=true]:ring-emerald-500/20 data-[active=true]:ring-[3px] font-bold" />
          </InputOTPGroup>
          <InputOTPSeparator className="mx-1 text-muted-foreground/40" />
          <InputOTPGroup>
            <InputOTPSlot index={3} className="w-12 h-14 text-xl rounded-xl data-[active=true]:border-emerald-500 data-[active=true]:ring-emerald-500/20 data-[active=true]:ring-[3px] font-bold" />
            <InputOTPSlot index={4} className="w-12 h-14 text-xl rounded-xl data-[active=true]:border-emerald-500 data-[active=true]:ring-emerald-500/20 data-[active=true]:ring-[3px] font-bold" />
            <InputOTPSlot index={5} className="w-12 h-14 text-xl rounded-xl data-[active=true]:border-emerald-500 data-[active=true]:ring-emerald-500/20 data-[active=true]:ring-[3px] font-bold" />
          </InputOTPGroup>
        </InputOTP>
      </motion.div>

      {/* Timer / Resend */}
      <motion.div className="text-center mb-6" variants={fadeUp} transition={{ delay: 0.4 }}>
        {canResend ? (
          <Button
            variant="link"
            onClick={handleResend}
            className="text-emerald-600 hover:text-emerald-700 font-medium text-sm p-0 h-auto"
          >
            <Clock className="w-4 h-4 mr-1" />
            Renvoyer le code
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground flex items-center justify-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            Renvoyer le code dans{' '}
            <span className="font-mono font-semibold text-foreground">
              {minutes}:{seconds}
            </span>
          </p>
        )}
      </motion.div>

      {/* Verify button */}
      <motion.div variants={fadeUp} transition={{ delay: 0.45 }}>
        <Button
          onClick={handleVerify}
          disabled={otp.length !== 6 || verifying}
          className="w-full h-12 text-base font-semibold mova-gradient text-white shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all duration-300 disabled:opacity-50"
        >
          {verifying ? (
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
            />
          ) : (
            <>
              Vérifier le code
              <Shield className="ml-2 w-5 h-5" />
            </>
          )}
        </Button>
      </motion.div>

      {/* Hint */}
      <motion.p
        className="text-center text-xs text-muted-foreground mt-4"
        variants={fadeUp}
        transition={{ delay: 0.5 }}
      >
        💡 Pour la démo, tous les codes à 6 chiffres sont acceptés
      </motion.p>
    </motion.div>
  )
}

// ─── Step 3: Profile Setup ───────────────────────────────────────────────────
function StepProfile({
  onBack,
}: {
  onBack: () => void
}) {
  const [name, setName] = useState('Abdoulaye Camara')
  const [email, setEmail] = useState('')
  const [zone, setZone] = useState('kaloum')
  const [role, setRole] = useState<'passenger' | 'driver'>('passenger')

  const loginAs = useAppStore((s) => s.loginAs)
  const setView = useAppStore((s) => s.setView)

  const handleStart = useCallback(() => {
    loginAs(role)
    setView(role)
    toast.success(`Bienvenue ${name} ! Bonne route avec MOVA 🚀`)
  }, [name, role, loginAs, setView])

  const handleSkip = useCallback(() => {
    loginAs('passenger')
    setView('passenger')
    toast.info('Profil complété plus tard')
  }, [loginAs, setView])

  return (
    <motion.div
      className="w-full max-w-md mx-auto px-4"
      variants={fadeUp}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.4 }}
    >
      {/* Back button */}
      <motion.div className="mb-4" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}>
        <Button variant="ghost" size="sm" onClick={onBack} className="text-muted-foreground hover:text-foreground -ml-2">
          <ArrowLeft className="w-4 h-4 mr-1" />
          Retour
        </Button>
      </motion.div>

      {/* Title */}
      <motion.div className="text-center mb-6" variants={fadeUp} transition={{ delay: 0.15 }}>
        <h2 className="text-xl font-bold text-foreground">Votre profil</h2>
        <p className="text-sm text-muted-foreground mt-1">Personnalisez votre expérience MOVA</p>
      </motion.div>

      {/* Avatar + Form Card */}
      <motion.div variants={fadeUp} transition={{ delay: 0.2 }}>
        <Card className="border-0 shadow-md bg-card/80 backdrop-blur-sm">
          <CardContent className="p-6 space-y-5">
            {/* Avatar */}
            <div className="flex justify-center">
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="relative cursor-pointer group"
              >
                <div className="w-24 h-24 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
                  <span className="text-3xl font-bold text-white">
                    {name
                      .split(' ')
                      .map((n) => n[0])
                      .join('')
                      .toUpperCase()}
                  </span>
                </div>
                <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center shadow-md group-hover:scale-110 transition-transform">
                  <Camera className="w-4 h-4 text-white" />
                </div>
              </motion.div>
            </div>

            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="name" className="text-sm font-medium">
                Nom complet
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Votre nom"
                  className="pl-10 h-11"
                />
              </div>
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium">
                Email <span className="text-muted-foreground font-normal">(optionnel)</span>
              </Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="votre@email.com"
                  className="pl-10 h-11"
                />
              </div>
            </div>

            {/* Zone */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">
                <MapPin className="w-4 h-4 inline mr-1 text-emerald-500" />
                Commune
              </Label>
              <Select value={zone} onValueChange={setZone}>
                <SelectTrigger className="w-full h-11">
                  <SelectValue placeholder="Sélectionnez votre commune" />
                </SelectTrigger>
                <SelectContent>
                  {COMMUNES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Role toggles */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Vous êtes</Label>
              <div className="grid grid-cols-2 gap-3">
                <motion.div whileTap={{ scale: 0.97 }}>
                  <Button
                    type="button"
                    variant={role === 'passenger' ? 'default' : 'outline'}
                    onClick={() => setRole('passenger')}
                    className={`w-full h-auto py-4 flex flex-col items-center gap-2 transition-all duration-200 ${
                      role === 'passenger'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-500/25 hover:bg-emerald-700'
                        : 'hover:bg-emerald-50 hover:border-emerald-200 dark:hover:bg-emerald-950/30 dark:hover:border-emerald-800'
                    }`}
                  >
                    <span className="text-2xl">🚗</span>
                    <span className="text-sm font-medium">Passager</span>
                  </Button>
                </motion.div>
                <motion.div whileTap={{ scale: 0.97 }}>
                  <Button
                    type="button"
                    variant={role === 'driver' ? 'default' : 'outline'}
                    onClick={() => setRole('driver')}
                    className={`w-full h-auto py-4 flex flex-col items-center gap-2 transition-all duration-200 ${
                      role === 'driver'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-lg shadow-emerald-500/25 hover:bg-emerald-700'
                        : 'hover:bg-emerald-50 hover:border-emerald-200 dark:hover:bg-emerald-950/30 dark:hover:border-emerald-800'
                    }`}
                  >
                    <span className="text-2xl">🚕</span>
                    <span className="text-sm font-medium">Chauffeur</span>
                  </Button>
                </motion.div>
              </div>
            </div>

            {/* Start button */}
            <Button
              onClick={handleStart}
              disabled={!name.trim()}
              className="w-full h-12 text-base font-semibold mova-gradient text-white shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all duration-300 disabled:opacity-50 disabled:shadow-none"
            >
              Commencer
              <Car className="ml-2 w-5 h-5" />
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      {/* Skip link */}
      <motion.div className="text-center mt-4" variants={fadeUp} transition={{ delay: 0.4 }}>
        <Button
          variant="link"
          onClick={handleSkip}
          className="text-muted-foreground hover:text-foreground text-sm p-0 h-auto"
        >
          Plus tard
        </Button>
      </motion.div>
    </motion.div>
  )
}

// ─── Main Auth View ──────────────────────────────────────────────────────────
export default function AuthView() {
  const [step, setStep] = useState(0) // 0: phone, 1: otp, 2: profile
  const [direction, setDirection] = useState(1)
  const [phone, setPhone] = useState('')

  const goForward = useCallback(() => setDirection(1), [])
  const goBackward = useCallback(() => setDirection(-1), [])

  const goToStep = useCallback(
    (newStep: number) => {
      setDirection(newStep > step ? 1 : -1)
      setStep(newStep)
    },
    [step]
  )

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background: gradient top, white bottom */}
      <div className="absolute inset-0 bg-gradient-to-b from-emerald-50 via-white to-white dark:from-emerald-950/20 dark:via-background dark:to-background" />

      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-96 overflow-hidden pointer-events-none">
        <motion.div
          animate={{ x: [0, 30, 0], y: [0, -20, 0], rotate: [0, 5, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
          className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-emerald-200/30 dark:bg-emerald-900/10 blur-3xl"
        />
        <motion.div
          animate={{ x: [0, -20, 0], y: [0, 30, 0] }}
          transition={{ duration: 25, repeat: Infinity, ease: 'linear' }}
          className="absolute -top-10 right-0 w-72 h-72 rounded-full bg-amber-200/20 dark:bg-amber-900/10 blur-3xl"
        />
        <motion.div
          animate={{ x: [0, 15, 0], y: [0, -15, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
          className="absolute top-20 left-1/2 w-48 h-48 rounded-full bg-emerald-100/20 dark:bg-emerald-800/10 blur-2xl"
        />
      </div>

      {/* Step indicator dots */}
      <div className="relative z-10">
        <div className="flex justify-center gap-2 pt-6 pb-2">
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              animate={{
                width: i === step ? 32 : 8,
                backgroundColor: i <= step ? '#10b981' : '#d1d5db',
              }}
              transition={{ duration: 0.3, ease: 'easeInOut' }}
              className="h-2 rounded-full"
            />
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 flex items-start justify-center min-h-[calc(100vh-60px)]">
        <div className="w-full py-4 flex items-center justify-center" style={{ minHeight: 'calc(100vh - 60px)' }}>
          <AnimatePresence mode="wait" custom={direction}>
            {step === 0 && (
              <motion.div
                key="step-phone"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                className="w-full"
              >
                <StepPhone
                  onNext={(p) => {
                    setPhone(p)
                    goForward()
                    setStep(1)
                  }}
                />
              </motion.div>
            )}

            {step === 1 && (
              <motion.div
                key="step-otp"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                className="w-full"
              >
                <StepOTP
                  phone={phone}
                  onVerified={() => {
                    goForward()
                    setStep(2)
                  }}
                  onBack={() => {
                    goBackward()
                    setStep(0)
                  }}
                />
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step-profile"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                className="w-full"
              >
                <StepProfile
                  onBack={() => {
                    goBackward()
                    setStep(1)
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6 }}
        className="relative z-10 pb-6 text-center"
      >
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} MOVA — Mobilité pour tous en Guinée 🇬🇳
        </p>
      </motion.div>
    </div>
  )
}
