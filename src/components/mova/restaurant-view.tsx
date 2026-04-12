"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { toast } from "sonner"

import { useAppStore, type FoodRestaurant, type FoodCategory, type FoodMenuItem } from "@/lib/mova/store"

// UI Components
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"

// Lucide Icons
import {
  ArrowLeft,
  ShoppingCart,
  Clock,
  Star,
  MapPin,
  Bike,
  X,
  RefreshCw,
  Loader2,
  ChefHat,
  Drumstick,
  Flame,
  Leaf,
  Globe,
  Pizza,
  Soup,
  Plus,
  Minus,
  Phone,
  Info,
  MessageSquare,
  Truck,
  AlertCircle,
  CheckCircle2,
  UtensilsCrossed,
  TrendingUp,
  Package,
  Sparkles,
} from "lucide-react"

// ─── Constants ────────────────────────────────────────────────────────────────

type TabId = "menu" | "infos" | "avis"

const TABS: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
  { id: "menu", label: "Menu", icon: <UtensilsCrossed className="h-4 w-4" /> },
  { id: "infos", label: "Infos", icon: <Info className="h-4 w-4" /> },
  { id: "avis", label: "Avis", icon: <MessageSquare className="h-4 w-4" /> },
]

const CUISINE_ICONS: Record<string, React.ReactNode> = {
  guineenne: <Drumstick className="h-16 w-16" />,
  "fast-food": <Flame className="h-16 w-16" />,
  libanaise: <Leaf className="h-16 w-16" />,
  chinoise: <Soup className="h-16 w-16" />,
  africaine: <Globe className="h-16 w-16" />,
  pizza: <Pizza className="h-16 w-16" />,
}

const DEFAULT_CUISINE_ICON = <ChefHat className="h-16 w-16" />

const CUISINE_GRADIENTS: Record<string, string> = {
  guineenne: "from-amber-400 via-orange-400 to-red-400",
  "fast-food": "from-yellow-400 via-orange-400 to-red-500",
  libanaise: "from-emerald-400 via-teal-400 to-cyan-400",
  chinoise: "from-red-400 via-pink-400 to-orange-400",
  africaine: "from-amber-500 via-yellow-500 to-green-500",
  pizza: "from-orange-400 via-red-400 to-yellow-400",
}

const DEFAULT_CUISINE_GRADIENT = "from-emerald-400 via-teal-400 to-cyan-400"

// ─── Demo / Fallback Data ────────────────────────────────────────────────────

