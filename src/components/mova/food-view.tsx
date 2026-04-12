"use client"

import { useState, useEffect, useRef, useCallback, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { toast } from "sonner"

import { useAppStore, type FoodRestaurant, type FoodOrder } from "@/lib/mova/store"

// UI Components
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"

// Lucide Icons
import {
  ArrowLeft,
  Search,
  ShoppingCart,
  Clock,
  Star,
  MapPin,
  Bike,
  X,
  RefreshCw,
  Loader2,
  UtensilsCrossed,
  ChefHat,
  Pizza,
  Soup,
  Drumstick,
  Flame,
  Leaf,
  Globe,
  ClipboardList,
  Package,
  AlertCircle,
  ChevronRight,
  Filter,
  Sparkles,
  Timer,
  Truck,
  CheckCircle2,
  XCircle,
  CalendarDays,
} from "lucide-react"

// ─── Types ────────────────────────────────────────────────────────────────────

type TabId = "explore" | "orders" | "search"

interface RestaurantCardData {
  id: string
  name: string
  description: string | null
  cuisine: string
  logo: string | null
  coverImage: string | null
  address: string
  zone: string
  phone: string
  rating: number
  ratingCount: number
  isOpen: boolean
  openingHours: Record<string, string> | null
  deliveryFee: number
  minOrderAmount: number
  preparationTime: number
  categories?: Array<{ id: string; name: string }>
  _count?: { orders: number }
}

interface FoodOrderCardData {
  id: string
  status: string
  restaurantName: string
  restaurantId: string
  restaurant?: { id: string; name: string; logo: string | null; phone: string; address: string } | null
  items: Array<{ name: string; quantity: number; totalPrice: number; foodItemId?: string; foodItemName?: string }>
  subtotal: number
  deliveryFee: number
  serviceFee: number
  discount: number
  totalAmount: number
  paymentMethod: string
  paymentStatus: string
  deliveryAddress: string
  deliveryZone: string
  estimatedTime: number | null
  createdAt: string
  deliveredAt: string | null
  cancelledAt: string | null
}

// ─── Constants ────────────────────────────────────────────────────────────────

const CUISINE_FILTERS = [
  { id: "all", label: "Tous", emoji: "🍽️" },
  { id: "guineenne", label: "Guinéenne", emoji: "🇬🇳" },
  { id: "fast-food", label: "Fast-food", emoji: "🍔" },
  { id: "libanaise", label: "Libanaise", emoji: "🥙" },
  { id: "chinoise", label: "Chinoise", emoji: "🥡" },
  { id: "africaine", label: "Africaine", emoji: "🌍" },
  { id: "djembe", label: "Djembé", emoji: "🥘" },
  { id: "pizza", label: "Pizza", emoji: "🍕" },
]

const CUISINE_GRADIENTS: Record<string, { gradient: string; darkGradient: string; icon: React.ReactNode }> = {
  guineenne: {
    gradient: "from-amber-400 via-orange-400 to-red-400",
    darkGradient: "dark:from-amber-700 dark:via-orange-700 dark:to-red-700",
    icon: <Drumstick className="h-12 w-12" />,
  },
  "fast-food": {
    gradient: "from-yellow-400 via-orange-400 to-red-500",
    darkGradient: "dark:from-yellow-700 dark:via-orange-700 dark:to-red-800",
    icon: <Flame className="h-12 w-12" />,
  },
  libanaise: {
    gradient: "from-emerald-400 via-teal-400 to-cyan-400",
    darkGradient: "dark:from-emerald-700 dark:via-teal-700 dark:to-cyan-700",
    icon: <Leaf className="h-12 w-12" />,
  },
  chinoise: {
    gradient: "from-red-400 via-pink-400 to-orange-400",
    darkGradient: "dark:from-red-700 dark:via-pink-700 dark:to-orange-700",
    icon: <Soup className="h-12 w-12" />,
  },
  africaine: {
    gradient: "from-amber-500 via-yellow-500 to-green-500",
    darkGradient: "dark:from-amber-800 dark:via-yellow-800 dark:to-green-800",
    icon: <Globe className="h-12 w-12" />,
  },
  djembe: {
    gradient: "from-purple-400 via-pink-400 to-rose-400",
    darkGradient: "dark:from-purple-700 dark:via-pink-700 dark:to-rose-700",
    icon: <UtensilsCrossed className="h-12 w-12" />,
  },
  pizza: {
    gradient: "from-orange-400 via-red-400 to-yellow-400",
    darkGradient: "dark:from-orange-700 dark:via-red-700 dark:to-yellow-700",
    icon: <Pizza className="h-12 w-12" />,
  },
}

const DEFAULT_CUISINE_GRADIENT = {
  gradient: "from-emerald-400 via-teal-400 to-cyan-400",
  darkGradient: "dark:from-emerald-700 dark:via-teal-700 dark:to-cyan-700",
  icon: <ChefHat className="h-12 w-12" />,
}

const ORDER_STATUS_CONFIG: Record<string, { label: string; color: string; bgColor: string; darkBgColor: string; icon: React.ReactNode }> = {
  order_placed: {
    label: "Commande passée",
    color: "text-yellow-700",
    bgColor: "bg-yellow-100",
    darkBgColor: "dark:bg-yellow-900/40",
    icon: <ClipboardList className="h-3.5 w-3.5" />,
  },
  merchant_accepted: {
    label: "Acceptée",
    color: "text-blue-700",
    bgColor: "bg-blue-100",
    darkBgColor: "dark:bg-blue-900/40",
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
  },
  preparing: {
    label: "En préparation",
    color: "text-orange-700",
    bgColor: "bg-orange-100",
    darkBgColor: "dark:bg-orange-900/40",
    icon: <ChefHat className="h-3.5 w-3.5" />,
  },
  ready_for_pickup: {
    label: "Prête",
    color: "text-purple-700",
    bgColor: "bg-purple-100",
    darkBgColor: "dark:bg-purple-900/40",
    icon: <Package className="h-3.5 w-3.5" />,
  },
  in_transit: {
    label: "En livraison",
    color: "text-cyan-700",
    bgColor: "bg-cyan-100",
    darkBgColor: "dark:bg-cyan-900/40",
    icon: <Bike className="h-3.5 w-3.5" />,
  },
  delivered: {
    label: "Livrée",
    color: "text-emerald-700",
    bgColor: "bg-emerald-100",
    darkBgColor: "dark:bg-emerald-900/40",
    icon: <CheckCircle2 className="h-3.5 w-3.5" />,
  },
  cancelled: {
    label: "Annulée",
    color: "text-red-700",
    bgColor: "bg-red-100",
    darkBgColor: "dark:bg-red-900/40",
    icon: <XCircle className="h-3.5 w-3.5" />,
  },
}

const DEFAULT_ORDER_STATUS = {
  label: "Inconnu",
  color: "text-gray-700",
  bgColor: "bg-gray-100",
  darkBgColor: "dark:bg-gray-900/40",
  icon: <AlertCircle className="h-3.5 w-3.5" />,
}

// ─── Demo / Fallback Data ────────────────────────────────────────────────────

const DEMO_RESTAURANTS: RestaurantCardData[] = [
  {
    id: "resto-demo-001",
    name: "Le Baobab Gourmand",
    description: "Cuisine traditionnelle guinéenne avec des produits frais du marché",
    cuisine: "guineenne",
    logo: null,
    coverImage: null,
    address: "Corniche Nord, Kaloum",
    zone: "Kaloum",
    phone: "+224621000001",
    rating: 4.7,
    ratingCount: 328,
    isOpen: true,
    openingHours: null,
    deliveryFee: 3000,
    minOrderAmount: 10000,
    preparationTime: 25,
    categories: [{ id: "cat-1", name: "Plats principaux" }, { id: "cat-2", name: "Accompagnements" }],
    _count: { orders: 1247 },
  },
  {
    id: "resto-demo-002",
    name: "Quick Burger Conakry",
    description: "Burgers, frites et milkshakes — le goût américain à Conakry",
    cuisine: "fast-food",
    logo: null,
    coverImage: null,
    address: "Carrefour Boulbinet, Dixinn",
    zone: "Dixinn",
    phone: "+224621000002",
    rating: 4.3,
    ratingCount: 856,
    isOpen: true,
    openingHours: null,
    deliveryFee: 2000,
    minOrderAmount: 5000,
    preparationTime: 15,
    categories: [{ id: "cat-3", name: "Burgers" }, { id: "cat-4", name: "Boissons" }],
    _count: { orders: 3421 },
  },
  {
    id: "resto-demo-003",
    name: "Al-Salam Libanais",
    description: "Mezze, grillades et shawarma authentiques",
    cuisine: "libanaise",
    logo: null,
    coverImage: null,
    address: "Almamya, Ratoma",
    zone: "Ratoma",
    phone: "+224621000003",
    rating: 4.6,
    ratingCount: 412,
    isOpen: true,
    openingHours: null,
    deliveryFee: 3500,
    minOrderAmount: 15000,
    preparationTime: 30,
    categories: [{ id: "cat-5", name: "Grillades" }, { id: "cat-6", name: "Mezze" }],
    _count: { orders: 983 },
  },
  {
    id: "resto-demo-004",
    name: "Le Dragon d'Or",
    description: "Authentique cuisine chinoise avec des nouilles faites maison",
    cuisine: "chinoise",
    logo: null,
    coverImage: null,
    address: "Kipé, Ratoma",
    zone: "Ratoma",
    phone: "+224621000004",
    rating: 4.4,
    ratingCount: 267,
    isOpen: false,
    openingHours: null,
    deliveryFee: 4000,
    minOrderAmount: 12000,
    preparationTime: 20,
    categories: [{ id: "cat-7", name: "Nouilles" }, { id: "cat-8", name: "Riz" }],
    _count: { orders: 654 },
  },
  {
    id: "resto-demo-005",
    name: "Saveurs d'Afrique",
    description: "Un voyage culinaire à travers le continent africain",
    cuisine: "africaine",
    logo: null,
    coverImage: null,
    address: "Cosa, Matam",
    zone: "Matam",
    phone: "+224621000005",
    rating: 4.5,
    ratingCount: 189,
    isOpen: true,
    openingHours: null,
    deliveryFee: 2500,
    minOrderAmount: 8000,
    preparationTime: 35,
    categories: [{ id: "cat-9", name: "Plats du jour" }],
    _count: { orders: 432 },
  },
  {
    id: "resto-demo-006",
    name: "Djembé Grill",
    description: "Brochettes et grillades autour du feu de bois",
    cuisine: "djembe",
    logo: null,
    coverImage: null,
    address: "Belle Vue, Matoto",
    zone: "Matoto",
    phone: "+224621000006",
    rating: 4.8,
    ratingCount: 534,
    isOpen: true,
    openingHours: null,
    deliveryFee: 2000,
    minOrderAmount: 5000,
    preparationTime: 20,
    categories: [{ id: "cat-10", name: "Brochettes" }, { id: "cat-11", name: "Boissons" }],
    _count: { orders: 2156 },
  },
  {
    id: "resto-demo-007",
    name: "Pizza Express GN",
    description: "Pizza artisanale livrée en 30 minutes ou remboursée",
    cuisine: "pizza",
    logo: null,
    coverImage: null,
    address: "Kipé Plage, Ratoma",
    zone: "Ratoma",
    phone: "+224621000007",
    rating: 4.2,
    ratingCount: 923,
    isOpen: true,
    openingHours: null,
    deliveryFee: 2500,
    minOrderAmount: 15000,
    preparationTime: 25,
    categories: [{ id: "cat-12", name: "Pizzas" }, { id: "cat-13", name: "Pâtes" }],
    _count: { orders: 4567 },
  },
  {
    id: "resto-demo-008",
    name: "Chez Maman Aminata",
    description: "La meilleure cuisine guinéenne de Conakry depuis 1998",
    cuisine: "guineenne",
    logo: null,
    coverImage: null,
    address: "Madina, Matoto",
    zone: "Matoto",
    phone: "+224621000008",
    rating: 4.9,
    ratingCount: 1205,
    isOpen: true,
    openingHours: null,
    deliveryFee: 1500,
    minOrderAmount: 5000,
    preparationTime: 30,
    categories: [{ id: "cat-14", name: "Tô" }, { id: "cat-15", name: "Sauce" }],
    _count: { orders: 5678 },
  },
  {
    id: "resto-demo-009",
    name: "Burger King Kaloum",
    description: "Le roi des burgers à Conakry",
    cuisine: "fast-food",
    logo: null,
    coverImage: null,
    address: "Sandervalia, Kaloum",
    zone: "Kaloum",
    phone: "+224621000009",
    rating: 4.1,
    ratingCount: 1442,
    isOpen: false,
    openingHours: null,
    deliveryFee: 2000,
    minOrderAmount: 7000,
    preparationTime: 12,
    categories: [{ id: "cat-16", name: "Menu" }],
    _count: { orders: 7890 },
  },
  {
    id: "resto-demo-010",
    name: "Le Jardin Secret",
    description: "Cuisine africaine revisitée dans un cadre unique",
    cuisine: "africaine",
    logo: null,
    coverImage: null,
    address: "Koloma, Dixinn",
    zone: "Dixinn",
    phone: "+224621000010",
    rating: 4.6,
    ratingCount: 298,
    isOpen: true,
    openingHours: null,
    deliveryFee: 3000,
    minOrderAmount: 10000,
    preparationTime: 40,
    categories: [{ id: "cat-17", name: "Entrées" }, { id: "cat-18", name: "Plats" }],
    _count: { orders: 567 },
  },
]

const DEMO_FOOD_ORDERS: FoodOrderCardData[] = [
  {
    id: "order-demo-001",
    status: "delivered",
    restaurantName: "Le Baobab Gourmand",
    restaurantId: "resto-demo-001",
    items: [
      { name: "Riz gras au poulet fumé", quantity: 2, totalPrice: 18000 },
      { name: "Jus de bissap", quantity: 2, totalPrice: 4000 },
    ],
    subtotal: 18000,
    deliveryFee: 3000,
    serviceFee: 900,
    discount: 0,
    totalAmount: 21900,
    paymentMethod: "mobile_money",
    paymentStatus: "paid",
    deliveryAddress: "Cité des Enseignants, Ratoma",
    deliveryZone: "Ratoma",
    estimatedTime: 50,
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
    deliveredAt: new Date(Date.now() - 2 * 86400000 + 45 * 60000).toISOString(),
    cancelledAt: null,
  },
  {
    id: "order-demo-002",
    status: "preparing",
    restaurantName: "Al-Salam Libanais",
    restaurantId: "resto-demo-003",
    items: [
      { name: "Shawarma poulet", quantity: 1, totalPrice: 12000 },
      { name: "Falafel (x6)", quantity: 1, totalPrice: 8000 },
      { name: "Hummus", quantity: 1, totalPrice: 5000 },
    ],
    subtotal: 25000,
    deliveryFee: 3500,
    serviceFee: 1250,
    discount: 2000,
    totalAmount: 27750,
    paymentMethod: "cash",
    paymentStatus: "pending",
    deliveryAddress: "Kipé Plage, Ratoma",
    deliveryZone: "Ratoma",
    estimatedTime: 55,
    createdAt: new Date(Date.now() - 15 * 60000).toISOString(),
    deliveredAt: null,
    cancelledAt: null,
  },
  {
    id: "order-demo-003",
    status: "in_transit",
    restaurantName: "Djembé Grill",
    restaurantId: "resto-demo-006",
    items: [
      { name: "Brochette poulet (x4)", quantity: 1, totalPrice: 15000 },
      { name: "Attiéké", quantity: 2, totalPrice: 6000 },
    ],
    subtotal: 21000,
    deliveryFee: 2000,
    serviceFee: 1050,
    discount: 0,
    totalAmount: 24050,
    paymentMethod: "mobile_money",
    paymentStatus: "paid",
    deliveryAddress: "Madina, Matoto",
    deliveryZone: "Matoto",
    estimatedTime: 40,
    createdAt: new Date(Date.now() - 25 * 60000).toISOString(),
    deliveredAt: null,
    cancelledAt: null,
  },
  {
    id: "order-demo-004",
    status: "cancelled",
    restaurantName: "Quick Burger Conakry",
    restaurantId: "resto-demo-002",
    items: [
      { name: "Double cheeseburger menu", quantity: 2, totalPrice: 20000 },
    ],
    subtotal: 20000,
    deliveryFee: 2000,
    serviceFee: 1000,
    discount: 0,
    totalAmount: 23000,
    paymentMethod: "wallet",
    paymentStatus: "refunded",
    deliveryAddress: "Carrefour Boulbinet, Dixinn",
    deliveryZone: "Dixinn",
    estimatedTime: 30,
    createdAt: new Date(Date.now() - 3 * 86400000).toISOString(),
    deliveredAt: null,
    cancelledAt: new Date(Date.now() - 3 * 86400000 + 10 * 60000).toISOString(),
  },
  {
    id: "order-demo-005",
    status: "order_placed",
    restaurantName: "Pizza Express GN",
    restaurantId: "resto-demo-007",
    items: [
      { name: "Pizza Margherita", quantity: 1, totalPrice: 18000 },
      { name: "Pizza Quatre Fromages", quantity: 1, totalPrice: 22000 },
    ],
    subtotal: 40000,
    deliveryFee: 2500,
    serviceFee: 2000,
    discount: 5000,
    totalAmount: 39500,
    paymentMethod: "mobile_money",
    paymentStatus: "pending",
    deliveryAddress: "Almamya, Ratoma",
    deliveryZone: "Ratoma",
    estimatedTime: 45,
    createdAt: new Date(Date.now() - 3 * 60000).toISOString(),
    deliveredAt: null,
    cancelledAt: null,
  },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatGNF(amount: number): string {
  return new Intl.NumberFormat("fr-GN").format(amount) + " GNF"
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  const diffH = Math.floor(diffMs / 3600000)
  const diffD = Math.floor(diffMs / 86400000)

  if (diffMin < 1) return "À l'instant"
  if (diffMin < 60) return `il y a ${diffMin} min`
  if (diffH < 24) return `il y a ${diffH}h`
  if (diffD < 7) return `il y a ${diffD}j`
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })
}

