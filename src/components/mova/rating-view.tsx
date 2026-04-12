'use client'

import { useState, useCallback, useEffect, useRef, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Separator } from '@/components/ui/separator'
import { useSubmitFeedback } from '@/lib/mova/api-hooks'
import { useAppStore } from '@/lib/mova/store'

import {
  Star,
  ThumbsUp,
  Send,
  Clock,
  SkipForward,
  CheckCircle2,
  X,
  PartyPopper,
  Car,
  Bike,
  UtensilsCrossed,
  Package,
  User,
  Store,
  MapPin,
  Loader2,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react'

// ─── Types ──────────────────────────────────────────────────────────────────────

export interface RatingViewProps {
  /** The type of service being rated */
  type: 'ride' | 'delivery' | 'food'
  /** ID of the target being rated (driver, courier, restaurant) */
  targetId: string
  /** Display name of the target */
  targetName: string
  /** Type of the person/entity being rated */
  targetType: 'driver' | 'courier' | 'restaurant'
  /** Order ID for the completed transaction */
  orderId: string
  /** Callback fired after successful submission */
  onSubmitted?: () => void
  /** Optional callback for skip */
  onSkip?: () => void
}

interface CategoryTag {
  id: string
  label: string
  emoji: string
}

interface ConfettiParticle {
  id: number
  x: number
  y: number
  color: string
  size: number
  delay: number
  rotation: number
}

// ─── Constants ──────────────────────────────────────────────────────────────────

const MAX_COMMENT_LENGTH = 500

const RATING_LABELS: Record<number, string> = {
  1: 'Terrible',
  2: 'Mauvais',
  3: 'Correct',
  4: 'Bien',
  5: 'Excellent',
}

const RATING_COLORS: Record<number, string> = {
  1: 'text-red-500',
  2: 'text-orange-500',
  3: 'text-amber-500',
  4: 'text-emerald-500',
  5: 'text-emerald-600',
}

const RATING_BG_COLORS: Record<number, string> = {
  1: 'bg-red-50 border-red-200',
  2: 'bg-orange-50 border-orange-200',
  3: 'bg-amber-50 border-amber-200',
  4: 'bg-emerald-50 border-emerald-200',
  5: 'bg-emerald-50 border-emerald-300',
}

const RATING_STAR_COLORS: Record<number, { filled: string; hover: string }> = {
  1: { filled: 'text-red-500', hover: 'hover:text-red-400' },
  2: { filled: 'text-orange-500', hover: 'hover:text-orange-400' },
  3: { filled: 'text-amber-500', hover: 'hover:text-amber-400' },
  4: { filled: 'text-emerald-500', hover: 'hover:text-emerald-400' },
  5: { filled: 'text-emerald-600', hover: 'hover:text-emerald-500' },
}

/** Category tags per service type */
const CATEGORY_TAGS: Record<string, CategoryTag[]> = {
  ride: [
    { id: 'punctuality', label: 'Ponctualite', emoji: '⏰' },
    { id: 'driving', label: 'Conduite', emoji: '🚗' },
    { id: 'cleanliness', label: 'Proprete', emoji: '✨' },
    { id: 'courtesy', label: 'Courtoisie', emoji: '🤝' },
    { id: 'navigation', label: 'Navigation', emoji: '🗺️' },
  ],
  food: [
    { id: 'quality', label: 'Qualite', emoji: '⭐' },
    { id: 'quantity', label: 'Quantite', emoji: '🍽️' },
    { id: 'packaging', label: 'Emballage', emoji: '📦' },
    { id: 'delivery_time', label: 'Temps de livraison', emoji: '🕐' },
    { id: 'taste', label: 'Gout', emoji: '😋' },
  ],
  delivery: [
    { id: 'punctuality', label: 'Ponctualite', emoji: '⏰' },
    { id: 'handling', label: 'Manipulation colis', emoji: '📦' },
    { id: 'communication', label: 'Communication', emoji: '💬' },
    { id: 'professionalism', label: 'Professionnalisme', emoji: '👔' },
  ],
}

const CONFETTI_COLORS = [
  '#10b981', '#34d399', '#f59e0b', '#ef4444',
  '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6',
  '#f97316', '#06b6d4',
]

const TYPE_ICONS: Record<string, typeof Car> = {
  ride: Car,
  delivery: Package,
  food: UtensilsCrossed,
}

const TARGET_ICONS: Record<string, typeof User> = {
  driver: User,
  courier: Bike,
  restaurant: Store,
}

const TYPE_LABELS: Record<string, string> = {
  ride: 'Course',
  delivery: 'Livraison',
  food: 'Commande repas',
}

// ─── Confetti Canvas Component ──────────────────────────────────────────────────

function ConfettiCanvas({ show }: { show: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animationRef = useRef<number>(0)
  const particlesRef = useRef<ConfettiParticle[]>([])

  useEffect(() => {
    if (!show || !canvasRef.current) return

    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = canvas.offsetWidth * 2
    canvas.height = canvas.offsetHeight * 2
    ctx.scale(2, 2)

    const width = canvas.offsetWidth
    const height = canvas.offsetHeight

    // Generate particles
    particlesRef.current = Array.from({ length: 80 }, (_, i) => ({
      id: i,
      x: Math.random() * width,
      y: -20 - Math.random() * 100,
      color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
      size: 4 + Math.random() * 6,
      delay: Math.random() * 0.5,
      rotation: Math.random() * 360,
    }))

    const startTime = Date.now()

    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000
      ctx.clearRect(0, 0, width, height)

      let activeCount = 0

      for (const p of particlesRef.current) {
        const t = elapsed - p.delay
        if (t < 0) continue

        activeCount++
        const gravity = 200
        const wind = Math.sin(elapsed * 2 + p.id) * 30
        const y = p.y + 0.5 * gravity * t * t
        const x = p.x + wind * t

        if (y > height + 20) continue

        ctx.save()
        ctx.translate(x, y)
        ctx.rotate((p.rotation + elapsed * 120) * (Math.PI / 180))
        ctx.fillStyle = p.color
        ctx.globalAlpha = Math.max(0, 1 - t / 3.5)
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
        ctx.restore()
      }

      if (activeCount > 0 && elapsed < 4) {
        animationRef.current = requestAnimationFrame(animate)
      }
    }

    animate()

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [show])

  if (!show) return null

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none z-10"
    />
  )
}

// ─── Star Rating Input ─────────────────────────────────────────────────────────

function StarRatingInput({
  rating,
  hoverRating,
  onRate,
  onHoverEnter,
  onHoverLeave,
  disabled,
}: {
  rating: number
  hoverRating: number
  onRate: (value: number) => void
  onHoverEnter: (value: number) => void
  onHoverLeave: () => void
  disabled?: boolean
}) {
  const displayRating = hoverRating || rating

  return (
    <div className="flex items-center justify-center gap-2 py-2">
      {[1, 2, 3, 4, 5].map((star) => {
        const isFilled = star <= displayRating
        const colorConfig = RATING_STAR_COLORS[displayRating] || RATING_STAR_COLORS[3]

        return (
          <motion.button
            key={star}
            type="button"
            disabled={disabled}
            onClick={() => onRate(star)}
            onMouseEnter={() => onHoverEnter(star)}
            onMouseLeave={onHoverLeave}
            onTouchStart={() => onHoverEnter(star)}
            onTouchEnd={onHoverLeave}
            className="relative p-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-full cursor-pointer disabled:cursor-default"
            whileHover={{ scale: 1.15 }}
            whileTap={{ scale: 0.9 }}
          >
            <motion.div
              animate={
                isFilled
                  ? { scale: [1, 1.2, 1], rotate: [0, -10, 10, 0] }
                  : { scale: 1 }
              }
              transition={{ duration: 0.3, ease: 'easeInOut' }}
            >
              <Star
                className={`h-10 w-10 transition-colors duration-150 ${
                  isFilled
                    ? `fill-current ${colorConfig.filled}`
                    : 'text-muted-foreground/30'
                } ${!isFilled && !disabled ? colorConfig.hover : ''}`}
              />
            </motion.div>
          </motion.button>
        )
      })}
    </div>
  )
}

// ─── Rating Description Badge ──────────────────────────────────────────────────

function RatingBadge({ rating }: { rating: number }) {
  if (!rating) return null

  const label = RATING_LABELS[rating]
  const colorClass = RATING_BG_COLORS[rating]
  const textClass = RATING_COLORS[rating]

  return (
    <motion.div
      initial={{ opacity: 0, y: 8, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.9 }}
      transition={{ duration: 0.25 }}
      className="flex items-center justify-center"
    >
      <div
        className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border ${colorClass}`}
      >
        <span className={`text-sm font-semibold ${textClass}`}>{label}</span>
      </div>
    </motion.div>
  )
}

// ─── Category Tags ─────────────────────────────────────────────────────────────

function CategoryTags({
  type,
  selected,
  onToggle,
  disabled,
}: {
  type: string
  selected: string[]
  onToggle: (id: string) => void
  disabled?: boolean
}) {
  const tags = CATEGORY_TAGS[type] || []

  if (tags.length === 0) return null

  return (
    <div className="space-y-2.5">
      <p className="text-sm font-medium text-foreground">
        Que pouvez-vous evaluer ?
      </p>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => {
          const isSelected = selected.includes(tag.id)

          return (
            <motion.button
              key={tag.id}
              type="button"
              disabled={disabled}
              onClick={() => onToggle(tag.id)}
              whileHover={{ scale: disabled ? 1 : 1.03 }}
              whileTap={{ scale: disabled ? 1 : 0.97 }}
              className={`
                inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-sm
                transition-all duration-200 cursor-pointer disabled:cursor-default
                ${
                  isSelected
                    ? 'bg-emerald-100 border-emerald-400 text-emerald-800 shadow-sm'
                    : 'bg-card border-muted text-muted-foreground hover:border-emerald-300 hover:text-emerald-700'
                }
              `}
            >
              <span className="text-sm">{tag.emoji}</span>
              <span className="text-xs font-medium">{tag.label}</span>
              {isSelected && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                </motion.div>
              )}
            </motion.button>
          )
        })}
      </div>
    </div>
  )
}

// ─── Comment Input ─────────────────────────────────────────────────────────────

function CommentInput({
  value,
  onChange,
  disabled,
}: {
  value: string
  onChange: (v: string) => void
  disabled?: boolean
}) {
  const remaining = MAX_COMMENT_LENGTH - value.length
  const isNearLimit = remaining <= 50 && remaining > 0
  const isAtLimit = remaining <= 0

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-foreground">
          Commentaire <span className="text-muted-foreground font-normal">(optionnel)</span>
        </p>
        <span
          className={`text-xs font-medium tabular-nums ${
            isAtLimit
              ? 'text-red-500'
              : isNearLimit
                ? 'text-amber-500'
                : 'text-muted-foreground'
          }`}
        >
          {value.length}/{MAX_COMMENT_LENGTH}
        </span>
      </div>
      <Textarea
        value={value}
        onChange={(e) => {
          if (e.target.value.length <= MAX_COMMENT_LENGTH) {
            onChange(e.target.value)
          }
        }}
        disabled={disabled}
        placeholder="Partagez votre experience..."
        className="min-h-[100px] resize-none text-sm leading-relaxed"
      />
      {value.length > 0 && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="flex items-center gap-1.5"
        >
          <div
            className={`h-1 rounded-full transition-all duration-300 ${
              isAtLimit ? 'bg-red-500' : isNearLimit ? 'bg-amber-500' : 'bg-emerald-500'
            }`}
            style={{
              width: `${(value.length / MAX_COMMENT_LENGTH) * 100}%`,
              minWidth: value.length > 0 ? '2%' : 0,
            }}
          />
          <div className="flex-1 h-1 rounded-full bg-muted" />
        </motion.div>
      )}
    </div>
  )
}

// ─── Success Screen ────────────────────────────────────────────────────────────

function SuccessScreen({
  rating,
  targetName,
  onDismiss,
}: {
  rating: number
  targetName: string
  onDismiss: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="flex flex-col items-center justify-center py-8 text-center relative"
    >
      <ConfettiCanvas show={true} />

      <motion.div
        initial={{ scale: 0, rotate: -180 }}
        animate={{ scale: 1, rotate: 0 }}
        transition={{
          type: 'spring',
          stiffness: 200,
          damping: 12,
          delay: 0.2,
        }}
        className="relative z-20 mb-4"
      >
        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 shadow-lg">
          <PartyPopper className="h-10 w-10 text-emerald-600" />
        </div>
      </motion.div>

      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="text-xl font-bold text-foreground relative z-20"
      >
        Merci pour votre avis !
      </motion.h2>

      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="text-sm text-muted-foreground mt-2 max-w-xs relative z-20"
      >
        Votre evaluation de{' '}
        <span className="font-semibold text-foreground">{targetName}</span>{' '}
        a ete enregistree.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="flex items-center gap-1 mt-3 relative z-20"
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-6 w-6 ${
              star <= rating
                ? 'fill-current text-emerald-500'
                : 'text-muted-foreground/30'
            }`}
          />
        ))}
        <span className={`ml-2 text-sm font-semibold ${RATING_COLORS[rating]}`}>
          {RATING_LABELS[rating]}
        </span>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8 }}
        className="mt-6 relative z-20 w-full max-w-xs"
      >
        <Button
          onClick={onDismiss}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-12 mova-gradient"
        >
          <CheckCircle2 className="h-4 w-4 mr-2" />
          Continuer
        </Button>
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="mt-3 relative z-20"
      >
        <p className="text-[11px] text-muted-foreground/70">
          Votre retour aide a ameliorer la communaute MOVA
        </p>
      </motion.div>
    </motion.div>
  )
}