const DEMO_RESTAURANT: FoodRestaurant = {
  id: "resto-demo-001",
  name: "Le Baobab Gourmand",
  description: "Cuisine traditionnelle guinéenne avec des produits frais du marché. Plats mijotés avec amour depuis 2015.",
  cuisine: "guineenne",
  logo: null,
  coverImage: null,
  address: "Corniche Nord, Kaloum, Conakry",
  zone: "Kaloum",
  phone: "+224621000001",
  rating: 4.7,
  ratingCount: 328,
  isOpen: true,
  openingHours: {
    lun: "10:00-22:00",
    mar: "10:00-22:00",
    mer: "10:00-22:00",
    jeu: "10:00-22:00",
    ven: "10:00-23:00",
    sam: "11:00-23:00",
    dim: "12:00-21:00",
  },
  deliveryFee: 3000,
  minOrderAmount: 10000,
  preparationTime: 25,
  categories: [
    {
      id: "cat-1",
      name: "Plats principaux",
      items: [
        { id: "item-1", categoryId: "cat-1", name: "Riz gras au poulet fumé", description: "Riz cuit dans un bouillon riche avec légumes et poulet fumé, servi avec de la salade.", price: 9000, image: null, status: "available", isPopular: true, spiceLevel: 2, calories: 650 },
        { id: "item-2", categoryId: "cat-1", name: "Tô à la sauce arachide", description: "Tô de farine de maïs accompagné d'une sauce onctueuse aux arachides avec poisson fumé.", price: 7000, image: null, status: "available", isPopular: true, spiceLevel: 3, calories: 550 },
        { id: "item-3", categoryId: "cat-1", name: "Poulet braisé entier", description: "Poulet entier mariné aux épices, braisé au feu de bois avec attiéké et crudités.", price: 12000, image: null, status: "available", isPopular: false, spiceLevel: 2, calories: 800 },
        { id: "item-4", categoryId: "cat-1", name: "Soupe de poisson", description: "Soupe épicée de poisson frais du jour avec légumes et plantain.", price: 8500, image: null, status: "available", isPopular: false, spiceLevel: 3, calories: 400 },
        { id: "item-5", categoryId: "cat-1", name: "Couscous guinéen", description: "Couscous traditionnel à la sauce tomate avec viande de chèvre.", price: 9500, image: null, status: "unavailable", isPopular: false, spiceLevel: 1, calories: 600 },
      ],
    },
    {
      id: "cat-2",
      name: "Accompagnements",
      items: [
        { id: "item-6", categoryId: "cat-2", name: "Attiéké", description: "Semoule de manioc fermentée, légèrement acidulée.", price: 3000, image: null, status: "available", isPopular: true, spiceLevel: 0, calories: 200 },
        { id: "item-7", categoryId: "cat-2", name: "Foutou", description: "Pâte de banane plantain pilée, accompagnement traditionnel.", price: 2500, image: null, status: "available", isPopular: false, spiceLevel: 0, calories: 250 },
        { id: "item-8", categoryId: "cat-2", name: "Riz blanc", description: "Riz blanc cuit à la perfection.", price: 2000, image: null, status: "available", isPopular: false, spiceLevel: 0, calories: 180 },
        { id: "item-9", categoryId: "cat-2", name: "Salade de crudités", description: "Tomate, oignon, concombre, avocat avec vinaigrette légère.", price: 2500, image: null, status: "available", isPopular: false, spiceLevel: 0, calories: 120 },
      ],
    },
    {
      id: "cat-3",
      name: "Boissons",
      items: [
        { id: "item-10", categoryId: "cat-3", name: "Jus de bissap", description: "Jus d'hibiscus rafraîchissant avec menthe fraîche.", price: 2000, image: null, status: "available", isPopular: true, spiceLevel: 0, calories: 100 },
        { id: "item-11", categoryId: "cat-3", name: "Gingembre frais", description: "Jus de gingembre piquant et revigorant.", price: 2000, image: null, status: "available", isPopular: false, spiceLevel: 1, calories: 80 },
        { id: "item-12", categoryId: "cat-3", name: "Jus de mangue", description: "Pur jus de mangue local pressé à la commande.", price: 2500, image: null, status: "available", isPopular: true, spiceLevel: 0, calories: 130 },
        { id: "item-13", categoryId: "cat-3", name: "Bissap congelé", description: "Bissap congelé en sachet pour emporter.", price: 1500, image: null, status: "unavailable", isPopular: false, spiceLevel: 0, calories: 60 },
      ],
    },
    {
      id: "cat-4",
      name: "Desserts",
      items: [
        { id: "item-14", categoryId: "cat-4", name: "Fruits de saison", description: "Assiette de fruits frais de saison : mangue, papaye, ananas.", price: 3000, image: null, status: "available", isPopular: false, spiceLevel: 0, calories: 150 },
        { id: "item-15", categoryId: "cat-4", name: "Gâteau au chocolat maison", description: "Gâteau moelleux au chocolat fait maison, servi chaud.", price: 4000, image: null, status: "available", isPopular: true, spiceLevel: 0, calories: 350 },
      ],
    },
  ],
}