function formatDateFull(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function getCuisineGradient(cuisine: string) {
  const normalized = cuisine.toLowerCase().replace(/[^a-z]/g, "")
  for (const [key, value] of Object.entries(CUISINE_GRADIENTS)) {
    if (normalized.includes(key.replace(/[^a-z]/g, ""))) return value
  }
  return DEFAULT_CUISINE_GRADIENT
}

function getCuisineLabel(cuisine: string): string {
  const match = CUISINE_FILTERS.find(
    (c) => cuisine.toLowerCase().includes(c.id.replace(/-/g, ""))
  )
  return match ? match.label : cuisine.charAt(0).toUpperCase() + cuisine.slice(1)
}

function getOrderStatusConfig(status: string) {
  return ORDER_STATUS_CONFIG[status] || DEFAULT_ORDER_STATUS
}

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Cuisine-themed cover image placeholder for restaurant cards */
function RestaurantCoverPlaceholder({
  cuisine,
  isOpen,
  className = "",
}: {
  cuisine: string
  isOpen: boolean
  className?: string
}) {
  const config = getCuisineGradient(cuisine)

  return (
    <div
      className={`relative bg-gradient-to-br ${config.gradient} ${config.darkGradient} flex items-center justify-center overflow-hidden ${className}`}
    >
      {/* Decorative circles pattern */}
      <svg
        className="absolute inset-0 w-full h-full opacity-10 pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id={`circles-${cuisine}`}
            x="0"
            y="0"
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="4" cy="4" r="2.5" fill="currentColor" />
          </pattern>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill={`url(#circles-${cuisine})`}
          className="text-white"
        />
      </svg>
      {/* Diagonal lines overlay */}
      <svg
        className="absolute inset-0 w-full h-full opacity-5 pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id={`lines-${cuisine}`}
            x="0"
            y="0"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(45)"
          >
            <line
              x1="0"
              y1="0"
              x2="0"
              y2="24"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </pattern>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill={`url(#lines-${cuisine})`}
          className="text-white"
        />
      </svg>
      {/* Icon */}
      <div className="text-white/50 relative z-10">{config.icon}</div>
      {/* Closed overlay */}
      {!isOpen && (
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-20">
          <span className="text-white text-xs font-bold uppercase tracking-wider bg-black/50 px-3 py-1 rounded-full">
            Fermé
          </span>
        </div>
      )}
    </div>
  )
}

/** Rating stars component */
function RatingBadge({ rating, count }: { rating: number; count?: number }) {
  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center gap-0.5 bg-white/90 dark:bg-gray-800/90 rounded-md px-1.5 py-0.5 shadow-sm">
        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
        <span className="text-xs font-bold text-amber-700 dark:text-amber-400">
          {rating.toFixed(1)}
        </span>
      </div>
      {count !== undefined && (
        <span className="text-[10px] text-muted-foreground">
          ({count})
        </span>
      )}
    </div>
  )
}

