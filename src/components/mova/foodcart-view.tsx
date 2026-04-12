"use client"

import { useState, useMemo, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { toast } from "sonner"

import { useAppStore, type FoodCartItem, type FoodOrder } from "@/lib/mova/store"

// UI Components
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Separator } from "@/components/ui/separator"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"

// Lucide Icons
import {
  ArrowLeft,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  MapPin,
  Phone,
  CreditCard,
  Wallet,
  Banknote,
  Truck,
  Tag,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Store,
  UtensilsCrossed,
  Loader2,
  X,
  Clock,
  FileText,
  Sparkles,
  ShoppingBag,
  RotateCcw,
  MessageSquare,
} from "lucide-react"

// ─── Constants ────────────────────────────────────────────────────────────────

type PaymentMethod = "cash" | "mobile_money" | "wallet"

const PAYMENT_METHODS: Array<{
  id: PaymentMethod
  label: string
  description: string
  icon: React.ReactNode
}> = [
  {
    id: "cash",
    label: "Cash",
    description: "Payer en espèces à la livraison",
    icon: <Banknote className="h-5 w-5" />,
  },
  {
    id: "mobile_money",
    label: "Mobile Money",
    description: "Orange Money / MTN Mobile Money",
    icon: <Phone className="h-5 w-5" />,
  },
  {
    id: "wallet",
    label: "Wallet MOVA",
    description: "Payer avec votre solde MOVA",
    icon: <Wallet className="h-5 w-5" />,
  },
]

const SERVICE_FEE_RATE = 0.05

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

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Empty cart state */
function EmptyCartState({ onExplore }: { onExplore: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-20 text-center px-6"
    >
      <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-5">
        <ShoppingCart className="h-10 w-10 text-muted-foreground/50" />
      </div>
      <h3 className="text-lg font-bold text-foreground mb-2">Votre panier est vide</h3>
      <p className="text-sm text-muted-foreground max-w-xs mb-6">
        Découvrez les meilleurs restaurants de Conakry et ajoutez vos plats préférés.
      </p>
      <Button
        className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white gap-2 px-6"
        onClick={onExplore}
      >
        <Store className="h-4 w-4" />
        Explorer les restaurants
      </Button>
    </motion.div>
  )
}

/** Single cart item row */
function CartItemRow({
  item,
  onIncrease,
  onDecrease,
  onRemove,
}: {
  item: FoodCartItem
  onIncrease: () => void
  onDecrease: () => void
  onRemove: () => void
}) {
  const lineTotal = item.price * item.quantity

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 12, height: 0 }}
      transition={{ duration: 0.2 }}
      className="flex items-start gap-3 py-4"
    >
      {/* Item visual placeholder */}
      <div className="h-14 w-14 rounded-xl bg-gradient-to-br from-muted to-muted/60 flex items-center justify-center shrink-0">
        <UtensilsCrossed className="h-5 w-5 text-muted-foreground/40" />
      </div>

      {/* Item details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-foreground leading-tight">
              {item.name}
            </h4>
            {/* Customizations summary */}
            {item.customizations && item.customizations.length > 0 && (
              <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                {item.customizations
                  .map((c) => c.options.map((o) => o.name).join(", "))
                  .join(" • ")}
              </p>
            )}
            {/* Notes */}
            {item.notes && (
              <p className="text-[10px] text-muted-foreground mt-0.5 truncate italic">
                Note: {item.notes}
              </p>
            )}
          </div>
          {/* Remove button */}
          <button
            onClick={onRemove}
            className="text-muted-foreground hover:text-red-500 transition-colors p-1 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 shrink-0"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        {/* Price + Quantity controls */}
        <div className="flex items-center justify-between mt-2">
          <span className="text-sm font-bold text-foreground">
            {formatGNF(item.price)}
          </span>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 bg-muted rounded-xl p-0.5">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 rounded-lg hover:bg-background"
                onClick={onDecrease}
              >
                <Minus className="h-3.5 w-3.5" />
              </Button>
              <motion.span
                key={item.quantity}
                initial={{ scale: 1.2 }}
                animate={{ scale: 1 }}
                className="text-sm font-bold min-w-[20px] text-center"
              >
                {item.quantity}
              </motion.span>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 rounded-lg hover:bg-background"
                onClick={onIncrease}
              >
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 min-w-[80px] text-right">
              {formatGNF(lineTotal)}
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