const DEMO_REVIEWS = [
  { id: "rev-1", name: "Mamadou B.", rating: 5, comment: "Excellente nourriture, surtout le riz gras ! Livraison rapide.", date: "2025-01-10" },
  { id: "rev-2", name: "Aïssatou D.", rating: 4, comment: "Très bon plat mais un peu long sur la préparation.", date: "2025-01-08" },
  { id: "rev-3", name: "Ibrahima S.", rating: 5, comment: "Meilleur poulet braisé de Conakry, j'en recommande !", date: "2025-01-05" },
  { id: "rev-4", name: "Fatoumata K.", rating: 4, comment: "Sauce arachide délicieuse, je reviendrai.", date: "2025-01-02" },
  { id: "rev-5", name: "Ousmane C.", rating: 3, comment: "Correct mais la portion pourrait être plus généreuse.", date: "2024-12-28" },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatGNF(amount: number): string {
  return new Intl.NumberFormat("fr-GN").format(amount) + " GNF"
}

function getCuisineGradient(cuisine: string): string {
  const normalized = cuisine.toLowerCase().replace(/[^a-z]/g, "")
  for (const [key, value] of Object.entries(CUISINE_GRADIENTS)) {
    if (normalized.includes(key.replace(/[^a-z]/g, ""))) return value
  }
  return DEFAULT_CUISINE_GRADIENT
}

function getCuisineIcon(cuisine: string): React.ReactNode {
  const normalized = cuisine.toLowerCase().replace(/[^a-z]/g, "")
  for (const [key, value] of Object.entries(CUISINE_ICONS)) {
    if (normalized.includes(key.replace(/[^a-z]/g, ""))) return value
  }
  return DEFAULT_CUISINE_ICON
}

function renderSpiceLevel(level: number | null | undefined): React.ReactNode {
  if (level === null || level === undefined || level === 0) return null
  return (
    <span className="flex items-center gap-0.5" title={`Piquant: ${level}/3`}>
      {Array.from({ length: 3 }).map((_, i) => (
        <span key={i} className={i < level ? "opacity-100" : "opacity-20"}>
          🌶️
        </span>
      ))}
    </span>
  )
}

function getDayLabel(dayKey: string): string {
  const labels: Record<string, string> = {
    lun: "Lundi",
    mar: "Mardi",
    mer: "Mercredi",
    jeu: "Jeudi",
    ven: "Vendredi",
    sam: "Samedi",
    dim: "Dimanche",
  }
  return labels[dayKey] || dayKey
}

// ─── Sub-components ───────────────────────────────────────────────────────────

/** Restaurant header with cover, logo, info */
function RestaurantHeader({
  restaurant,
  isLoading,
}: {
  restaurant: FoodRestaurant
  isLoading: boolean
}) {
  const gradient = getCuisineGradient(restaurant.cuisine)
  const icon = getCuisineIcon(restaurant.cuisine)

  if (isLoading) {
    return (
      <div className="relative">
        <Skeleton className="h-48 w-full" />
        <div className="absolute -bottom-8 left-4">
          <Skeleton className="h-16 w-16 rounded-2xl border-4 border-background" />
        </div>
        <div className="px-4 pt-12 pb-4 space-y-3">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <div className="flex gap-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-20" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="relative">
      {/* Cover Image / Gradient Placeholder */}
      <div
        className={`relative h-48 bg-gradient-to-br ${gradient} flex items-center justify-center overflow-hidden`}
      >
        {/* Decorative pattern overlay */}
        <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={`header-pattern-${restaurant.id}`} x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
              <circle cx="5" cy="5" r="3" fill="currentColor" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#header-pattern-${restaurant.id})`} className="text-white" />
        </svg>
        <div className="text-white/30 relative z-10">{icon}</div>

        {/* Closed overlay */}
        {!restaurant.isOpen && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-20">
            <Badge className="bg-red-600 text-white border-0 text-sm px-4 py-1.5">
              Fermé actuellement
            </Badge>
          </div>
        )}
      </div>

      {/* Logo + Restaurant Info */}
      <div className="px-4 pt-12 pb-4 space-y-3">
        <div className="flex items-end justify-between gap-3">
          {/* Logo placeholder */}
          <div className="flex items-end gap-3 min-w-0">
            <div className="h-16 w-16 rounded-2xl border-4 border-background bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shrink-0 shadow-lg -mt-12 relative z-10">
              <span className="text-white font-bold text-lg">
                {restaurant.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div className="min-w-0 pb-1">
              <h1 className="text-lg font-bold text-foreground leading-tight truncate">
                {restaurant.name}
              </h1>
              <Badge variant="secondary" className="mt-1 text-[10px] h-5 px-1.5 font-medium">
                {restaurant.cuisine.charAt(0).toUpperCase() + restaurant.cuisine.slice(1)}
              </Badge>
            </div>
          </div>

          {/* Open/Closed Badge */}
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

        {/* Description */}
        {restaurant.description && (
          <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
            {restaurant.description}
          </p>
        )}

        {/* Stats row: rating, delivery fee, prep time */}
        <div className="flex items-center gap-4 flex-wrap">
          {/* Rating */}
          <div className="flex items-center gap-1">
            <div className="flex items-center gap-0.5 bg-amber-50 dark:bg-amber-900/30 rounded-lg px-2 py-1">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span className="text-sm font-bold text-amber-700 dark:text-amber-400">
                {restaurant.rating.toFixed(1)}
              </span>
            </div>
            <span className="text-[11px] text-muted-foreground">
              ({restaurant.ratingCount} avis)
            </span>
          </div>

          {/* Delivery Fee */}
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Bike className="h-3.5 w-3.5" />
            <span>{formatGNF(restaurant.deliveryFee)}</span>
          </span>

          {/* Prep Time */}
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            <span>{restaurant.preparationTime}-{restaurant.preparationTime + 15} min</span>
          </span>
        </div>
      </div>

      <Separator />
    </div>
  )
}

/** Menu category section with accordion expand/collapse */
function MenuCategorySection({
  category,
  cartQuantities,
  onAddItem,
  onUpdateQuantity,
  isLoading,
}: {
  category: FoodCategory
  cartQuantities: Record<string, number>
  onAddItem: (item: FoodMenuItem) => void
  onUpdateQuantity: (itemId: string, quantity: number) => void
  isLoading: boolean
}) {
  const availableItems = category.items?.filter((i) => i.status === "available") || []
  const unavailableItems = category.items?.filter((i) => i.status !== "available") || []
  const totalItems = (category.items?.length || 0)

  return (
    <AccordionItem value={category.id}>
      <AccordionTrigger className="py-3 px-4 hover:no-underline">
        <div className="flex items-center justify-between w-full pr-2">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-foreground">{category.name}</h3>
            <Badge variant="outline" className="text-[10px] h-5 px-1.5 font-normal">
              {totalItems} article{totalItems > 1 ? "s" : ""}
            </Badge>
          </div>
        </div>
      </AccordionTrigger>
      <AccordionContent className="pb-4">
        <div className="space-y-2 px-2">
          {isLoading ? (
            <>
              {[0, 1, 2].map((i) => (
                <div key={i} className="flex gap-3 p-3">
                  <Skeleton className="h-16 w-16 rounded-xl shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                </div>
              ))}
            </>
          ) : (
            <>
              {/* Available Items */}
              {availableItems.map((item) => (
                <MenuItemCard
                  key={item.id}
                  item={item}
                  quantity={cartQuantities[item.id] || 0}
                  onAdd={() => onAddItem(item)}
                  onUpdateQty={(qty) => onUpdateQuantity(item.id, qty)}
                />
              ))}

              {/* Unavailable Items */}
              {unavailableItems.map((item) => (
                <MenuItemCard key={item.id} item={item} quantity={0} isUnavailable />
              ))}
            </>
          )}
        </div>
      </AccordionContent>
    </AccordionItem>
  )
}

/** Individual menu item card */
function MenuItemCard({
  item,
  quantity,
  isUnavailable = false,
  onAdd,
  onUpdateQty,
}: {
  item: FoodMenuItem
  quantity: number
  isUnavailable?: boolean
  onAdd?: () => void
  onUpdateQty?: (qty: number) => void
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: isUnavailable ? 0.5 : 1, y: 0 }}
      whileTap={!isUnavailable ? { scale: 0.98 } : undefined}
      transition={{ duration: 0.2 }}
      className={`flex gap-3 p-3 rounded-xl border transition-colors ${
        isUnavailable
          ? "bg-muted/50 border-muted opacity-60"
          : "bg-card border-border hover:border-emerald-300 dark:hover:border-emerald-700"
      }`}
    >
      {/* Image placeholder */}
      <div className="h-16 w-16 rounded-xl bg-gradient-to-br from-muted to-muted/60 flex items-center justify-center shrink-0 overflow-hidden">
        {item.image ? (
          <img src={item.image} alt={item.name} className="h-full w-full object-cover" />
        ) : (
          <Package className="h-6 w-6 text-muted-foreground/40" />
        )}
      </div>

      {/* Item details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h4 className={`text-sm font-semibold truncate ${isUnavailable ? "text-muted-foreground" : "text-foreground"}`}>
                {item.name}
              </h4>
              {item.isPopular && (
                <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 border-0 text-[9px] h-4 px-1.5 shrink-0">
                  <Sparkles className="h-2.5 w-2.5 mr-0.5" />
                  Populaire
                </Badge>
              )}
            </div>
          </div>

          {/* Price */}
          <span className={`text-sm font-bold shrink-0 ${isUnavailable ? "text-muted-foreground" : "text-foreground"}`}>
            {formatGNF(item.price)}
          </span>
        </div>

        {/* Description (truncated) */}
        {item.description && (
          <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2 leading-relaxed">
            {item.description}
          </p>
        )}

        {/* Spice level + calories */}
        <div className="flex items-center gap-3 mt-1.5">
          {renderSpiceLevel(item.spiceLevel)}
          {item.calories && (
            <span className="text-[10px] text-muted-foreground">
              {item.calories} kcal
            </span>
          )}
        </div>

        {/* Quantity Selector or Add Button */}
        {!isUnavailable && onAdd && onUpdateQty && (
          <div className="mt-2">
            {quantity > 0 ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7 rounded-lg"
                  onClick={() => onUpdateQty(quantity - 1)}
                >
                  <Minus className="h-3 w-3" />
                </Button>
                <motion.span
                  key={quantity}
                  initial={{ scale: 1.3 }}
                  animate={{ scale: 1 }}
                  className="text-sm font-bold min-w-[24px] text-center"
                >
                  {quantity}
                </motion.span>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-7 w-7 rounded-lg"
                  onClick={() => onUpdateQty(quantity + 1)}
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                className="h-7 rounded-lg text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                onClick={onAdd}
              >
                <Plus className="h-3 w-3" />
                Ajouter
              </Button>
            )}
          </div>
        )}

        {/* Unavailable label */}
        {isUnavailable && (
          <div className="mt-2">
            <Badge variant="secondary" className="text-[10px] text-muted-foreground">
              Indisponible
            </Badge>
          </div>
        )}
      </div>
    </motion.div>
  )
}