/** Single restaurant card */
function RestaurantCard({
  restaurant,
  onClick,
}: {
  restaurant: RestaurantCardData
  onClick: () => void
}) {
  const itemsSummary = useMemo(() => {
    const total = restaurant._count?.orders || 0
    if (total >= 1000) return `${(total / 1000).toFixed(1)}k`
    return String(total)
  }, [restaurant._count?.orders])

  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
    >
      <Card
        className="overflow-hidden cursor-pointer hover:shadow-lg transition-shadow duration-200 border-0 shadow-sm group"
        onClick={onClick}
      >
        {/* Cover Image Placeholder */}
        <RestaurantCoverPlaceholder
          cuisine={restaurant.cuisine}
          isOpen={restaurant.isOpen}
          className="h-28 w-full"
        />

        <CardContent className="p-3 space-y-2">
          {/* Name & Cuisine badge */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-foreground truncate group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                {restaurant.name}
              </h3>
              <Badge
                variant="secondary"
                className="mt-1 text-[10px] h-5 px-1.5 font-medium"
              >
                {getCuisineLabel(restaurant.cuisine)}
              </Badge>
            </div>
            {/* Open/Closed badge */}
            <Badge
              className={`text-[10px] h-5 font-bold border-0 shrink-0 ${
                restaurant.isOpen
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400"
                  : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400"
              }`}
            >
              {restaurant.isOpen ? "Ouvert" : "Fermé"}
            </Badge>
          </div>

          {/* Rating */}
          <RatingBadge rating={restaurant.rating} count={restaurant.ratingCount} />

          {/* Delivery info row */}
          <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {restaurant.preparationTime}-{restaurant.preparationTime + 15} min
            </span>
            <span className="flex items-center gap-1">
              <Bike className="h-3 w-3" />
              {formatGNF(restaurant.deliveryFee)}
            </span>
          </div>

          {/* Address & order count */}
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground truncate max-w-[70%]">
              <MapPin className="h-3 w-3 shrink-0" />
              {restaurant.address}
            </span>
            {restaurant._count && restaurant._count.orders > 0 && (
              <span className="text-[10px] text-muted-foreground shrink-0">
                {itemsSummary} commandes
              </span>
            )}
          </div>

          {/* Min order amount */}
          {restaurant.minOrderAmount > 0 && (
            <div className="text-[10px] text-muted-foreground">
              Minimum : {formatGNF(restaurant.minOrderAmount)}
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  )
}

/** Skeleton restaurant card for loading state */
function RestaurantCardSkeleton() {
  return (
    <Card className="overflow-hidden border-0 shadow-sm">
      <Skeleton className="h-28 w-full" />
      <div className="p-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="h-5 w-12 rounded-full" />
        </div>
        <Skeleton className="h-4 w-20" />
        <div className="flex gap-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="h-3 w-full" />
      </div>
    </Card>
  )
}

/** Order status badge */
function OrderStatusBadge({ status }: { status: string }) {
  const config = getOrderStatusConfig(status)

  return (
    <Badge
      className={`text-[10px] h-6 px-2 font-semibold border-0 ${config.bgColor} ${config.darkBgColor} ${config.color}`}
    >
      <span className="flex items-center gap-1">
        {config.icon}
        {config.label}
      </span>
    </Badge>
  )
}

/** Single order card for "Mes Commandes" tab */
function OrderCard({
  order,
  onClick,
}: {
  order: FoodOrderCardData
  onClick: () => void
}) {
  const itemsPreview = useMemo(() => {
    if (order.items.length <= 2) {
      return order.items.map((item) => item.name).join(", ")
    }
    const first = order.items.slice(0, 2).map((item) => item.name).join(", ")
    const remaining = order.items.length - 2
    return `${first} +${remaining} autre${remaining > 1 ? "s" : ""}`
  }, [order.items])

  const isActive =
    ["order_placed", "merchant_accepted", "preparing", "ready_for_pickup", "in_transit"].includes(
      order.status
    )

  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
    >
      <Card
        className={`cursor-pointer hover:shadow-md transition-all duration-200 overflow-hidden ${
          isActive
            ? "border-l-4 border-l-emerald-500 dark:border-l-emerald-400"
            : "border-l-4 border-l-transparent"
        }`}
        onClick={onClick}
      >
        <CardContent className="p-4 space-y-3">
          {/* Top row: restaurant name, status, date */}
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold text-foreground truncate">
                {order.restaurantName}
              </h3>
              <p className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1">
                <CalendarDays className="h-3 w-3" />
                {formatRelativeTime(order.createdAt)}
              </p>
            </div>
            <OrderStatusBadge status={order.status} />
          </div>

          {/* Items summary */}
          <p className="text-xs text-muted-foreground leading-relaxed">
            {itemsPreview}
          </p>

          {/* Bottom row: total & action */}
          <div className="flex items-center justify-between pt-1">
            <div>
              <span className="text-sm font-bold text-foreground">
                {formatGNF(order.totalAmount)}
              </span>
              {order.discount > 0 && (
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 ml-1.5 line-through">
                  {formatGNF(order.totalAmount + order.discount)}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              {isActive ? (
                <>
                  <span>Suivre</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  <span>Détails</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </>
              )}
            </div>
          </div>

          {/* Payment method & delivery info */}
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <Truck className="h-3 w-3" />
              {order.deliveryAddress}
            </span>
            <span className="capitalize">
              {order.paymentMethod.replace(/_/g, " ")}
            </span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}

/** Skeleton order card for loading state */
function OrderCardSkeleton() {
  return (
    <Card className="overflow-hidden border-l-4 border-l-transparent">
      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="h-3 w-full" />
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-12" />
        </div>
        <Skeleton className="h-3 w-48" />
      </div>
    </Card>
  )
}

/** Empty state component */
function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ReactNode
  title: string
  description: string
  actionLabel?: string
  onAction?: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-16 text-center px-4"
    >
      <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="font-semibold text-base mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-xs">{description}</p>
      {actionLabel && onAction && (
        <Button
          variant="outline"
          size="sm"
          className="mt-4 rounded-xl"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}
    </motion.div>
  )
}

/** Error banner for fetch failures */
function ErrorBanner({
  message,
  onRetry,
  onDismiss,
}: {
  message: string
  onRetry: () => void
  onDismiss: () => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800"
    >
      <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
          Erreur de chargement
        </p>
        <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
          {message}
        </p>
        <p className="text-[10px] text-amber-600 dark:text-amber-500 mt-1">
          Données de démonstration affichées
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-2 h-7 text-xs gap-1.5 border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/30"
          onClick={onRetry}
        >
          <RefreshCw className="h-3 w-3" />
          Réessayer
        </Button>
      </div>
      <button
        onClick={onDismiss}
        className="text-amber-500 hover:text-amber-700 dark:hover:text-amber-300 shrink-0"
      >
        <X className="h-4 w-4" />
      </button>
    </motion.div>
  )
}

// ─── Tab Content Components ───────────────────────────────────────────────────

/** Explorer tab content: search + cuisine filters + restaurant grid */
function ExploreTab({
  restaurants,
  isLoading,
  isRefreshing,
  fetchError,
  searchInput,
  searchQuery,
  isSearching,
  selectedCuisine,
  onSearchInputChange,
  onCuisineSelect,
  onRefresh,
  onRestaurantClick,
  onRetry,
  onDismissError,
}: {
  restaurants: RestaurantCardData[]
  isLoading: boolean
  isRefreshing: boolean
  fetchError: string | null
  searchInput: string
  searchQuery: string
  isSearching: boolean
  selectedCuisine: string
  onSearchInputChange: (value: string) => void
  onCuisineSelect: (cuisine: string) => void
  onRefresh: () => void
  onRestaurantClick: (restaurant: RestaurantCardData) => void
  onRetry: () => void
  onDismissError: () => void
}) {
  // Client-side filtering
  const filteredRestaurants = useMemo(() => {
    let result = [...restaurants]

    if (selectedCuisine !== "all") {
      result = result.filter((r) =>
        r.cuisine.toLowerCase().includes(selectedCuisine.toLowerCase())
      )
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      result = result.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          r.cuisine.toLowerCase().includes(q) ||
          (r.description && r.description.toLowerCase().includes(q)) ||
          r.address.toLowerCase().includes(q)
      )
    }

    // Sort: open first, then by rating
    result.sort((a, b) => {
      if (a.isOpen !== b.isOpen) return a.isOpen ? -1 : 1
      return b.rating - a.rating
    })

    return result
  }, [restaurants, selectedCuisine, searchQuery])

  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="relative">
          {isSearching ? (
            <Loader2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-emerald-500 animate-spin" />
          ) : (
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          )}
          <Input
            placeholder="Rechercher un restaurant ou un plat..."
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            className={`pl-9 pr-10 rounded-xl h-11 bg-muted/50 border-border/50 transition-colors ${
              isSearching
                ? "border-emerald-300 dark:border-emerald-700"
                : ""
            }`}
          />
          {searchInput && !isSearching && (
            <button
              onClick={() => onSearchInputChange("")}
              className="absolute right-3 top-1/2 -translate-y-1/2"
            >
              <X className="h-4 w-4 text-muted-foreground hover:text-foreground" />
            </button>
          )}
        </div>
      </motion.div>

      {/* Cuisine Filter Chips */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
      >
        <ScrollArea className="w-full">
          <div className="flex gap-2 pb-2">
            {CUISINE_FILTERS.map((cuisine) => (
              <button
                key={cuisine.id}
                onClick={() => onCuisineSelect(cuisine.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all border ${
                  selectedCuisine === cuisine.id
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-500/20"
                    : "bg-card border-border hover:border-emerald-300 text-foreground"
                }`}
              >
                <span>{cuisine.emoji}</span>
                <span>{cuisine.label}</span>
              </button>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </motion.div>

      {/* Results count + Refresh */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {!isLoading &&
            `${filteredRestaurants.length} restaurant${filteredRestaurants.length !== 1 ? "s" : ""}`}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full h-8 w-8"
          onClick={onRefresh}
          disabled={isRefreshing}
          title="Actualiser"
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

      {/* Error Banner */}
      {fetchError && !isLoading && (
        <ErrorBanner
          message={fetchError}
          onRetry={onRetry}
          onDismiss={onDismissError}
        />
      )}

      {/* Searching skeleton */}
      {isSearching && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <RestaurantCardSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Loading skeleton */}
      {isLoading && !isSearching && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <RestaurantCardSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Restaurant Grid */}
      {!isLoading && !isSearching && filteredRestaurants.length > 0 && (
        <motion.div
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
          initial="hidden"
          animate="visible"
          variants={{
            hidden: {},
            visible: {
              transition: {
                staggerChildren: 0.04,
              },
            },
          }}
        >
          {filteredRestaurants.map((restaurant) => (
            <motion.div
              key={restaurant.id}
              variants={{
                hidden: { opacity: 0, y: 12 },
                visible: { opacity: 1, y: 0 },
              }}
              transition={{ duration: 0.25 }}
            >
              <RestaurantCard
                restaurant={restaurant}
                onClick={() => onRestaurantClick(restaurant)}
              />
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* Empty state */}
      {!isLoading && !isSearching && filteredRestaurants.length === 0 && (
        <EmptyState
          icon={<UtensilsCrossed className="h-8 w-8 text-muted-foreground" />}
          title="Aucun restaurant trouvé"
          description={
            searchQuery
              ? `Aucun résultat pour "${searchQuery}". Essayez un autre terme de recherche.`
              : "Aucun restaurant ne correspond à cette cuisine pour le moment."
          }
          actionLabel={
            selectedCuisine !== "all" || searchQuery ? "Réinitialiser" : undefined
          }
          onAction={
            selectedCuisine !== "all" || searchQuery
              ? () => {
                  onCuisineSelect("all")
                  onSearchInputChange("")
                }
              : undefined
          }
        />
      )}
    </div>
  )
}

/** Mes Commandes tab content */
function OrdersTab({
  orders,
  isLoading,
  fetchError,
  onRefresh,
  onOrderClick,
  onRetry,
  onDismissError,
}: {
  orders: FoodOrderCardData[]
  isLoading: boolean
  fetchError: string | null
  onRefresh: () => void
  onOrderClick: (order: FoodOrderCardData) => void
  onRetry: () => void
  onDismissError: () => void
}) {
  // Separate active and past orders
  const activeOrders = useMemo(
    () =>
      orders.filter((o) =>
        ["order_placed", "merchant_accepted", "preparing", "ready_for_pickup", "in_transit"].includes(
          o.status
        )
      ),
    [orders]
  )
  const pastOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          !["order_placed", "merchant_accepted", "preparing", "ready_for_pickup", "in_transit"].includes(
            o.status
          )
      ),
    [orders]
  )

  return (
    <div className="space-y-4">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-muted-foreground">
          {!isLoading && `${orders.length} commande${orders.length !== 1 ? "s" : ""}`}
        </span>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full h-8 w-8"
          onClick={onRefresh}
          title="Actualiser"
        >
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      {/* Error Banner */}
      {fetchError && !isLoading && (
        <ErrorBanner
          message={fetchError}
          onRetry={onRetry}
          onDismiss={onDismissError}
        />
      )}

      {/* Loading skeleton */}
      {isLoading && (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <OrderCardSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Active orders section */}
      {!isLoading && activeOrders.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
            <Timer className="h-3.5 w-3.5" />
            Commandes en cours ({activeOrders.length})
          </h3>
          <div className="space-y-3">
            {activeOrders.map((order) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.25 }}
              >
                <OrderCard order={order} onClick={() => onOrderClick(order)} />
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Past orders section */}
      {!isLoading && pastOrders.length > 0 && (
        <div className="space-y-2">
          {activeOrders.length > 0 && <Separator />}
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            Historique ({pastOrders.length})
          </h3>
          <div className="space-y-3">
            {pastOrders.map((order) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <OrderCard order={order} onClick={() => onOrderClick(order)} />
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {!isLoading && orders.length === 0 && (
        <EmptyState
          icon={<ClipboardList className="h-8 w-8 text-muted-foreground" />}
          title="Aucune commande"
          description="Vous n'avez pas encore passé de commande. Explorez les restaurants et commandez votre premier repas !"
          actionLabel="Explorer les restaurants"
          onAction={() => {
            /* Tab switch handled in parent */
          }}
        />
      )}
    </div>
  )
}

/** Rechercher tab content: big search input + results */
function SearchTab({
  searchInput,
  searchQuery,
  isSearching,
  searchResults,
  restaurants,
  onSearchInputChange,
  onRestaurantClick,
}: {
  searchInput: string
  searchQuery: string
  isSearching: boolean
  searchResults: RestaurantCardData[]
  restaurants: RestaurantCardData[]
  onSearchInputChange: (value: string) => void
  onRestaurantClick: (restaurant: RestaurantCardData) => void
}) {
  const hasSearched = searchQuery.trim().length > 0
  const displayResults = hasSearched ? searchResults : restaurants.slice(0, 6)

  // Popular search suggestions
  const popularSearches = useMemo(
    () => ["Poulet fumé", "Pizza", "Shawarma", "Tô", "Brochette"],
    []
  )

  return (
    <div className="space-y-4">
      {/* Big Search Input */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="relative">
          {isSearching ? (
            <Loader2 className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-emerald-500 animate-spin" />
          ) : (
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          )}
          <Input
            placeholder="Que voulez-vous manger ?"
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            className="pl-12 pr-10 rounded-2xl h-14 bg-muted/50 border-border/50 text-base"
            autoFocus
          />
          {searchInput && !isSearching && (
            <button
              onClick={() => onSearchInputChange("")}
              className="absolute right-4 top-1/2 -translate-y-1/2"
            >
              <X className="h-5 w-5 text-muted-foreground hover:text-foreground" />
            </button>
          )}
        </div>
      </motion.div>

      {/* Popular searches (when not searching) */}
      {!hasSearched && !isSearching && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="space-y-3"
        >
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Recherches populaires
          </h3>
          <div className="flex flex-wrap gap-2">
            {popularSearches.map((term) => (
              <button
                key={term}
                onClick={() => onSearchInputChange(term)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-card border border-border hover:border-emerald-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
              >
                <Sparkles className="h-3 w-3" />
                {term}
              </button>
            ))}
          </div>

          {/* Popular restaurants */}
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pt-2">
            Restaurants populaires
          </h3>
        </motion.div>
      )}

      {/* Searching skeleton */}
      {isSearching && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <RestaurantCardSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Search results */}
      {!isSearching && hasSearched && displayResults.length > 0 && (
        <div className="space-y-3">
          <span className="text-xs text-muted-foreground">
            {displayResults.length} résultat{displayResults.length !== 1 ? "s" : ""}
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {displayResults.map((restaurant) => (
              <motion.div
                key={restaurant.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
              >
                <RestaurantCard
                  restaurant={restaurant}
                  onClick={() => onRestaurantClick(restaurant)}
                />
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* No results */}
      {!isSearching && hasSearched && displayResults.length === 0 && (
        <EmptyState
          icon={<Search className="h-8 w-8 text-muted-foreground" />}
          title="Aucun résultat"
          description={`Aucun restaurant trouvé pour "${searchQuery}". Essayez avec un autre mot-clé.`}
          actionLabel="Effacer la recherche"
          onAction={() => onSearchInputChange("")}
        />
      )}

      {/* Default popular restaurants (no search yet) */}
      {!hasSearched && !isSearching && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {displayResults.map((restaurant) => (
            <motion.div
              key={restaurant.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
            >
              <RestaurantCard
                restaurant={restaurant}
                onClick={() => onRestaurantClick(restaurant)}
              />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Floating cart bar shown when items exist in cart */
function FloatingCartBar({
  itemCount,
  total,
  onClick,
}: {
  itemCount: number
  total: number
  onClick: () => void
}) {
  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 100, opacity: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30, delay: 0.1 }}
      className="fixed bottom-0 left-0 right-0 z-50 px-4 pb-4 pointer-events-none sm:bottom-2"
    >
      <div className="max-w-lg mx-auto pointer-events-auto">
        <motion.div
          whileTap={{ scale: 0.97 }}
          transition={{ type: "spring", stiffness: 400, damping: 25 }}
        >
          <button
            onClick={onClick}
            className="w-full flex items-center justify-between bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-2xl px-5 py-3.5 shadow-xl shadow-emerald-500/30 transition-colors"
          >
            {/* Left: item count and total */}
            <div className="flex items-center gap-3">
              <div className="relative">
                <ShoppingCart className="h-5 w-5" />
                <motion.span
                  key={itemCount}
                  initial={{ scale: 1.4 }}
                  animate={{ scale: 1 }}
                  className="absolute -top-2 -right-2 w-5 h-5 bg-white text-emerald-700 text-[10px] font-bold rounded-full flex items-center justify-center"
                >
                  {itemCount}
                </motion.span>
              </div>
              <div className="text-left">
                <p className="text-xs font-medium opacity-90">
                  {itemCount} article{itemCount > 1 ? "s" : ""}
                </p>
                <p className="text-sm font-bold">{formatGNF(total)}</p>
              </div>
            </div>

            {/* Right: CTA */}
            <div className="flex items-center gap-2 text-sm font-semibold">
              Voir le panier
              <ChevronRight className="h-4 w-4" />
            </div>
          </button>
        </motion.div>
      </div>
    </motion.div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function FoodView() {
  // Navigation
  const {
    goBack,
    setView,
    setSelectedRestaurant,
    setCurrentFoodOrder,
    foodCart,
    foodCartRestaurant,
  } = useAppStore()

  // Tab state
  const [activeTab, setActiveTab] = useState<TabId>("explore")
  const [mounted, setMounted] = useState(false)

  // Restaurants state (Explorer)
  const [restaurants, setRestaurants] = useState<RestaurantCardData[]>([])
  const [isLoadingRestaurants, setIsLoadingRestaurants] = useState(true)
  const [isRefreshingRestaurants, setIsRefreshingRestaurants] = useState(false)
  const [restaurantsError, setRestaurantsError] = useState<string | null>(null)

  // Orders state (Mes Commandes)
  const [foodOrders, setFoodOrders] = useState<FoodOrderCardData[]>([])
  const [isLoadingOrders, setIsLoadingOrders] = useState(false)
  const [ordersError, setOrdersError] = useState<string | null>(null)

  // Search state
  const [exploreSearchInput, setExploreSearchInput] = useState("")
  const [exploreSearchQuery, setExploreSearchQuery] = useState("")
  const [searchTabInput, setSearchTabInput] = useState("")
  const [searchTabQuery, setSearchTabQuery] = useState("")
  const [isExploreSearching, setIsExploreSearching] = useState(false)
  const [isSearchTabSearching, setIsSearchTabSearching] = useState(false)

  // Filters
  const [selectedCuisine, setSelectedCuisine] = useState("all")

  // Debounce refs
  const exploreDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const searchTabDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Track if orders have been fetched
  const ordersFetchedRef = useRef(false)

  // Mount guard
  useEffect(() => {
    queueMicrotask(() => setMounted(true))
  }, [])

  // ── Fetch Restaurants ──
  const fetchRestaurants = useCallback(async (showRefresh = false) => {
    if (showRefresh) {
      setIsRefreshingRestaurants(true)
    } else {
      setIsLoadingRestaurants(true)
    }
    setRestaurantsError(null)

    try {
      const params = new URLSearchParams()
      if (selectedCuisine !== "all") params.set("cuisine", selectedCuisine)
      if (exploreSearchQuery) params.set("search", exploreSearchQuery)
      params.set("isOpen", "true")

      const res = await fetch(`/api/mova/restaurants?${params.toString()}`)
      const json = await res.json()

      if (!res.ok || !json.success) {
        setRestaurantsError(json.error || "Erreur lors du chargement des restaurants")
        setRestaurants(DEMO_RESTAURANTS)
      } else if (json.data && json.data.length > 0) {
        setRestaurants(json.data)
      } else {
        setRestaurants(DEMO_RESTAURANTS)
      }
    } catch {
      setRestaurantsError("Impossible de se connecter au serveur. Vérifiez votre connexion.")
      setRestaurants(DEMO_RESTAURANTS)
    } finally {
      setIsLoadingRestaurants(false)
      setIsRefreshingRestaurants(false)
    }
  }, [selectedCuisine, exploreSearchQuery])

  // ── Fetch Food Orders ──
  const fetchFoodOrders = useCallback(async () => {
    setIsLoadingOrders(true)
    setOrdersError(null)

    try {
      const res = await fetch("/api/mova/food-orders")
      const json = await res.json()

      if (!res.ok || !json.success) {
        // Auth errors are expected for non-authenticated users
        if (res.status === 401 || res.status === 403) {
          setFoodOrders(DEMO_FOOD_ORDERS)
        } else {
          setOrdersError(json.error || "Erreur lors du chargement des commandes")
          setFoodOrders(DEMO_FOOD_ORDERS)
        }
      } else if (json.data && json.data.length > 0) {
        setFoodOrders(json.data)
      } else {
        setFoodOrders([])
      }
    } catch {
      setOrdersError("Impossible de se connecter au serveur.")
      setFoodOrders(DEMO_FOOD_ORDERS)
    } finally {
      setIsLoadingOrders(false)
    }
  }, [])

  // ── Initial load ──
  useEffect(() => {
    if (!mounted) return
    fetchRestaurants()
  }, [mounted, fetchRestaurants])

  // ── Fetch orders when switching to orders tab ──
  useEffect(() => {
    if (!mounted) return
    if (activeTab === "orders" && !ordersFetchedRef.current) {
      ordersFetchedRef.current = true
      fetchFoodOrders()
    }
  }, [mounted, activeTab, fetchFoodOrders])

  // ── Debounced explore search ──
  useEffect(() => {
    if (exploreDebounceRef.current) clearTimeout(exploreDebounceRef.current)

    if (exploreSearchInput === exploreSearchQuery) {
      setIsExploreSearching(false)
      return
    }
    if (exploreSearchInput.trim() === "") {
      setExploreSearchQuery("")
      setIsExploreSearching(false)
      return
    }

    setIsExploreSearching(true)
    exploreDebounceRef.current = setTimeout(() => {
      setExploreSearchQuery(exploreSearchInput)
      setIsExploreSearching(false)
    }, 300)

    return () => {
      if (exploreDebounceRef.current) clearTimeout(exploreDebounceRef.current)
    }
  }, [exploreSearchInput, exploreSearchQuery])

  // ── Debounced search tab query ──
  useEffect(() => {
    if (searchTabDebounceRef.current) clearTimeout(searchTabDebounceRef.current)

    if (searchTabInput === searchTabQuery) {
      setIsSearchTabSearching(false)
      return
    }
    if (searchTabInput.trim() === "") {
      setSearchTabQuery("")
      setIsSearchTabSearching(false)
      return
    }

    setIsSearchTabSearching(true)
    searchTabDebounceRef.current = setTimeout(() => {
      setSearchTabQuery(searchTabInput)
      setIsSearchTabSearching(false)
    }, 300)

    return () => {
      if (searchTabDebounceRef.current) clearTimeout(searchTabDebounceRef.current)
    }
  }, [searchTabInput, searchTabQuery])

  // ── Search results for search tab ──
  const searchTabResults = useMemo(() => {
    if (!searchTabQuery.trim()) return []
    const q = searchTabQuery.toLowerCase()
    return restaurants.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.cuisine.toLowerCase().includes(q) ||
        (r.description && r.description.toLowerCase().includes(q))
    )
  }, [restaurants, searchTabQuery])

  // ── Cart calculations ──
  const cartItemCount = useMemo(
    () => foodCart.reduce((sum, item) => sum + item.quantity, 0),
    [foodCart]
  )

  const cartTotal = useMemo(
    () => foodCart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [foodCart]
  )

  const showCartBar = cartItemCount > 0

  // ── Handlers ──
  const handleTabChange = useCallback((tab: TabId) => {
    setActiveTab(tab)
    if (tab === "orders" && !ordersFetchedRef.current) {
      ordersFetchedRef.current = true
      fetchFoodOrders()
    }
  }, [fetchFoodOrders])

  const handleRestaurantClick = useCallback(
    (restaurant: RestaurantCardData) => {
      const storeRestaurant: FoodRestaurant = {
        id: restaurant.id,
        name: restaurant.name,
        description: restaurant.description,
        cuisine: restaurant.cuisine,
        logo: restaurant.logo,
        coverImage: restaurant.coverImage,
        address: restaurant.address,
        zone: restaurant.zone,
        phone: restaurant.phone,
        rating: restaurant.rating,
        ratingCount: restaurant.ratingCount,
        isOpen: restaurant.isOpen,
        openingHours: restaurant.openingHours,
        deliveryFee: restaurant.deliveryFee,
        minOrderAmount: restaurant.minOrderAmount,
        preparationTime: restaurant.preparationTime,
        categories: restaurant.categories,
      }
      setSelectedRestaurant(storeRestaurant)
      setView("restaurant")
    },
    [setSelectedRestaurant, setView]
  )

  const handleOrderClick = useCallback(
    (order: FoodOrderCardData) => {
      const storeOrder: FoodOrder = {
        id: order.id,
        status: order.status,
        restaurantName: order.restaurantName,
        restaurantId: order.restaurantId,
        items: order.items.map((item) => ({
          name: item.foodItemName || item.name,
          quantity: item.quantity,
          totalPrice: item.totalPrice,
        })),
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        serviceFee: order.serviceFee,
        discount: order.discount,
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        deliveryAddress: order.deliveryAddress,
        deliveryZone: order.deliveryZone,
        estimatedTime: order.estimatedTime,
        createdAt: order.createdAt,
        deliveredAt: order.deliveredAt,
        cancelledAt: order.cancelledAt,
      }
      setCurrentFoodOrder(storeOrder)
      setView("foodtracking")
    },
    [setCurrentFoodOrder, setView]
  )

  const handleCartClick = useCallback(() => {
    setView("foodcart")
  }, [setView])

  const handleRefreshRestaurants = useCallback(() => {
    fetchRestaurants(true).then(() => {
      toast.success("Restaurants actualisés")
    })
  }, [fetchRestaurants])

  const handleRefreshOrders = useCallback(() => {
    ordersFetchedRef.current = false
    fetchFoodOrders()
    toast.success("Commandes actualisées")
  }, [fetchFoodOrders])

  // ── Tab definitions ──
  const tabs: Array<{
    id: TabId
    label: string
    icon: React.ReactNode
  }> = [
    { id: "explore", label: "Explorer", icon: <ChefHat className="h-4 w-4" /> },
    {
      id: "orders",
      label: "Mes Commandes",
      icon: <ClipboardList className="h-4 w-4" />,
    },
    { id: "search", label: "Rechercher", icon: <Search className="h-4 w-4" /> },
  ]

  // Don't render until mounted (SSR guard)
  if (!mounted) return null

  return (
    <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-950">
      {/* ── Header ── */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-gray-900/80 backdrop-blur-xl border-b border-border/50">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full shrink-0"
            onClick={() => goBack()}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>

          <div className="flex-1 min-w-0">
            <h1 className="text-lg font-bold flex items-center gap-2">
              <span className="text-emerald-600">
                <UtensilsCrossed className="h-5 w-5" />
              </span>
              Commander
            </h1>
            <p className="text-[11px] text-muted-foreground">
              {activeTab === "explore" && "Explorez les restaurants"}
              {activeTab === "orders" && "Suivez vos commandes"}
              {activeTab === "search" && "Trouvez votre repas"}
            </p>
          </div>

          {/* Cart icon with count badge */}
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full relative shrink-0"
            onClick={handleCartClick}
          >
            <ShoppingCart className="h-5 w-5" />
            <AnimatePresence>
              {cartItemCount > 0 && (
                <motion.span
                  key={cartItemCount}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center"
                >
                  {cartItemCount > 99 ? "99+" : cartItemCount}
                </motion.span>
              )}
            </AnimatePresence>
          </Button>
        </div>

        {/* Tab bar */}
        <div className="max-w-4xl mx-auto px-4">
          <div className="flex gap-1">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={`flex-1 relative flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium transition-colors ${
                  activeTab === tab.id
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {/* Active indicator */}
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="food-tab-indicator"
                    className="absolute bottom-0 left-2 right-2 h-0.5 bg-emerald-600 dark:bg-emerald-400 rounded-full"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                {/* Orders badge for active orders */}
                {tab.id === "orders" && foodOrders.length > 0 && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                )}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main className="flex-1 overflow-y-auto pb-24">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <AnimatePresence mode="wait">
            {/* Explorer Tab */}
            {activeTab === "explore" && (
              <motion.div
                key="explore"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
              >
                <ExploreTab
                  restaurants={restaurants}
                  isLoading={isLoadingRestaurants}
                  isRefreshing={isRefreshingRestaurants}
                  fetchError={restaurantsError}
                  searchInput={exploreSearchInput}
                  searchQuery={exploreSearchQuery}
                  isSearching={isExploreSearching}
                  selectedCuisine={selectedCuisine}
                  onSearchInputChange={(val) => setExploreSearchInput(val)}
                  onCuisineSelect={setSelectedCuisine}
                  onRefresh={handleRefreshRestaurants}
                  onRestaurantClick={handleRestaurantClick}
                  onRetry={() => fetchRestaurants()}
                  onDismissError={() => setRestaurantsError(null)}
                />
              </motion.div>
            )}

            {/* Mes Commandes Tab */}
            {activeTab === "orders" && (
              <motion.div
                key="orders"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
              >
                <OrdersTab
                  orders={foodOrders}
                  isLoading={isLoadingOrders}
                  fetchError={ordersError}
                  onRefresh={handleRefreshOrders}
                  onOrderClick={handleOrderClick}
                  onRetry={fetchFoodOrders}
                  onDismissError={() => setOrdersError(null)}
                />
              </motion.div>
            )}

            {/* Rechercher Tab */}
            {activeTab === "search" && (
              <motion.div
                key="search"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
              >
                <SearchTab
                  searchInput={searchTabInput}
                  searchQuery={searchTabQuery}
                  isSearching={isSearchTabSearching}
                  searchResults={searchTabResults}
                  restaurants={restaurants}
                  onSearchInputChange={(val) => setSearchTabInput(val)}
                  onRestaurantClick={handleRestaurantClick}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* ── Floating Cart Bar ── */}
      <AnimatePresence>
        {showCartBar && (
          <FloatingCartBar
            itemCount={cartItemCount}
            total={cartTotal}
            onClick={handleCartClick}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
