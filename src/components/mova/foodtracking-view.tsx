"use client"

import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { toast } from "sonner"

import { useAppStore, type FoodOrder } from "@/lib/mova/store"

// UI Components
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"

// Lucide Icons
import {
  ArrowLeft,
  Phone,
  MessageSquare,
  Clock,
  MapPin,
  Store,
  CheckCircle2,
  XCircle,
  ChefHat,
  Package,
  Bike,
  Truck,
  Ban,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  Loader2,
  CreditCard,
  Star,
  ShieldCheck,
  Copy,
  PartyPopper,
  Sparkles,
  Timer,
  Navigation,
} from "lucide-react"

// ─── Constants ────────────────────────────────────────────────────────────────

interface StatusStep {
  key: string
  label: string
  description: string
  icon: React.ReactNode
}

const ORDER_STEPS: StatusStep[] = [
  { key: "order_placed", label: "Commande passée", description: "Votre commande a été enregistrée", icon: <ShoppingCartIcon /> },
  { key: "merchant_accepted", label: "Acceptée", description: "Le restaurant a accepté votre commande", icon: <CheckCircle2 className="h-5 w-5" /> },
  { key: "preparing", label: "En préparation", description: "Le restaurant prépare votre commande", icon: <ChefHat className="h-5 w-5" /> },
  { key: "ready_for_pickup", label: "Prête", description: "Commande prête pour la livraison", icon: <Package className="h-5 w-5" /> },
  { key: "picked_up", label: "Récupérée", description: "Le livreur a récupéré votre commande", icon: <Bike className="h-5 w-5" /> },
  { key: "arriving", label: "En route", description: "Le livreur arrive à votre adresse", icon: <Navigation className="h-5 w-5" /> },
  { key: "delivered", label: "Livrée", description: "Commande livrée avec succès", icon: <CheckCircle2 className="h-5 w-5" /> },
]

const TERMINAL_STATUSES = ["delivered", "cancelled", "refunded", "customer_absent"]

/** Helper icon since we already have ShoppingCart imported from store usage */
function ShoppingCartIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
      <circle cx="8" cy="21" r="1" /><circle cx="19" cy="21" r="1" /><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
    </svg>
  )
}

// ─── Demo Data ────────────────────────────────────────────────────────────────

const DEMO_ORDER: FoodOrder = {
  id: "order-track-demo-001",
  status: "preparing",
  restaurantName: "Le Baobab Gourmand",
  restaurantId: "resto-demo-001",
  items: [
    { name: "Riz gras au poulet fumé", quantity: 2, totalPrice: 18000 },
    { name: "Attiéké", quantity: 1, totalPrice: 3000 },
    { name: "Jus de bissap", quantity: 2, totalPrice: 4000 },
  ],
  subtotal: 25000,
  deliveryFee: 3000,
  serviceFee: 1250,
  discount: 0,
  totalAmount: 29250,
  paymentMethod: "mobile_money",
  paymentStatus: "paid",
  deliveryAddress: "Cité des Enseignants, Ratoma",
  deliveryZone: "Ratoma",
  estimatedTime: 45,
  createdAt: new Date(Date.now() - 10 * 60000).toISOString(),
  deliveredAt: null,
  cancelledAt: null,
}