// ─── Target Info Card ──────────────────────────────────────────────────────────

function TargetInfoCard({
  type,
  targetType,
  targetName,
  orderId,
}: {
  type: string
  targetType: string
  targetName: string
  orderId: string
}) {
  const TypeIcon = TYPE_ICONS[type] || Car
  const TargetIcon = TARGET_ICONS[targetType] || User

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
    >
      <Card className="mova-card-hover p-4 border-emerald-100 bg-gradient-to-br from-emerald-50/50 to-transparent">
        <div className="flex items-center gap-3">
          {/* Service type icon */}
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-100">
            <TypeIcon className="h-6 w-6 text-emerald-700" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <Badge variant="secondary" className="text-[10px] font-medium">
                {TYPE_LABELS[type]}
              </Badge>
              <span className="text-[10px] text-muted-foreground">#{orderId.slice(-6)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <TargetIcon className="h-3.5 w-3.5 text-muted-foreground" />
              <p className="text-sm font-semibold text-foreground truncate">
                {targetName}
              </p>
            </div>
          </div>
        </div>
      </Card>
    </motion.div>
  )
}

// ─── Tip Card ──────────────────────────────────────────────────────────────────

function TipCard({ rating }: { rating: number }) {
  const tips = useMemo(() => {
    switch (rating) {
      case 1:
        return {
          text: "Nous sommes desoles que votre experience n'ait pas ete bonne. Votre avis nous aide a ameliorer notre service.",
          icon: '💬',
        }
      case 2:
        return {
          text: 'Votre retour est important. Nous allons transmettre votre evaluation pour ameliorer la qualite.',
          icon: '📝',
        }
      case 3:
        return {
          text: 'Merci pour votre honnetete. Nous continuons a travailler pour offrir une meilleure experience.',
          icon: '💪',
        }
      case 4:
        return {
          text: 'Super ! Nous sommes heureux que vous ayez apprecie. Partagez plus de details pour encourager le prestataire.',
          icon: '👍',
        }
      case 5:
        return {
          text: 'Excellent ! Merci pour cette evaluation positive. Votre avis motive toute la communaute MOVA.',
          icon: '🎉',
        }
      default:
        return null
    }
  }, [rating])

  if (!tips) return null

  return (
    <motion.div
      key={rating}
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="p-3 border-dashed bg-muted/30">
        <div className="flex items-start gap-2">
          <span className="text-base mt-0.5">{tips.icon}</span>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {tips.text}
          </p>
        </div>
      </Card>
    </motion.div>
  )
}

