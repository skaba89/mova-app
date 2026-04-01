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
  Eye,
  EyeOff,
  KeyRound,
  CheckCircle2,
  Lock,
} from 'lucide-react'

// ─── Step Constants ──────────────────────────────────────────────────────────
const STEP_PHONE = 0
const STEP_OTP = 1
const STEP_PROFILE = 2
const STEP_FORGOT_PASSWORD = 3
const STEP_FORGOT_OTP = 4
const STEP_FORGOT_NEW_PASSWORD = 5
const STEP_FORGOT_SUCCESS = 6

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

// ─── Password Strength Utility ───────────────────────────────────────────────
interface PasswordStrength {
  score: number
  label: string
  color: string
  bgColor: string
  requirements: {
    length: boolean
    uppercase: boolean
    lowercase: boolean
    number: boolean
    special: boolean
  }
}

function checkPasswordStrength(password: string): PasswordStrength {
  const requirements = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?`~]/.test(password),
  }

  const metCount = Object.values(requirements).filter(Boolean).length

  if (metCount <= 1 || password.length === 0) {
    return { score: 0, label: 'Faible', color: 'text-red-500', bgColor: 'bg-red-500', requirements }
  }
  if (metCount === 2) {
    return { score: 1, label: 'Moyen', color: 'text-orange-500', bgColor: 'bg-orange-500', requirements }
  }
  if (metCount === 3) {
    return { score: 2, label: 'Fort', color: 'text-green-500', bgColor: 'bg-green-500', requirements }
  }
  return { score: 3, label: 'Très fort', color: 'text-emerald-500', bgColor: 'bg-emerald-500', requirements }
}

// ─── Password Requirement Item ────────────────────────────────────────────────
function RequirementItem({ met, label }: { met: boolean; label: string }) {
  return (
    <div className="flex items-center gap-1.5 text-xs">
      <CheckCircle2
        className={`w-3 h-3 shrink-0 transition-colors duration-200 ${
          met ? 'text-emerald-500' : 'text-muted-foreground/40'
        }`}
      />
      <span className={met ? 'text-muted-foreground' : 'text-muted-foreground/60'}>
        {label}
      </span>
    </div>
  )
}

// ─── Password Input Component (with show/hide toggle) ────────────────────────
function PasswordInput({
  id,
  label,
  value,
  onChange,
  placeholder,
  showStrength = false,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  showStrength?: boolean
}) {
  const [visible, setVisible] = useState(false)
  const strength = showStrength ? checkPasswordStrength(value) : null

  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
      </Label>
      <div className="relative">
        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="pl-10 pr-10 h-11"
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
          tabIndex={-1}
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
        >
          {visible ? (
            <EyeOff className="w-4 h-4" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
        </button>
      </div>
      {showStrength && strength && (
        <div className="space-y-2 mt-2">
          {/* Strength bar */}
          <div className="flex gap-1">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                  i <= strength.score ? strength.bgColor : 'bg-muted'
                }`}
              />
            ))}
            <span className={`text-xs font-medium ml-2 ${strength.color}`}>
              {strength.label}
            </span>
          </div>
          {/* Requirements list */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-0.5">
            <RequirementItem met={strength.requirements.length} label="Min. 8 caractères" />
            <RequirementItem met={strength.requirements.uppercase} label="Majuscule" />
            <RequirementItem met={strength.requirements.lowercase} label="Minuscule" />
            <RequirementItem met={strength.requirements.number} label="Chiffre" />
            <RequirementItem met={strength.requirements.special} label="Caractère spécial" />
          </div>
        </div>
      )}
    </div>
  )
}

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
  onForgotPassword,
}: {
  onNext: (phone: string, remember: boolean) => void
  onForgotPassword: () => void
}) {
  const [phone, setPhone] = useState(() => {
    if (typeof window === 'undefined') return ''
    try {
      return localStorage.getItem('mova-remember-phone') || ''
    } catch {
      return ''
    }
  })
  const [accepted, setAccepted] = useState(false)
  const [rememberMe, setRememberMe] = useState(() => {
    if (typeof window === 'undefined') return false
    try {
      return !!localStorage.getItem('mova-remember-phone')
    } catch {
      return false
    }
  })
  const loginAs = useAppStore((s) => s.loginAs)
  const setView = useAppStore((s) => s.setView)

  const isValid = accepted && phone.length === 9

  const handleContinue = useCallback(() => {
    if (!isValid) return
    // Save or clear phone from localStorage based on remember me
    try {
      if (rememberMe) {
        localStorage.setItem('mova-remember-phone', phone)
      } else {
        localStorage.removeItem('mova-remember-phone')
      }
    } catch {
      // localStorage not available
    }
    onNext(`+224${phone}`, rememberMe)
  }, [isValid, phone, rememberMe, onNext])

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

            {/* Remember me + Forgot password row */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="remember"
                  checked={rememberMe}
                  onCheckedChange={(checked) => setRememberMe(checked === true)}
                  className="data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                />
                <Label
                  htmlFor="remember"
                  className="text-xs text-muted-foreground cursor-pointer select-none"
                >
                  Se souvenir de moi
                </Label>
              </div>
              <Button
                variant="link"
                onClick={onForgotPassword}
                className="text-xs text-emerald-600 hover:text-emerald-700 font-medium p-0 h-auto"
              >
                Mot de passe oublié ?
              </Button>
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
  title,
  subtitle,
}: {
  phone: string
  onVerified: () => void
  onBack: () => void
  title?: string
  subtitle?: string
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

  // Auto-verify when 6 digits entered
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
          {title || 'Vérification OTP'}
        </h2>
        <p className="text-sm text-muted-foreground mt-2">
          {subtitle || (
            <>
              Entrez le code envoyé au{' '}
              <span className="font-semibold text-foreground">{phone}</span>
            </>
          )}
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
  const [password, setPassword] = useState('')
  const [zone, setZone] = useState('kaloum')
  const [role, setRole] = useState<'passenger' | 'driver'>('passenger')

  const loginAs = useAppStore((s) => s.loginAs)
  const setView = useAppStore((s) => s.setView)

  const strength = checkPasswordStrength(password)
  const isPasswordValid = strength.requirements.length
  const canSubmit = name.trim() && isPasswordValid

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

            {/* Password */}
            <PasswordInput
              id="signup-password"
              label="Mot de passe"
              value={password}
              onChange={setPassword}
              placeholder="Créez un mot de passe"
              showStrength
            />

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
              disabled={!canSubmit}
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

// ─── Step: Forgot Password (Phone Entry) ─────────────────────────────────────
function StepForgotPassword({
  onNext,
  onBack,
}: {
  onNext: (phone: string) => void
  onBack: () => void
}) {
  const [phone, setPhone] = useState('')

  const isValid = phone.length === 9

  const handleContinue = useCallback(() => {
    if (!isValid) return
    onNext(`+224${phone}`)
    toast.info('Code de vérification envoyé !')
  }, [isValid, phone, onNext])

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
          Retour à la connexion
        </Button>
      </motion.div>

      {/* Key icon */}
      <motion.div
        className="flex justify-center mb-6"
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}
      >
        <div className="w-20 h-20 rounded-full bg-amber-100 dark:bg-amber-950 flex items-center justify-center">
          <motion.div
            animate={{ rotate: [0, -10, 10, -10, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <KeyRound className="w-10 h-10 text-amber-600" />
          </motion.div>
        </div>
      </motion.div>

      {/* Title */}
      <motion.div className="text-center mb-8" variants={fadeUp} transition={{ delay: 0.2 }}>
        <h2 className="text-xl font-bold text-foreground">
          Mot de passe oublié ?
        </h2>
        <p className="text-sm text-muted-foreground mt-2">
          Entrez votre numéro de téléphone pour recevoir un code de vérification
        </p>
      </motion.div>

      {/* Phone Input Card */}
      <motion.div variants={fadeUp} transition={{ delay: 0.3 }}>
        <Card className="border-0 shadow-md bg-card/80 backdrop-blur-sm">
          <CardContent className="p-6 space-y-5">
            {/* Phone field */}
            <div className="space-y-2">
              <Label htmlFor="forgot-phone" className="text-sm font-medium">
                Numéro de téléphone
              </Label>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-3 h-11 rounded-lg bg-muted border border-input text-sm font-medium text-muted-foreground shrink-0">
                  <span className="text-base">🇬🇳</span>
                  <span>+224</span>
                </div>
                <Input
                  id="forgot-phone"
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

            {/* Continue button */}
            <Button
              onClick={handleContinue}
              disabled={!isValid}
              className="w-full h-12 text-base font-semibold mova-gradient text-white shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all duration-300 disabled:opacity-50 disabled:shadow-none"
            >
              Envoyer le code
              <ChevronRight className="ml-2 w-5 h-5" />
            </Button>
          </CardContent>
        </Card>
      </motion.div>

      {/* Security note */}
      <motion.p
        className="text-center text-xs text-muted-foreground mt-6 flex items-center justify-center gap-1"
        variants={fadeUp}
        transition={{ delay: 0.4 }}
      >
        <Shield className="w-3 h-3" />
        Code de vérification envoyé par SMS
      </motion.p>
    </motion.div>
  )
}

// ─── Step: Forgot Password — New Password ─────────────────────────────────────
function StepForgotNewPassword({
  onBack,
  onSuccess,
}: {
  onBack: () => void
  onSuccess: () => void
}) {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const strength = checkPasswordStrength(newPassword)
  const isPasswordValid = strength.requirements.length
  const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword
  const canSubmit = isPasswordValid && passwordsMatch

  const handleSubmit = useCallback(() => {
    if (!canSubmit) return
    toast.success('Mot de passe mis à jour avec succès !')
    onSuccess()
  }, [canSubmit, onSuccess])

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

      {/* Lock icon */}
      <motion.div
        className="flex justify-center mb-6"
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.15, type: 'spring', stiffness: 200 }}
      >
        <div className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center">
          <motion.div
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <Lock className="w-10 h-10 text-emerald-600" />
          </motion.div>
        </div>
      </motion.div>

      {/* Title */}
      <motion.div className="text-center mb-8" variants={fadeUp} transition={{ delay: 0.2 }}>
        <h2 className="text-xl font-bold text-foreground">
          Nouveau mot de passe
        </h2>
        <p className="text-sm text-muted-foreground mt-2">
          Créez un mot de passe sécurisé pour votre compte
        </p>
      </motion.div>

      {/* Password Form Card */}
      <motion.div variants={fadeUp} transition={{ delay: 0.3 }}>
        <Card className="border-0 shadow-md bg-card/80 backdrop-blur-sm">
          <CardContent className="p-6 space-y-5">
            {/* New password */}
            <PasswordInput
              id="new-password"
              label="Nouveau mot de passe"
              value={newPassword}
              onChange={setNewPassword}
              placeholder="Entrez un nouveau mot de passe"
              showStrength
            />

            {/* Confirm password */}
            <div className="space-y-2">
              <Label htmlFor="confirm-password" className="text-sm font-medium">
                Confirmer le mot de passe
              </Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirmez votre mot de passe"
                  className="pl-10 h-11"
                />
              </div>
              {confirmPassword.length > 0 && (
                <p className={`text-xs flex items-center gap-1 ${passwordsMatch ? 'text-emerald-500' : 'text-red-500'}`}>
                  <CheckCircle2 className="w-3 h-3" />
                  {passwordsMatch ? 'Les mots de passe correspondent' : 'Les mots de passe ne correspondent pas'}
                </p>
              )}
            </div>

            {/* Submit button */}
            <Button
              onClick={handleSubmit}
              disabled={!canSubmit}
              className="w-full h-12 text-base font-semibold mova-gradient text-white shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all duration-300 disabled:opacity-50 disabled:shadow-none"
            >
              Réinitialiser le mot de passe
              <Shield className="ml-2 w-5 h-5" />
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}

// ─── Step: Forgot Password — Success ──────────────────────────────────────────
function StepForgotSuccess({
  onGoToLogin,
}: {
  onGoToLogin: () => void
}) {
  return (
    <motion.div
      className="w-full max-w-md mx-auto px-4"
      variants={fadeUp}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.4 }}
    >
      {/* Success icon */}
      <motion.div
        className="flex justify-center mb-8"
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 200, damping: 12 }}
      >
        <div className="relative">
          <motion.div
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            className="w-24 h-24 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center"
          >
            <CheckCircle2 className="w-14 h-14 text-emerald-500" />
          </motion.div>
          {/* Sparkle effects */}
          <motion.div
            animate={{ scale: [0, 1.2, 0], opacity: [0, 0.8, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 0.3 }}
            className="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-amber-400"
          />
          <motion.div
            animate={{ scale: [0, 1, 0], opacity: [0, 0.6, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, delay: 0.8 }}
            className="absolute -bottom-1 -left-3 w-3 h-3 rounded-full bg-emerald-400"
          />
        </div>
      </motion.div>

      {/* Text */}
      <motion.div className="text-center mb-8" variants={fadeUp} transition={{ delay: 0.3 }}>
        <h2 className="text-2xl font-bold text-foreground">
          Mot de passe réinitialisé !
        </h2>
        <p className="text-sm text-muted-foreground mt-3 max-w-xs mx-auto leading-relaxed">
          Votre mot de passe a été mis à jour avec succès. Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.
        </p>
      </motion.div>

      {/* Go to login button */}
      <motion.div variants={fadeUp} transition={{ delay: 0.4 }}>
        <Button
          onClick={onGoToLogin}
          className="w-full h-12 text-base font-semibold mova-gradient text-white shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all duration-300"
        >
          Se connecter
          <ChevronRight className="ml-2 w-5 h-5" />
        </Button>
      </motion.div>
    </motion.div>
  )
}