const DEMO_COURIER = {
  id: "courier-001",
  name: "Moussa Touré",
  phone: "+224661000099",
  avatar: null,
  vehicle: "Moto",
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatGNF(amount: number): string {
  return new Intl.NumberFormat("fr-GN").format(amount) + " GNF"
}

function formatPaymentMethod(method: string): string {
  const labels: Record<string, string> = {
    cash: "Cash",
    mobile_money: "Mobile Money",
    wallet: "Wallet MOVA",
    card: "Carte bancaire",
  }
  return labels[method] || method
}

function formatPaymentStatus(status: string): string {
  const labels: Record<string, string> = {
    pending: "En attente",
    paid: "Payé",
    completed: "Payé",
    processing: "En cours",
    failed: "Échoué",
    refunded: "Remboursé",
  }
  return labels[status] || status
}

function getStatusLabel(status: string): string {
  const step = ORDER_STEPS.find((s) => s.key === status)
  if (step) return step.label
  const labels: Record<string, string> = {
    cancelled: "Annulée",
    refunded: "Remboursée",
    customer_absent: "Client absent",
    quality_claim: "Réclamation",
    merchant_review: "En revue",
    courier_assigned: "Livreur assigné",
    cart: "Panier",
    checkout: "Paiement",
  }
  return labels[status] || status
}

function getStatusColor(status: string): string {
  if (status === "delivered") return "text-emerald-600 dark:text-emerald-400"
  if (status === "cancelled" || status === "refunded") return "text-red-600 dark:text-red-400"
  return "text-amber-600 dark:text-amber-400"
}

function getStatusBadgeClasses(status: string): string {
  if (status === "delivered") return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400"
  if (status === "cancelled" || status === "refunded") return "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400"
  if (status === "preparing" || status === "arriving") return "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-400"
  if (status === "order_placed" || status === "merchant_accepted") return "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400"
  if (status === "ready_for_pickup" || status === "picked_up" || status === "courier_assigned") return "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400"
  return "bg-muted text-muted-foreground"
}

function getStepIndex(status: string): number {
  // Also handle courier_assigned as equivalent to ready_for_pickup
  if (status === "courier_assigned") return ORDER_STEPS.findIndex((s) => s.key === "ready_for_pickup")
  return ORDER_STEPS.findIndex((s) => s.key === status)
}

function canCancelOrder(status: string): boolean {
  return ["order_placed", "merchant_review", "merchant_accepted"].includes(status)
}

function formatOrderTime(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  const diffH = Math.floor(diffMs / 3600000)

  if (diffMin < 1) return "À l'instant"
  if (diffMin < 60) return `il y a ${diffMin} min`
  if (diffH < 24) return `il y a ${diffH}h`
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
}

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Progress stepper bar */
function OrderProgressStepper({ status }: { status: string }) {
  const currentIndex = getStepIndex(status)
  const isTerminal = TERMINAL_STATUSES.includes(status)
  const isCancelled = status === "cancelled" || status === "refunded"

  // Progress percentage
  const progressPercent = isTerminal
    ? isCancelled
      ? 0
      : 100
    : currentIndex >= 0
      ? Math.round((currentIndex / (ORDER_STEPS.length - 1)) * 100)
      : 0

  return (
    <div className="space-y-4">
      {/* Status label */}
      <div className="flex items-center gap-2">
        <Badge className={`border-0 text-xs font-bold px-3 py-1 ${getStatusBadgeClasses(status)}`}>
          {getStatusLabel(status)}
        </Badge>
        {!isTerminal && (
          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
            <Timer className="h-3 w-3" />
            Mise à jour en temps réel
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div className="space-y-1">
        <Progress
          value={isCancelled ? 0 : progressPercent}
          className="h-2"
        />
        <p className="text-[10px] text-muted-foreground text-right">
          {!isTerminal && progressPercent > 0
            ? `${progressPercent}% complet`
            : isCancelled
              ? "Commande annulée"
              : "Terminé"}
        </p>
      </div>

      {/* Steps list */}
      <div className="relative">
        {ORDER_STEPS.map((step, index) => {
          const isCompleted = index < currentIndex && !isCancelled
          const isCurrent = index === currentIndex && !isCancelled
          const isFuture = index > currentIndex || isCancelled
          const isDelivered = status === "delivered" && (index <= currentIndex)

          return (
            <motion.div
              key={step.key}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`relative flex items-start gap-3 pb-4 ${
                index < ORDER_STEPS.length - 1 ? "" : ""
              }`}
            >
              {/* Connector line */}
              {index < ORDER_STEPS.length - 1 && (
                <div className="absolute left-[15px] top-[30px] bottom-0 w-0.5">
                  <div
                    className={`w-full h-full transition-colors duration-500 ${
                      isCompleted || isDelivered
                        ? "bg-emerald-500"
                        : isCurrent
                          ? "bg-gradient-to-b from-emerald-500 to-muted-foreground/20"
                          : "bg-muted-foreground/20"
                    }`}
                  />
                </div>
              )}

              {/* Step indicator */}
              <div
                className={`relative z-10 h-[30px] w-[30px] rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${
                  isCompleted || isDelivered
                    ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/30"
                    : isCurrent
                      ? "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 ring-2 ring-emerald-500 ring-offset-2 ring-offset-background"
                      : isCancelled && index === 0
                        ? "bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400"
                        : "bg-muted text-muted-foreground"
                }`}
              >
                {isCompleted || isDelivered ? (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </motion.div>
                ) : isCancelled && index === 0 ? (
                  <XCircle className="h-4 w-4" />
                ) : (
                  <div className="text-[10px]">{step.icon}</div>
                )}
              </div>

              {/* Step text */}
              <div className="pt-1 min-w-0">
                <p className={`text-xs font-semibold transition-colors ${
                  isCompleted || isDelivered
                    ? "text-emerald-700 dark:text-emerald-400"
                    : isCurrent
                      ? "text-foreground"
                      : "text-muted-foreground"
                }`}>
                  {step.label}
                </p>
                <p className={`text-[11px] mt-0.5 transition-colors ${
                  isCurrent ? "text-muted-foreground" : "text-muted-foreground/60"
                }`}>
                  {step.description}
                </p>
              </div>
            </motion.div>
          )
        })}
      </div>
    </div>
  )
}

/** Order details section */
function OrderDetailsSection({
  order,
  courier,
  showOtp,
}: {
  order: FoodOrder
  courier: typeof DEMO_COURIER | null
  showOtp: boolean
}) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
        <Package className="h-4 w-4 text-emerald-600" />
        Détails de la commande
      </h3>

      {/* Items */}
      <Card className="overflow-hidden border-0 shadow-sm">
        <CardContent className="p-4 space-y-3">
          {order.items.map((item, index) => (
            <div key={index} className="flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <Badge variant="outline" className="h-5 w-5 p-0 flex items-center justify-center text-[10px] shrink-0">
                  {item.quantity}x
                </Badge>
                <span className="text-sm text-foreground truncate">{item.name}</span>
              </div>
              <span className="text-sm font-medium text-foreground shrink-0 ml-2">
                {formatGNF(item.totalPrice)}
              </span>
            </div>
          ))}

          <Separator />

          {/* Price breakdown */}
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Sous-total</span>
              <span>{formatGNF(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Livraison</span>
              <span>{formatGNF(order.deliveryFee)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Service</span>
              <span>{formatGNF(order.serviceFee)}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-xs text-emerald-600 dark:text-emerald-400">
                <span>Réduction</span>
                <span>-{formatGNF(order.discount)}</span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between text-sm font-bold">
              <span>Total</span>
              <span className="text-emerald-600 dark:text-emerald-400">{formatGNF(order.totalAmount)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment & Delivery Info */}
      <Card className="overflow-hidden border-0 shadow-sm">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Paiement</span>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium">{formatPaymentMethod(order.paymentMethod)}</span>
              <Badge className={`text-[9px] h-4 px-1.5 border-0 ${
                order.paymentStatus === "paid" || order.paymentStatus === "completed"
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400"
                  : order.paymentStatus === "refunded"
                    ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400"
                    : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400"
              }`}>
                {formatPaymentStatus(order.paymentStatus)}
              </Badge>
            </div>
          </div>

          <Separator />

          <div className="flex items-start gap-2">
            <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Adresse de livraison</p>
              <p className="text-xs font-medium text-foreground">{order.deliveryAddress}</p>
              <p className="text-[10px] text-muted-foreground">{order.deliveryZone}</p>
            </div>
          </div>

          <Separator />

          <div className="flex items-start gap-2">
            <Store className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs text-muted-foreground">Restaurant</p>
              <p className="text-xs font-medium text-foreground">{order.restaurantName}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Courier info */}
      {courier && (
        <Card className="overflow-hidden border-0 shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-full bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shrink-0 shadow-md">
                <span className="text-white font-bold text-base">
                  {courier.name.charAt(0)}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold text-foreground">{courier.name}</h4>
                <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Bike className="h-3 w-3" />
                  {courier.vehicle} • En livraison
                </p>
              </div>
              <Button
                size="icon"
                className="h-9 w-9 rounded-full bg-emerald-100 hover:bg-emerald-200 dark:bg-emerald-900/40 dark:hover:bg-emerald-900/60 text-emerald-600 dark:text-emerald-400"
                onClick={() => window.open(`tel:${courier.phone}`, "_self")}
              >
                <Phone className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* OTP Code (shown when courier has picked up) */}
      {showOtp && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-4 rounded-xl bg-gradient-to-br from-amber-50 to-amber-100/50 dark:from-amber-900/20 dark:to-amber-800/10 border-2 border-amber-300 dark:border-amber-700"
        >
          <div className="flex items-center gap-2 mb-2">
            <ShieldCheck className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span className="text-xs font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wide">
              Code de confirmation
            </span>
          </div>
          <p className="text-[11px] text-amber-600 dark:text-amber-500 mb-3">
            Donnez ce code au livreur lors de la livraison
          </p>
          <div className="flex items-center gap-2">
            <div className="flex gap-2">
              {["•", "•", "•", "•"].map((dot, i) => (
                <div
                  key={i}
                  className="h-10 w-10 rounded-lg bg-white dark:bg-amber-900/30 border border-amber-300 dark:border-amber-700 flex items-center justify-center text-lg font-bold text-amber-700 dark:text-amber-400"
                >
                  {dot}
                </div>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground ml-1">
              (Visible uniquement par vous et le livreur)
            </p>
          </div>
        </motion.div>
      )}
    </div>
  )
}

/** Confetti delivery animation */
function DeliverySuccessAnimation({ onComplete }: { onComplete: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onComplete, 4000)
    return () => clearTimeout(timer)
  }, [onComplete])

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[70] bg-background/95 backdrop-blur-md flex flex-col items-center justify-center p-6"
    >
      {/* Confetti-like particles */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {Array.from({ length: 30 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: "-10px",
              backgroundColor: ["#10B981", "#F59E0B", "#3B82F6", "#EF4444", "#8B5CF6", "#EC4899"][i % 6],
            }}
            initial={{ y: -20, opacity: 1 }}
            animate={{
              y: window.innerHeight + 50,
              x: (Math.random() - 0.5) * 200,
              opacity: [1, 1, 0],
              rotate: Math.random() * 720,
            }}
            transition={{
              duration: 2 + Math.random() * 2,
              delay: Math.random() * 1.5,
              ease: "easeOut",
            }}
          />
        ))}
      </div>

      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.3 }}
        className="relative z-10 text-center"
      >
        <motion.div
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 20, delay: 0.5 }}
          className="w-24 h-24 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center mx-auto mb-6"
        >
          <PartyPopper className="h-12 w-12 text-emerald-600 dark:text-emerald-400" />
        </motion.div>

        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="text-2xl font-bold text-foreground mb-2"
        >
          Livrée avec succès !
        </motion.h2>

        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="text-sm text-muted-foreground mb-8"
        >
          Bon appétit ! N&apos;hésitez pas à laisser un avis au restaurant.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.1 }}
          className="flex items-center justify-center gap-2"
        >
          <Button
            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white gap-2 px-6"
            onClick={onComplete}
          >
            <Star className="h-4 w-4" />
            Laisser un avis
          </Button>
        </motion.div>
      </motion.div>
    </motion.div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function FoodTrackingView() {
  const {
    goBack,
    setView,
    currentFoodOrder,
    setCurrentFoodOrder,
  } = useAppStore()

  const [order, setOrder] = useState<FoodOrder | null>(currentFoodOrder)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [showSuccessAnimation, setShowSuccessAnimation] = useState(false)
  const [previousStatus, setPreviousStatus] = useState<string | null>(null)
  const [courier, setCourier] = useState<typeof DEMO_COURIER | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Determine if OTP should be visible
  const showOtp = useMemo(() => {
    if (!order) return false
    return ["picked_up", "arriving", "delivered"].includes(order.status)
  }, [order])

  // Determine if courier is assigned
  const courierAssigned = useMemo(() => {
    if (!order) return false
    return ["picked_up", "arriving", "delivered", "courier_assigned"].includes(order.status)
  }, [order])

  // Fetch order data
  const fetchOrder = useCallback(
    async (showLoader = true) => {
      if (!order?.id && !currentFoodOrder?.id) {
        setIsLoading(false)
        return
      }

      const id = order?.id || currentFoodOrder?.id
      if (!id) return

      if (showLoader) setIsLoading(true)
      else setIsRefreshing(true)
      setFetchError(null)

      try {
        const res = await fetch(`/api/mova/food-orders/${encodeURIComponent(id)}`)
        if (!res.ok) throw new Error(`Erreur ${res.status}`)
        const json = await res.json()

        if (json.success && json.data) {
          const data = json.data
          const mappedOrder: FoodOrder = {
            id: data.id,
            status: data.status,
            restaurantName: data.restaurant?.name || data.restaurantName || "",
            restaurantId: data.restaurantId || data.restaurant?.id || "",
            items: (data.orderItems || data.items || []).map((item: Record<string, unknown>) => ({
              name: item.foodItemName || item.name || "",
              quantity: item.quantity || 1,
              totalPrice: item.totalPrice || 0,
            })),
            subtotal: data.subtotal ?? 0,
            deliveryFee: data.deliveryFee ?? 0,
            serviceFee: data.serviceFee ?? 0,
            discount: data.discount ?? 0,
            totalAmount: data.totalAmount ?? 0,
            paymentMethod: data.paymentMethod || "cash",
            paymentStatus: data.paymentStatus || "pending",
            deliveryAddress: data.deliveryAddress || "",
            deliveryZone: data.deliveryZone || "",
            estimatedTime: data.estimatedTime ?? null,
            createdAt: data.createdAt || new Date().toISOString(),
            deliveredAt: data.deliveredAt || null,
            cancelledAt: data.cancelledAt || null,
          }

          setOrder(mappedOrder)
          setCurrentFoodOrder(mappedOrder)

          // Set courier if available
          if (data.courier) {
            setCourier({
              id: data.courier.id,
              name: data.courier.name,
              phone: data.courier.phone,
              avatar: data.courier.avatar,
              vehicle: "Moto",
            })
          }

          // Check for delivery success
          if (data.status === "delivered" && previousStatus !== "delivered") {
            setShowSuccessAnimation(true)
          }
          setPreviousStatus(data.status)
        } else {
          throw new Error(json.error || "Données invalides")
        }
      } catch (err) {
        console.error("Failed to fetch order:", err)
        setFetchError(err instanceof Error ? err.message : "Erreur de chargement")
        // Use current order as fallback
        if (currentFoodOrder) {
          setOrder(currentFoodOrder)
        } else {
          setOrder(DEMO_ORDER)
          // Assign demo courier after some time
          setTimeout(() => setCourier(DEMO_COURIER), 2000)
        }
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    },
    [order?.id, currentFoodOrder, setCurrentFoodOrder, previousStatus]
  )

  // Initial fetch
  useEffect(() => {
    fetchOrder(true)
  }, [])

  // Auto-refresh every 15s
  useEffect(() => {
    if (!order?.id) return
    const isTerminal = TERMINAL_STATUSES.includes(order.status)
    if (isTerminal) return // Don't poll for terminal states

    intervalRef.current = setInterval(() => {
      fetchOrder(false)
    }, 15000)

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [order?.id, order?.status, fetchOrder])

  // Handle cancel order
  const handleCancelOrder = useCallback(async () => {
    if (!order) return

    // Demo: update locally (in production, would PATCH API)
    const updatedOrder = { ...order, status: "cancelled" as const, cancelledAt: new Date().toISOString() }
    setOrder(updatedOrder)
    setCurrentFoodOrder(updatedOrder)
    toast.info("Commande annulée", {
      description: "Votre commande a été annulée avec succès.",
    })
  }, [order, setCurrentFoodOrder])

  // Handle success animation complete
  const handleSuccessComplete = useCallback(() => {
    setShowSuccessAnimation(false)
  }, [])

  // Retry fetch
  const handleRetry = useCallback(() => {
    fetchOrder(false)
  }, [fetchOrder])

  // ─── Loading State ──────────────────────────────────────────────────────────

  if (isLoading && !order) {
    return (
      <div className="min-h-screen bg-background">
        <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b">
          <div className="flex items-center h-14 px-4">
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-5 w-40 ml-3" />
          </div>
        </div>
        <div className="p-4 space-y-4">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <div className="space-y-4 mt-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-start gap-3">
                <Skeleton className="h-7 w-7 rounded-full shrink-0" />
                <div className="flex-1 space-y-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-48" />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 space-y-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <AlertTriangle className="h-12 w-12 text-muted-foreground mb-4" />
        <h2 className="text-lg font-bold text-foreground mb-2">Commande introuvable</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Aucune commande à suivre.
        </p>
        <Button
          variant="outline"
          className="rounded-xl"
          onClick={goBack}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Retour
        </Button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Success Animation Overlay */}
      <AnimatePresence>
        {showSuccessAnimation && (
          <DeliverySuccessAnimation onComplete={handleSuccessComplete} />
        )}
      </AnimatePresence>

      {/* Top Navigation Bar */}
      <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b">
        <div className="flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full h-9 w-9"
              onClick={goBack}
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-foreground truncate">
                Commande #{order.id.slice(-6).toUpperCase()}
              </h2>
              <p className="text-[10px] text-muted-foreground">
                Passée {formatRelativeTime(order.createdAt)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="rounded-full h-9 w-9"
              onClick={handleRetry}
              disabled={isRefreshing}
            >
              <motion.div
                animate={isRefreshing ? { rotate: 360 } : { rotate: 0 }}
                transition={
                  isRefreshing
                    ? { duration: 1, repeat: Infinity, ease: "linear" }
                    : { duration: 0 }
                }
              >
                <RefreshCw className="h-4 w-4" />
              </motion.div>
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-6 pb-32">
        {/* Order Header */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-1"
        >
          <div className="flex items-center gap-2">
            <Store className="h-4 w-4 text-muted-foreground" />
            <h3 className="text-base font-bold text-foreground">{order.restaurantName}</h3>
          </div>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {formatOrderTime(order.createdAt)}
          </p>
          {order.estimatedTime && !TERMINAL_STATUSES.includes(order.status) && (
            <div className="flex items-center gap-2 mt-2">
              <Timer className="h-4 w-4 text-amber-500" />
              <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                Temps estimé : {order.estimatedTime} min
              </span>
            </div>
          )}
        </motion.div>

        {/* Error Banner */}
        {fetchError && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800"
          >
            <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <p className="text-xs text-amber-700 dark:text-amber-300 flex-1">{fetchError}</p>
            <Button variant="ghost" size="sm" className="h-6 text-[10px] shrink-0" onClick={handleRetry}>
              Réessayer
            </Button>
          </motion.div>
        )}

        {/* Progress Stepper */}
        <OrderProgressStepper status={order.status} />

        <Separator />

        {/* Order Details */}
        <OrderDetailsSection order={order} courier={courierAssigned ? courier : null} showOtp={showOtp} />
      </div>

      {/* Floating Action Buttons */}
      <AnimatePresence>
        {!TERMINAL_STATUSES.includes(order.status) && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-0 left-0 right-0 z-50 p-4 pb-6"
          >
            <div className="max-w-lg mx-auto space-y-2">
              {/* Contact buttons */}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1 rounded-xl h-11 text-xs gap-2"
                  onClick={() => window.open(`tel:+224621000001`, "_self")}
                >
                  <Phone className="h-4 w-4 text-emerald-600" />
                  Restaurant
                </Button>
                {courierAssigned && courier && (
                  <Button
                    variant="outline"
                    className="flex-1 rounded-xl h-11 text-xs gap-2"
                    onClick={() => window.open(`tel:${courier.phone}`, "_self")}
                  >
                    <Bike className="h-4 w-4 text-purple-600" />
                    Coursier
                  </Button>
                )}
              </div>

              {/* Secondary actions */}
              <div className="flex gap-2">
                {canCancelOrder(order.status) && (
                  <Button
                    variant="outline"
                    className="flex-1 rounded-xl h-11 text-xs gap-2 border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                    onClick={handleCancelOrder}
                  >
                    <Ban className="h-4 w-4" />
                    Annuler la commande
                  </Button>
                )}

                <Button
                  variant="outline"
                  className="flex-1 rounded-xl h-11 text-xs gap-2"
                  onClick={() => setView("support")}
                >
                  <MessageSquare className="h-4 w-4" />
                  Signaler un problème
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Terminal state: delivered/cancelled floating actions */}
      <AnimatePresence>
        {TERMINAL_STATUSES.includes(order.status) && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-0 left-0 right-0 z-50 p-4 pb-6"
          >
            <div className="max-w-lg mx-auto flex gap-2">
              {order.status === "delivered" && (
                <Button
                  className="flex-1 rounded-xl h-12 bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                  onClick={handleSuccessComplete}
                >
                  <Star className="h-4 w-4" />
                  Laisser un avis
                </Button>
              )}
              <Button
                variant="outline"
                className="flex-1 rounded-xl h-12 text-xs gap-2"
                onClick={() => setView("food")}
              >
                <Store className="h-4 w-4" />
                Commander à nouveau
              </Button>
              <Button
                variant="outline"
                className="rounded-xl h-12 text-xs gap-2"
                onClick={goBack}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