/** Price summary section */
function PriceSummary({
  subtotal,
  deliveryFee,
  serviceFee,
  discount,
  promoCode,
  promoApplied,
  onPromoCodeChange,
  onApplyPromo,
  onRemovePromo,
  isApplyingPromo,
  promoError,
}: {
  subtotal: number
  deliveryFee: number
  serviceFee: number
  discount: number
  promoCode: string
  promoApplied: boolean
  onPromoCodeChange: (code: string) => void
  onApplyPromo: () => void
  onRemovePromo: () => void
  isApplyingPromo: boolean
  promoError: string | null
}) {
  const total = Math.max(0, subtotal + deliveryFee + serviceFee - discount)

  return (
    <div className="space-y-4">
      {/* Price breakdown */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Sous-total</span>
          <span className="font-medium">{formatGNF(subtotal)}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Frais de livraison</span>
          <span className="font-medium">{formatGNF(deliveryFee)}</span>
        </div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Frais de service (5%)</span>
          <span className="font-medium">{formatGNF(serviceFee)}</span>
        </div>

        {/* Discount */}
        {discount > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="flex items-center justify-between text-sm"
          >
            <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
              <Tag className="h-3.5 w-3.5" />
              Réduction
            </span>
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
              -{formatGNF(discount)}
            </span>
          </motion.div>
        )}

        <Separator />

        <div className="flex items-center justify-between">
          <span className="text-base font-bold text-foreground">Total</span>
          <span className="text-lg font-bold text-foreground">{formatGNF(total)}</span>
        </div>
      </div>

      {/* Promo Code Section */}
      {promoApplied ? (
        <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <div>
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                Code promo appliqué
              </p>
              <p className="text-[10px] text-emerald-600 dark:text-emerald-500 uppercase">
                {promoCode}
              </p>
            </div>
          </div>
          <button
            onClick={onRemovePromo}
            className="text-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-300 p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <Label className="text-xs font-semibold text-muted-foreground uppercase tracking-wide flex items-center gap-1">
            <Tag className="h-3 w-3" />
            Code promo
          </Label>
          <div className="flex gap-2">
            <Input
              placeholder="Entrez votre code"
              value={promoCode}
              onChange={(e) => onPromoCodeChange(e.target.value.toUpperCase())}
              className="h-10 rounded-xl text-sm"
            />
            <Button
              variant="outline"
              className="h-10 rounded-xl px-4 text-xs font-medium shrink-0"
              onClick={onApplyPromo}
              disabled={!promoCode.trim() || isApplyingPromo}
            >
              {isApplyingPromo ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Appliquer"
              )}
            </Button>
          </div>
          {promoError && (
            <p className="text-[11px] text-red-500 flex items-center gap-1">
              <AlertCircle className="h-3 w-3" />
              {promoError}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

/** Delivery address section */
function DeliverySection({
  address,
  onAddressChange,
  deliveryNotes,
  onDeliveryNotesChange,
  phone,
  onPhoneChange,
}: {
  address: string
  onAddressChange: (addr: string) => void
  deliveryNotes: string
  onDeliveryNotesChange: (notes: string) => void
  phone: string
  onPhoneChange: (phone: string) => void
}) {
  return (
    <div className="space-y-4">
      <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
        <Truck className="h-4 w-4 text-emerald-600" />
        Adresse de livraison
      </h3>

      {/* Address input */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
          <MapPin className="h-3 w-3" />
          Adresse
        </Label>
        <div className="relative">
          <Input
            placeholder="Ex: Cité des Enseignants, Ratoma"
            value={address}
            onChange={(e) => onAddressChange(e.target.value)}
            className="h-10 rounded-xl text-sm pr-10"
          />
          {address && (
            <button
              onClick={() => onAddressChange("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Phone number */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
          <Phone className="h-3 w-3" />
          Téléphone de livraison
        </Label>
        <Input
          placeholder="+224 6XX XX XX XX"
          value={phone}
          onChange={(e) => onPhoneChange(e.target.value)}
          className="h-10 rounded-xl text-sm"
        />
      </div>

      {/* Delivery notes */}
      <div className="space-y-2">
        <Label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
          <FileText className="h-3 w-3" />
          Notes pour le livreur (optionnel)
        </Label>
        <Textarea
          placeholder="Ex: Porte bleue, 2ème étage, appeler avant livraison..."
          value={deliveryNotes}
          onChange={(e) => onDeliveryNotesChange(e.target.value)}
          className="min-h-[72px] rounded-xl text-sm resize-none"
          maxLength={200}
        />
        <p className="text-[10px] text-muted-foreground text-right">
          {deliveryNotes.length}/200
        </p>
      </div>
    </div>
  )
}

/** Payment method selector */
function PaymentMethodSelector({
  selectedMethod,
  onSelect,
}: {
  selectedMethod: PaymentMethod
  onSelect: (method: PaymentMethod) => void
}) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
        <CreditCard className="h-4 w-4 text-emerald-600" />
        Mode de paiement
      </h3>

      <RadioGroup
        value={selectedMethod}
        onValueChange={(val) => onSelect(val as PaymentMethod)}
        className="space-y-2"
      >
        {PAYMENT_METHODS.map((method) => (
          <motion.div
            key={method.id}
            whileTap={{ scale: 0.98 }}
          >
            <Label
              htmlFor={`payment-${method.id}`}
              className={`flex items-center gap-3 p-3.5 rounded-xl border-2 cursor-pointer transition-all ${
                selectedMethod === method.id
                  ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 shadow-sm"
                  : "border-border bg-card hover:border-emerald-300 dark:hover:border-emerald-700"
              }`}
            >
              <RadioGroupItem
                value={method.id}
                id={`payment-${method.id}`}
                className="sr-only"
              />
              <div
                className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                  selectedMethod === method.id
                    ? "bg-emerald-100 dark:bg-emerald-800/50 text-emerald-600 dark:text-emerald-400"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {method.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-sm font-semibold ${
                  selectedMethod === method.id
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-foreground"
                }`}>
                  {method.label}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {method.description}
                </p>
              </div>
              <div
                className={`h-5 w-5 rounded-full border-2 flex items-center justify-center transition-all ${
                  selectedMethod === method.id
                    ? "border-emerald-500 bg-emerald-500"
                    : "border-muted-foreground/30"
                }`}
              >
                {selectedMethod === method.id && (
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  >
                    <CheckCircle2 className="h-5 w-5 text-white" />
                  </motion.div>
                )}
              </div>
            </Label>
          </motion.div>
        ))}
      </RadioGroup>
    </div>
  )
}

/** Order summary card (final review) */
function OrderReviewCard({
  restaurantName,
  items,
  total,
  address,
  paymentMethod,
}: {
  restaurantName: string
  items: FoodCartItem[]
  total: number
  address: string
  paymentMethod: string
}) {
  return (
    <Card className="border-2 border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-900/10 overflow-hidden">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4" />
          <h4 className="text-xs font-bold uppercase tracking-wide">Récapitulatif</h4>
        </div>
        <Separator />
        <div className="space-y-1.5 text-xs text-muted-foreground">
          <div className="flex justify-between">
            <span>Restaurant</span>
            <span className="text-foreground font-medium">{restaurantName}</span>
          </div>
          <div className="flex justify-between">
            <span>Articles</span>
            <span className="text-foreground font-medium">{items.reduce((s, i) => s + i.quantity, 0)}</span>
          </div>
          <div className="flex justify-between">
            <span>Livraison</span>
            <span className="text-foreground font-medium truncate max-w-[60%] text-right">{address}</span>
          </div>
          <div className="flex justify-between">
            <span>Paiement</span>
            <span className="text-foreground font-medium">{formatPaymentMethod(paymentMethod)}</span>
          </div>
        </div>
        <Separator />
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-foreground">Total à payer</span>
          <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
            {formatGNF(total)}
          </span>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function FoodCartView() {
  const {
    goBack,
    setView,
    user,
    foodCart,
    foodCartRestaurant,
    removeFromFoodCart,
    updateFoodCartItemQuantity,
    clearFoodCart,
    setFoodCartRestaurant,
    promoCode,
    promoApplied,
    promoDiscount,
    setPromoCode,
    setPromoApplied,
    setPromoDiscount,
    clearPromo,
    setCurrentFoodOrder,
  } = useAppStore()

  // Form state
  const [deliveryAddress, setDeliveryAddress] = useState("")
  const [deliveryNotes, setDeliveryNotes] = useState("")
  const [deliveryPhone, setDeliveryPhone] = useState(user?.phone || "+224 6XX XX XX XX")
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash")
  const [localPromoCode, setLocalPromoCode] = useState(promoCode || "")
  const [isApplyingPromo, setIsApplyingPromo] = useState(false)
  const [promoError, setPromoError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showConfirmOrder, setShowConfirmOrder] = useState(false)

  // Computed values
  const subtotal = useMemo(
    () => foodCart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [foodCart]
  )

  const deliveryFee = foodCartRestaurant?.deliveryFee || 0
  const serviceFee = Math.round(subtotal * SERVICE_FEE_RATE)
  const discount = promoApplied ? promoDiscount : 0
  const total = Math.max(0, subtotal + deliveryFee + serviceFee - discount)

  const totalItemCount = useMemo(
    () => foodCart.reduce((sum, item) => sum + item.quantity, 0),
    [foodCart]
  )

  const canPlaceOrder = useMemo(
    () => foodCart.length > 0 && deliveryAddress.trim().length > 0 && !isSubmitting,
    [foodCart, deliveryAddress, isSubmitting]
  )

  // Handlers
  const handleIncreaseQuantity = useCallback(
    (itemId: string, currentQty: number) => {
      updateFoodCartItemQuantity(itemId, currentQty + 1)
    },
    [updateFoodCartItemQuantity]
  )

  const handleDecreaseQuantity = useCallback(
    (itemId: string, currentQty: number) => {
      if (currentQty <= 1) {
        removeFromFoodCart(itemId)
      } else {
        updateFoodCartItemQuantity(itemId, currentQty - 1)
      }
    },
    [updateFoodCartItemQuantity, removeFromFoodCart]
  )

  const handleRemoveItem = useCallback(
    (itemId: string) => {
      removeFromFoodCart(itemId)
      toast.success("Article retiré du panier")
    },
    [removeFromFoodCart]
  )

  const handleApplyPromo = useCallback(async () => {
    if (!localPromoCode.trim()) return
    setIsApplyingPromo(true)
    setPromoError(null)

    // Simulate promo code validation
    await new Promise((resolve) => setTimeout(resolve, 800))

    // Demo: accept codes starting with "MOVA" with 15% discount
    if (localPromoCode.startsWith("MOVA") || localPromoCode === "BIENVENUE") {
      const calcDiscount = Math.round(subtotal * 0.15)
      setPromoCode(localPromoCode)
      setPromoApplied(true)
      setPromoDiscount(calcDiscount)
      toast.success(`Code promo appliqué ! -${formatGNF(calcDiscount)}`, {
        description: "Réduction de 15% sur votre commande",
      })
    } else if (localPromoCode === "LIVRAISON") {
      setPromoCode(localPromoCode)
      setPromoApplied(true)
      setPromoDiscount(deliveryFee)
      toast.success("Livraison offerte !", {
        description: `-${formatGNF(deliveryFee)} de réduction`,
      })
    } else {
      setPromoError("Code promo invalide ou expiré")
    }

    setIsApplyingPromo(false)
  }, [localPromoCode, subtotal, deliveryFee, setPromoCode, setPromoApplied, setPromoDiscount])

  const handleRemovePromo = useCallback(() => {
    clearPromo()
    setLocalPromoCode("")
    setPromoError(null)
    toast.info("Code promo retiré")
  }, [clearPromo])

  const handleSubmitOrder = useCallback(async () => {
    if (!canPlaceOrder || !foodCartRestaurant) return

    setShowConfirmOrder(false)
    setIsSubmitting(true)

    try {
      const payload = {
        restaurantId: foodCartRestaurant.id,
        items: foodCart.map((item) => ({
          foodItemId: item.foodItemId,
          quantity: item.quantity,
          customizations: item.customizations || undefined,
          notes: item.notes || undefined,
        })),
        deliveryAddress: deliveryAddress.trim(),
        deliveryZone: foodCartRestaurant.zone,
        deliveryPhone: deliveryPhone.trim(),
        deliveryName: user?.name || "Client MOVA",
        deliveryNotes: deliveryNotes.trim() || undefined,
        paymentMethod,
        promoCode: promoApplied ? localPromoCode : undefined,
        deliveryLat: 9.5092, // Default Conakry center
        deliveryLng: -13.7122,
      }

      const res = await fetch("/api/mova/food-orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const json = await res.json()

      if (!res.ok || !json.success) {
        throw new Error(json.error || "Erreur lors de la commande")
      }

      // Map API response to FoodOrder type
      const order: FoodOrder = {
        id: json.data.id,
        status: json.data.status || "order_placed",
        restaurantName: foodCartRestaurant.name,
        restaurantId: foodCartRestaurant.id,
        items: foodCart.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          totalPrice: item.price * item.quantity,
        })),
        subtotal: json.data.subtotal ?? subtotal,
        deliveryFee: json.data.deliveryFee ?? deliveryFee,
        serviceFee: json.data.serviceFee ?? serviceFee,
        discount: json.data.discount ?? discount,
        totalAmount: json.data.totalAmount ?? total,
        paymentMethod: paymentMethod,
        paymentStatus: json.data.paymentStatus || "pending",
        deliveryAddress: deliveryAddress.trim(),
        deliveryZone: foodCartRestaurant.zone,
        estimatedTime: json.data.estimatedTime ?? foodCartRestaurant.preparationTime + 25,
        createdAt: json.data.createdAt || new Date().toISOString(),
        deliveredAt: null,
        cancelledAt: null,
      }

      clearFoodCart()
      setCurrentFoodOrder(order)

      toast.success("Commande passée avec succès !", {
        description: `Commande #${order.id.slice(-6).toUpperCase()} • ${formatGNF(order.totalAmount)}`,
        duration: 4000,
      })

      setView("foodtracking")
    } catch (err) {
      console.error("Order submission failed:", err)
      toast.error("Erreur de commande", {
        description: err instanceof Error ? err.message : "Impossible de passer la commande. Veuillez réessayer.",
        duration: 5000,
      })
    } finally {
      setIsSubmitting(false)
    }
  }, [
    canPlaceOrder,
    foodCartRestaurant,
    foodCart,
    deliveryAddress,
    deliveryPhone,
    deliveryNotes,
    paymentMethod,
    promoApplied,
    localPromoCode,
    subtotal,
    deliveryFee,
    serviceFee,
    discount,
    total,
    user,
    clearFoodCart,
    setCurrentFoodOrder,
    setView,
  ])

  const handleExploreRestaurants = useCallback(() => {
    setView("food")
  }, [setView])

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-background">
      {/* Top Navigation Bar */}
      <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b">
        <div className="flex items-center h-14 px-4">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full h-9 w-9 mr-2"
            onClick={goBack}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-emerald-600" />
            Mon panier
          </h2>
          {foodCart.length > 0 && (
            <Badge className="ml-2 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 border-0 text-[10px]">
              {totalItemCount} article{totalItemCount > 1 ? "s" : ""}
            </Badge>
          )}
        </div>
      </div>

      {/* Empty Cart */}
      {foodCart.length === 0 ? (
        <EmptyCartState onExplore={handleExploreRestaurants} />
      ) : (
        <div className="pb-32 space-y-4">
          {/* Restaurant header */}
          {foodCartRestaurant && (
            <div className="px-4 pt-4">
              <Card className="overflow-hidden border-0 shadow-sm">
                <CardContent className="p-3">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shrink-0 shadow-md">
                      <span className="text-white font-bold text-lg">
                        {foodCartRestaurant.name.charAt(0)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-sm font-bold text-foreground truncate">
                        {foodCartRestaurant.name}
                      </h3>
                      <p className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                        <Clock className="h-3 w-3" />
                        {foodCartRestaurant.preparationTime}-{foodCartRestaurant.preparationTime + 15} min
                        <span className="mx-1">•</span>
                        <MapPin className="h-3 w-3" />
                        {foodCartRestaurant.zone}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-xs text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg shrink-0"
                      onClick={() => {
                        clearFoodCart()
                        toast.info("Panier vidé")
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5 mr-1" />
                      Tout supprimer
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Cart Items */}
          <div className="px-4">
            <Card className="overflow-hidden">
              <CardContent className="p-4">
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1.5">
                  <ShoppingBag className="h-3.5 w-3.5" />
                  Articles ({totalItemCount})
                </h3>
                <AnimatePresence>
                  {foodCart.map((item) => (
                    <CartItemRow
                      key={item.foodItemId}
                      item={item}
                      onIncrease={() => handleIncreaseQuantity(item.foodItemId, item.quantity)}
                      onDecrease={() => handleDecreaseQuantity(item.foodItemId, item.quantity)}
                      onRemove={() => handleRemoveItem(item.foodItemId)}
                    />
                  ))}
                </AnimatePresence>
              </CardContent>
            </Card>
          </div>

          {/* Price Summary */}
          <div className="px-4">
            <Card className="overflow-hidden">
              <CardContent className="p-4">
                <PriceSummary
                  subtotal={subtotal}
                  deliveryFee={deliveryFee}
                  serviceFee={serviceFee}
                  discount={discount}
                  promoCode={localPromoCode}
                  promoApplied={promoApplied}
                  onPromoCodeChange={setLocalPromoCode}
                  onApplyPromo={handleApplyPromo}
                  onRemovePromo={handleRemovePromo}
                  isApplyingPromo={isApplyingPromo}
                  promoError={promoError}
                />
              </CardContent>
            </Card>
          </div>

          {/* Delivery Address */}
          <div className="px-4">
            <Card className="overflow-hidden">
              <CardContent className="p-4">
                <DeliverySection
                  address={deliveryAddress}
                  onAddressChange={setDeliveryAddress}
                  deliveryNotes={deliveryNotes}
                  onDeliveryNotesChange={setDeliveryNotes}
                  phone={deliveryPhone}
                  onPhoneChange={setDeliveryPhone}
                />
              </CardContent>
            </Card>
          </div>

          {/* Payment Method */}
          <div className="px-4">
            <Card className="overflow-hidden">
              <CardContent className="p-4">
                <PaymentMethodSelector
                  selectedMethod={paymentMethod}
                  onSelect={setPaymentMethod}
                />
              </CardContent>
            </Card>
          </div>

          {/* Address warning */}
          {!deliveryAddress.trim() && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mx-4 flex items-center gap-2 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800"
            >
              <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <p className="text-xs text-amber-700 dark:text-amber-300">
                Veuillez renseigner votre adresse de livraison pour continuer.
              </p>
            </motion.div>
          )}
        </div>
      )}

      {/* Floating Order Button */}
      <AnimatePresence>
        {foodCart.length > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-0 left-0 right-0 z-50 p-4 pb-6"
          >
            <div className="max-w-lg mx-auto space-y-2">
              {/* Review card when ready */}
              {canPlaceOrder && (
                <OrderReviewCard
                  restaurantName={foodCartRestaurant?.name || ""}
                  items={foodCart}
                  total={total}
                  address={deliveryAddress}
                  paymentMethod={paymentMethod}
                />
              )}

              <Button
                className="w-full h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 text-sm font-bold disabled:opacity-50 disabled:shadow-none"
                disabled={!canPlaceOrder}
                onClick={() => setShowConfirmOrder(true)}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Traitement en cours...
                  </>
                ) : (
                  <>
                    Passer la commande
                    <span className="text-white/80">• {formatGNF(total)}</span>
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Confirm Order Dialog */}
      {showConfirmOrder && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center"
          onClick={() => setShowConfirmOrder(false)}
        >
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: "spring", damping: 25 }}
            className="bg-background w-full max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">Confirmer la commande</h3>
              <button onClick={() => setShowConfirmOrder(false)}>
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sm">
                <Store className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-foreground font-medium">{foodCartRestaurant?.name}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-foreground">{deliveryAddress}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <CreditCard className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-foreground">{formatPaymentMethod(paymentMethod)}</span>
              </div>
            </div>

            <Separator />

            <div className="flex items-center justify-between">
              <span className="text-base font-bold">Total</span>
              <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                {formatGNF(total)}
              </span>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 rounded-xl h-12"
                onClick={() => setShowConfirmOrder(false)}
              >
                Modifier
              </Button>
              <Button
                className="flex-1 rounded-xl h-12 bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                onClick={handleSubmitOrder}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Commande...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Confirmer
                  </>
                )}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </div>
  )
}