/** Info tab content: address, phone, hours, etc. */
function InfoTab({ restaurant }: { restaurant: FoodRestaurant }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5 px-4 py-4"
    >
      {/* Address */}
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
          <MapPin className="h-5 w-5 text-emerald-600" />
        </div>
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Adresse</h4>
          <p className="text-sm text-foreground mt-0.5">{restaurant.address}</p>
          <p className="text-xs text-muted-foreground mt-0.5">Zone : {restaurant.zone}</p>
        </div>
      </div>

      {/* Phone */}
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
          <Phone className="h-5 w-5 text-emerald-600" />
        </div>
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Téléphone</h4>
          <a href={`tel:${restaurant.phone}`} className="text-sm text-emerald-600 dark:text-emerald-400 font-medium mt-0.5 inline-flex items-center gap-1">
            {restaurant.phone}
            <Phone className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Delivery Info */}
      <div className="flex items-start gap-3">
        <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
          <Truck className="h-5 w-5 text-emerald-600" />
        </div>
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Livraison</h4>
          <div className="text-sm text-foreground mt-0.5 space-y-0.5">
            <p>Frais : <span className="font-semibold">{formatGNF(restaurant.deliveryFee)}</span></p>
            <p>Temps de préparation : <span className="font-semibold">{restaurant.preparationTime} min</span></p>
            <p>Commande minimum : <span className="font-semibold">{formatGNF(restaurant.minOrderAmount)}</span></p>
          </div>
        </div>
      </div>

      {/* Opening Hours */}
      {restaurant.openingHours && Object.keys(restaurant.openingHours).length > 0 && (
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
            <Clock className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Horaires d'ouverture</h4>
            <div className="mt-1.5 space-y-1">
              {Object.entries(restaurant.openingHours).map(([day, hours]) => (
                <div key={day} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">{getDayLabel(day)}</span>
                  <span className={`font-medium ${hours === "Fermé" ? "text-red-500" : "text-foreground"}`}>
                    {hours}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  )
}

/** Reviews / Avis tab */
function AvisTab({ restaurant }: { restaurant: FoodRestaurant }) {
  const ratingDistribution = useMemo(() => {
    const dist: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
    // In a real app, compute from reviews. Using demo data.
    dist[5] = 180
    dist[4] = 98
    dist[3] = 35
    dist[2] = 12
    dist[1] = 3
    return dist
  }, [])

  const maxCount = Math.max(...Object.values(ratingDistribution))

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-5 px-4 py-4"
    >
      {/* Overall Rating */}
      <div className="flex items-center gap-6 p-5 rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100/50 dark:from-amber-900/20 dark:to-amber-800/10 border border-amber-200 dark:border-amber-800">
        <div className="text-center">
          <div className="text-4xl font-bold text-amber-700 dark:text-amber-400">
            {restaurant.rating.toFixed(1)}
          </div>
          <div className="flex items-center gap-0.5 mt-1 justify-center">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`h-4 w-4 ${
                  star <= Math.round(restaurant.rating)
                    ? "fill-amber-400 text-amber-400"
                    : "text-amber-200 dark:text-amber-700"
                }`}
              />
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1">
            {restaurant.ratingCount} avis
          </p>
        </div>

        {/* Rating Distribution */}
        <div className="flex-1 space-y-1.5">
          {[5, 4, 3, 2, 1].map((stars) => (
            <div key={stars} className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground w-3 text-right">{stars}</span>
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              <div className="flex-1 h-2 bg-amber-100 dark:bg-amber-900/40 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-amber-400 rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${maxCount > 0 ? (ratingDistribution[stars] / maxCount) * 100 : 0}%` }}
                  transition={{ duration: 0.6, delay: 0.1 }}
                />
              </div>
              <span className="text-[10px] text-muted-foreground w-6 text-right">
                {ratingDistribution[stars]}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Sample Reviews */}
      <div>
        <h3 className="text-sm font-bold text-foreground mb-3">Avis récents</h3>
        <div className="space-y-3">
          {DEMO_REVIEWS.map((review) => (
            <motion.div
              key={review.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="p-3 rounded-xl border bg-card"
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <div className="h-7 w-7 rounded-full bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center">
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      {review.name.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-foreground">{review.name}</span>
                    <p className="text-[10px] text-muted-foreground">
                      {new Date(review.date).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-3 w-3 ${
                        star <= review.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-amber-200 dark:text-amber-700"
                      }`}
                    />
                  ))}
                </div>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{review.comment}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}

/** Floating cart button at bottom */
function FloatingCartButton({
  itemCount,
  total,
  restaurantName,
  onClick,
}: {
  itemCount: number
  total: number
  restaurantName: string
  onClick: () => void
}) {
  return (
    <motion.div
      initial={{ y: 100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: 100, opacity: 0 }}
      className="fixed bottom-0 left-0 right-0 z-50 p-4 pb-6"
    >
      <div className="max-w-lg mx-auto">
        <Button
          className="w-full h-14 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/30 flex items-center justify-between px-5"
          onClick={onClick}
        >
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center">
              <ShoppingCart className="h-4 w-4" />
            </div>
            <div className="text-left">
              <p className="text-sm font-bold">
                Voir le panier
              </p>
              <p className="text-[10px] text-white/80">
                {restaurantName}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge className="bg-white/20 text-white border-0 text-xs h-6 px-2">
              {itemCount} article{itemCount > 1 ? "s" : ""}
            </Badge>
            <span className="text-sm font-bold">{formatGNF(total)}</span>
          </div>
        </Button>
      </div>
    </motion.div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function RestaurantView() {
  const {
    goBack,
    setView,
    selectedRestaurant,
    setSelectedRestaurant,
    foodCart,
    foodCartRestaurant,
    setFoodCartRestaurant,
    addToFoodCart,
    updateFoodCartItemQuantity,
    clearFoodCart,
  } = useAppStore()

  const [activeTab, setActiveTab] = useState<TabId>("menu")
  const [restaurant, setRestaurant] = useState<FoodRestaurant | null>(selectedRestaurant)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [showClearCartDialog, setShowClearCartDialog] = useState(false)
  const [pendingAddItem, setPendingAddItem] = useState<FoodMenuItem | null>(null)
  const [expandedCategories, setExpandedCategories] = useState<string[]>([])

  // Cart quantities map for quick lookup
  const cartQuantities = useMemo(() => {
    const map: Record<string, number> = {}
    foodCart.forEach((item) => {
      map[item.foodItemId] = (map[item.foodItemId] || 0) + item.quantity
    })
    return map
  }, [foodCart])

  // Cart totals for THIS restaurant
  const cartForThisRestaurant = useMemo(() => {
    if (!restaurant) return { items: [], count: 0, total: 0 }
    // Check if all items in the cart belong to this restaurant
    const allItemsFromSameRestaurant = foodCartRestaurant?.id === restaurant.id
    if (!allItemsFromSameRestaurant) return { items: [], count: 0, total: 0 }
    return {
      items: foodCart,
      count: foodCart.reduce((sum, i) => sum + i.quantity, 0),
      total: foodCart.reduce((sum, i) => sum + i.price * i.quantity, 0),
    }
  }, [foodCart, foodCartRestaurant, restaurant])

  // Show floating cart if this restaurant's items are in the cart
  const showFloatingCart = cartForThisRestaurant.count > 0

  // Fetch restaurant data
  const fetchRestaurant = useCallback(
    async (showLoader = true) => {
      if (!restaurant?.id && !selectedRestaurant?.id) {
        setIsLoading(false)
        return
      }

      const id = restaurant?.id || selectedRestaurant?.id
      if (!id) return

      if (showLoader) setIsLoading(true)
      else setIsRefreshing(true)
      setFetchError(null)

      try {
        const res = await fetch(`/api/mova/restaurants/${encodeURIComponent(id)}`)
        if (!res.ok) throw new Error(`Erreur ${res.status}`)
        const json = await res.json()

        if (json.success && json.data) {
          setRestaurant(json.data)
          setSelectedRestaurant(json.data)
          // Auto-expand first category
          if (json.data.categories?.length && expandedCategories.length === 0) {
            setExpandedCategories([json.data.categories[0].id])
          }
        } else {
          throw new Error(json.error || "Données invalides")
        }
      } catch (err) {
        console.error("Failed to fetch restaurant:", err)
        setFetchError(err instanceof Error ? err.message : "Erreur de chargement")
        // Use selected restaurant as fallback
        if (selectedRestaurant) {
          setRestaurant(selectedRestaurant)
        } else {
          setRestaurant(DEMO_RESTAURANT)
        }
      } finally {
        setIsLoading(false)
        setIsRefreshing(false)
      }
    },
    [restaurant?.id, selectedRestaurant, setSelectedRestaurant, expandedCategories.length]
  )

  useEffect(() => {
    fetchRestaurant(true)
  }, [])

  // Auto-expand first category when restaurant loads
  useEffect(() => {
    if (restaurant?.categories?.length && expandedCategories.length === 0) {
      setExpandedCategories([restaurant.categories[0].id])
    }
  }, [restaurant?.categories, expandedCategories.length])

  // Handle adding item to cart
  const handleAddItem = useCallback(
    (item: FoodMenuItem) => {
      if (!restaurant) return

      // Check if cart has items from a DIFFERENT restaurant
      if (foodCart.length > 0 && foodCartRestaurant?.id !== restaurant.id) {
        // Show dialog to clear cart first
        setPendingAddItem(item)
        setShowClearCartDialog(true)
        return
      }

      // Set cart restaurant if this is the first item
      if (foodCart.length === 0) {
        setFoodCartRestaurant(restaurant)
      }

      addToFoodCart({
        foodItemId: item.id,
        name: item.name,
        price: item.price,
        quantity: 1,
        customizations: item.customizations,
      })

      toast.success(`${item.name} ajouté au panier`, {
        description: formatGNF(item.price),
        duration: 2000,
      })
    },
    [restaurant, foodCart, foodCartRestaurant, setFoodCartRestaurant, addToFoodCart]
  )

  // Handle quantity update
  const handleUpdateQuantity = useCallback(
    (itemId: string, quantity: number) => {
      updateFoodCartItemQuantity(itemId, quantity)
    },
    [updateFoodCartItemQuantity]
  )

  // Confirm clear cart and add item
  const handleConfirmClearCart = useCallback(() => {
    if (!restaurant || !pendingAddItem) return

    clearFoodCart()
    setFoodCartRestaurant(restaurant)

    addToFoodCart({
      foodItemId: pendingAddItem.id,
      name: pendingAddItem.name,
      price: pendingAddItem.price,
      quantity: 1,
      customizations: pendingAddItem.customizations,
    })

    toast.success(`${pendingAddItem.name} ajouté au panier`)
    setShowClearCartDialog(false)
    setPendingAddItem(null)
  }, [restaurant, pendingAddItem, clearFoodCart, setFoodCartRestaurant, addToFoodCart])

  // Navigate to cart
  const handleGoToCart = useCallback(() => {
    setView("foodcart")
  }, [setView])

  // Retry fetch
  const handleRetry = useCallback(() => {
    fetchRestaurant(false)
  }, [fetchRestaurant])

  // Loading skeleton
  if (isLoading && !restaurant) {
    return (
      <div className="min-h-screen bg-background">
        {/* Header skeleton */}
        <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b">
          <div className="flex items-center h-14 px-4">
            <Skeleton className="h-9 w-9 rounded-full" />
            <Skeleton className="h-5 w-32 ml-3" />
          </div>
        </div>

        <RestaurantHeader restaurant={DEMO_RESTAURANT} isLoading={true} />

        {/* Tab skeleton */}
        <div className="flex gap-2 px-4 py-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-9 w-24 rounded-xl" />
          ))}
        </div>

        {/* Content skeleton */}
        <div className="space-y-3 p-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="border rounded-xl p-3 space-y-3">
              <Skeleton className="h-5 w-40" />
              {[0, 1, 2].map((j) => (
                <div key={j} className="flex gap-3">
                  <Skeleton className="h-16 w-16 rounded-xl shrink-0" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    )
  }

  if (!restaurant) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <AlertCircle className="h-12 w-12 text-muted-foreground mb-4" />
        <h2 className="text-lg font-bold text-foreground mb-2">Restaurant introuvable</h2>
        <p className="text-sm text-muted-foreground mb-6">
          Le restaurant que vous cherchez n&apos;existe pas ou a été supprimé.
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
    <div className="min-h-screen bg-background pb-4">
      {/* Top Navigation Bar */}
      <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-lg border-b">
        <div className="flex items-center justify-between h-14 px-4">
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full h-9 w-9"
            onClick={goBack}
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>

          <h2 className="text-sm font-bold text-foreground truncate max-w-[60%]">
            {restaurant.name}
          </h2>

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

      {/* Restaurant Header */}
      <RestaurantHeader restaurant={restaurant} isLoading={false} />

      {/* Error Banner */}
      {fetchError && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-4 mt-3 flex items-start gap-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800"
        >
          <AlertCircle className="h-4 w-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-amber-700 dark:text-amber-300">
              {fetchError}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-1.5 h-6 text-[10px] gap-1 border-amber-300 text-amber-700 dark:border-amber-700 dark:text-amber-400"
              onClick={handleRetry}
            >
              <RefreshCw className="h-3 w-3" />
              Réessayer
            </Button>
          </div>
          <button onClick={() => setFetchError(null)}>
            <X className="h-3.5 w-3.5 text-amber-500" />
          </button>
        </motion.div>
      )}

      {/* Tab Bar */}
      <div className="sticky top-14 z-30 bg-background/90 backdrop-blur-lg border-b">
        <div className="flex gap-1 px-4 py-2">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium transition-all ${
                activeTab === tab.id
                  ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/20"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <AnimatePresence mode="wait">
        {activeTab === "menu" && (
          <motion.div
            key="menu"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ duration: 0.2 }}
          >
            {restaurant.categories && restaurant.categories.length > 0 ? (
              <Accordion
                type="multiple"
                value={expandedCategories}
                onValueChange={setExpandedCategories}
                className="space-y-1 mt-2 px-2"
              >
                {restaurant.categories.map((category) => (
                  <MenuCategorySection
                    key={category.id}
                    category={category}
                    cartQuantities={cartQuantities}
                    onAddItem={handleAddItem}
                    onUpdateQuantity={handleUpdateQuantity}
                    isLoading={false}
                  />
                ))}
              </Accordion>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                <UtensilsCrossed className="h-10 w-10 text-muted-foreground mb-3" />
                <p className="text-sm font-medium text-foreground mb-1">Aucun menu disponible</p>
                <p className="text-xs text-muted-foreground">
                  Ce restaurant n&apos;a pas encore ajouté de menu.
                </p>
              </div>
            )}
          </motion.div>
        )}

        {activeTab === "infos" && (
          <motion.div
            key="infos"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ duration: 0.2 }}
          >
            <InfoTab restaurant={restaurant} />
          </motion.div>
        )}

        {activeTab === "avis" && (
          <motion.div
            key="avis"
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 8 }}
            transition={{ duration: 0.2 }}
          >
            <AvisTab restaurant={restaurant} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Cart Button */}
      <AnimatePresence>
        {showFloatingCart && (
          <FloatingCartButton
            itemCount={cartForThisRestaurant.count}
            total={cartForThisRestaurant.total}
            restaurantName={restaurant.name}
            onClick={handleGoToCart}
          />
        )}
      </AnimatePresence>

      {/* Clear Cart Dialog */}
      <Dialog open={showClearCartDialog} onOpenChange={setShowClearCartDialog}>
        <DialogContent className="max-w-sm mx-auto rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base">Vider le panier ?</DialogTitle>
            <DialogDescription className="text-sm">
              Votre panier contient des articles de{" "}
              <span className="font-semibold text-foreground">
                {foodCartRestaurant?.name || "un autre restaurant"}
              </span>
              . Voulez-vous le vider et ajouter cet article ?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex gap-2 sm:gap-0">
            <Button
              variant="outline"
              className="flex-1 rounded-xl"
              onClick={() => {
                setShowClearCartDialog(false)
                setPendingAddItem(null)
              }}
            >
              Annuler
            </Button>
            <Button
              className="flex-1 rounded-xl bg-red-600 hover:bg-red-700 text-white"
              onClick={handleConfirmClearCart}
            >
              <ShoppingCart className="h-4 w-4 mr-2" />
              Vider et ajouter
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Bottom padding for floating button */}
      {showFloatingCart && <div className="h-24" />}
    </div>
  )
}