// ─── Main Rating View Component ────────────────────────────────────────────────

export default function RatingView({
  type,
  targetId,
  targetName,
  targetType,
  orderId,
  onSubmitted,
  onSkip,
}: RatingViewProps) {
  const { user, goBack } = useAppStore()

  // ── State ──
  const [rating, setRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [comment, setComment] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [isSkipped, setIsSkipped] = useState(false)

  // ── Mutation ──
  const submitFeedback = useSubmitFeedback()

  // ── Handlers ──
  const handleRate = useCallback((value: number) => {
    setRating(value)
    setHoverRating(0)
  }, [])

  const handleHoverEnter = useCallback((value: number) => {
    setHoverRating(value)
  }, [])

  const handleHoverLeave = useCallback(() => {
    setHoverRating(0)
  }, [])

  const handleToggleCategory = useCallback((id: string) => {
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    )
  }, [])

  const handleSkip = useCallback(() => {
    setIsSkipped(true)
    toast('Evaluation ignoree. Vous pourrez evaluer plus tard.', {
      icon: <SkipForward className="h-4 w-4 text-muted-foreground" />,
    })
    onSkip?.()
  }, [onSkip])

  const handleSubmit = useCallback(async () => {
    if (rating === 0) {
      toast.error('Veuillez selectionner une note')
      return
    }

    if (!user?.id) {
      toast.error('Vous devez etre connecte pour laisser un avis')
      return
    }

    setIsSubmitting(true)

    try {
      await submitFeedback.mutateAsync({
        userId: user.id,
        type,
        targetId,
        rating,
        comment: comment.trim() || undefined,
        categories: selectedCategories.length > 0 ? selectedCategories : undefined,
      })

      setShowSuccess(true)
      toast.success('Merci pour votre evaluation !')
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Erreur lors de l'envoi de l'evaluation"
      toast.error(message)
    } finally {
      setIsSubmitting(false)
    }
  }, [
    rating,
    user?.id,
    type,
    targetId,
    comment,
    selectedCategories,
    submitFeedback,
  ])

  const handleDismiss = useCallback(() => {
    onSubmitted?.()
  }, [onSubmitted])

  // ── Computed ──
  const canSubmit = rating > 0 && !isSubmitting
  const categories = CATEGORY_TAGS[type] || []

  // ── Render: Success ──
  if (showSuccess) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <div className="w-full max-w-sm relative overflow-hidden">
          <SuccessScreen
            rating={rating}
            targetName={targetName}
            onDismiss={handleDismiss}
          />
        </div>
      </div>
    )
  }

  // ── Render: Skipped ──
  if (isSkipped) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-xs"
        >
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted mx-auto mb-4">
            <Clock className="h-8 w-8 text-muted-foreground" />
          </div>
          <h2 className="text-lg font-bold text-foreground">A plus tard !</h2>
          <p className="text-sm text-muted-foreground mt-2">
            Vous pourrez evaluer cette {TYPE_LABELS[type].toLowerCase()} depuis votre historique.
          </p>
          <Button
            onClick={goBack}
            variant="outline"
            className="mt-6"
          >
            <ChevronRight className="h-4 w-4 mr-2" />
            Retour
          </Button>
        </motion.div>
      </div>
    )
  }

  // ── Render: Main Form ──
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-40 mova-glass border-b">
        <div className="flex items-center justify-between px-4 py-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={goBack}
            className="shrink-0"
          >
            <X className="h-5 w-5" />
          </Button>
          <h1 className="text-base font-bold">Evaluation</h1>
          <div className="w-10" />
        </div>
      </div>

      <div className="px-4 py-6 space-y-5 max-w-lg mx-auto">
        {/* Target Info */}
        <TargetInfoCard
          type={type}
          targetType={targetType}
          targetName={targetName}
          orderId={orderId}
        />

        {/* Rating Prompt */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="text-center space-y-3"
        >
          <p className="text-sm text-muted-foreground">
            Comment etait votre {TYPE_LABELS[type].toLowerCase()} ?
          </p>

          {/* Star Rating */}
          <StarRatingInput
            rating={rating}
            hoverRating={hoverRating}
            onRate={handleRate}
            onHoverEnter={handleHoverEnter}
            onHoverLeave={handleHoverLeave}
            disabled={isSubmitting}
          />

          {/* Rating Label Badge */}
          <AnimatePresence mode="wait">
            <RatingBadge rating={hoverRating || rating} />
          </AnimatePresence>
        </motion.div>

        {/* Tip Card */}
        {rating > 0 && <TipCard rating={rating} />}

        {/* Category Tags */}
        {rating > 0 && categories.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <CategoryTags
              type={type}
              selected={selectedCategories}
              onToggle={handleToggleCategory}
              disabled={isSubmitting}
            />
          </motion.div>
        )}

        {/* Comment */}
        {rating > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <CommentInput
              value={comment}
              onChange={setComment}
              disabled={isSubmitting}
            />
          </motion.div>
        )}

        {/* Action Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="space-y-3 pt-2"
        >
          {/* Submit */}
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white h-12 mova-gradient disabled:opacity-50"
          >
            {isSubmitting ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Envoi en cours...
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Send className="h-4 w-4" />
                Envoyer mon avis
              </div>
            )}
          </Button>

          {/* Skip */}
          <Button
            variant="ghost"
            onClick={handleSkip}
            disabled={isSubmitting}
            className="w-full text-muted-foreground hover:text-foreground"
          >
            <SkipForward className="h-4 w-4 mr-2" />
            Plus tard
          </Button>
        </motion.div>

        {/* Trust Badge */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="flex items-center justify-center gap-1.5 pt-2 pb-4"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
          <p className="text-[11px] text-muted-foreground/70">
            Votre avis est anonyme et confidentiel
          </p>
        </motion.div>
      </div>
    </div>
  )
}