// ─── Main Auth View ──────────────────────────────────────────────────────────
export default function AuthView() {
  const [step, setStep] = useState(STEP_PHONE)
  const [direction, setDirection] = useState(1)
  const [phone, setPhone] = useState('')
  const [forgotPhone, setForgotPhone] = useState('')

  const goForward = useCallback(() => setDirection(1), [])
  const goBackward = useCallback(() => setDirection(-1), [])

  const goToStep = useCallback(
    (newStep: number) => {
      setDirection(newStep > step ? 1 : -1)
      setStep(newStep)
    },
    [step]
  )

  // Determine if we're in the forgot password flow (hide step dots)
  const isForgotFlow = step >= STEP_FORGOT_PASSWORD && step <= STEP_FORGOT_SUCCESS

  // Forgot password sub-step dots (3 steps: phone → otp → new password)
  const forgotSubStep = isForgotFlow
    ? step === STEP_FORGOT_PASSWORD
      ? 0
      : step === STEP_FORGOT_OTP
        ? 1
        : step === STEP_FORGOT_NEW_PASSWORD
          ? 2
          : 3
    : -1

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
          {!isForgotFlow ? (
            /* Main auth flow dots (3 steps) */
            [0, 1, 2].map((i) => (
              <motion.div
                key={i}
                animate={{
                  width: i === step ? 32 : 8,
                  backgroundColor: i <= step ? '#10b981' : '#d1d5db',
                }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="h-2 rounded-full"
              />
            ))
          ) : (
            /* Forgot password flow dots (3 steps) */
            [0, 1, 2].map((i) => (
              <motion.div
                key={`forgot-${i}`}
                animate={{
                  width: i === forgotSubStep ? 32 : 8,
                  backgroundColor: i <= forgotSubStep ? '#f59e0b' : '#d1d5db',
                }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="h-2 rounded-full"
              />
            ))
          )}
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 flex items-start justify-center min-h-[calc(100vh-60px)]">
        <div className="w-full py-4 flex items-center justify-center" style={{ minHeight: 'calc(100vh - 60px)' }}>
          <AnimatePresence mode="wait" custom={direction}>
            {/* Step 0: Phone (Login) */}
            {step === STEP_PHONE && (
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
                  onNext={(p, _remember) => {
                    setPhone(p)
                    goForward()
                    setStep(STEP_OTP)
                  }}
                  onForgotPassword={() => {
                    goForward()
                    setStep(STEP_FORGOT_PASSWORD)
                  }}
                />
              </motion.div>
            )}

            {/* Step 1: OTP (Login) */}
            {step === STEP_OTP && (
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
                    setStep(STEP_PROFILE)
                  }}
                  onBack={() => {
                    goBackward()
                    setStep(STEP_PHONE)
                  }}
                />
              </motion.div>
            )}

            {/* Step 2: Profile Setup */}
            {step === STEP_PROFILE && (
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
                    setStep(STEP_OTP)
                  }}
                />
              </motion.div>
            )}

            {/* Step 3: Forgot Password — Phone Entry */}
            {step === STEP_FORGOT_PASSWORD && (
              <motion.div
                key="step-forgot-phone"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                className="w-full"
              >
                <StepForgotPassword
                  onNext={(p) => {
                    setForgotPhone(p)
                    goForward()
                    setStep(STEP_FORGOT_OTP)
                  }}
                  onBack={() => {
                    goBackward()
                    setStep(STEP_PHONE)
                  }}
                />
              </motion.div>
            )}

            {/* Step 4: Forgot Password — OTP Verification */}
            {step === STEP_FORGOT_OTP && (
              <motion.div
                key="step-forgot-otp"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                className="w-full"
              >
                <StepOTP
                  phone={forgotPhone}
                  onVerified={() => {
                    goForward()
                    setStep(STEP_FORGOT_NEW_PASSWORD)
                  }}
                  onBack={() => {
                    goBackward()
                    setStep(STEP_FORGOT_PASSWORD)
                  }}
                  title="Vérification de code"
                  subtitle="Code de vérification envoyé pour réinitialiser votre mot de passe"
                />
              </motion.div>
            )}

            {/* Step 5: Forgot Password — New Password */}
            {step === STEP_FORGOT_NEW_PASSWORD && (
              <motion.div
                key="step-forgot-new-password"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                className="w-full"
              >
                <StepForgotNewPassword
                  onBack={() => {
                    goBackward()
                    setStep(STEP_FORGOT_OTP)
                  }}
                  onSuccess={() => {
                    goForward()
                    setStep(STEP_FORGOT_SUCCESS)
                  }}
                />
              </motion.div>
            )}

            {/* Step 6: Forgot Password — Success */}
            {step === STEP_FORGOT_SUCCESS && (
              <motion.div
                key="step-forgot-success"
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.35, ease: 'easeInOut' }}
                className="w-full"
              >
                <StepForgotSuccess
                  onGoToLogin={() => {
                    goBackward()
                    setStep(STEP_PHONE)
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
