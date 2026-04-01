"use client"

import { useEffect, useState, useMemo } from "react"
import { useAppStore, type Ride, type Zone } from "@/lib/mova/store"
import { EmptyState } from "@/components/mova/mova-empty-state"
import { TableSkeleton, StatGridSkeleton } from "@/components/mova/mova-skeletons"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

// shadcn/ui
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Progress } from "@/components/ui/progress"
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

// Charts
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"

// Lucide icons
import {
  LayoutDashboard,
  Car,
  UserCheck,
  Users,
  Map,
  Settings,
  LogOut,
  Banknote,
  Star,
  TrendingUp,
  TrendingDown,
  Search,
  MoreHorizontal,
  Eye,
  XCircle,
  UserPlus,
  Phone,
  Mail,
  ChevronLeft,
  ChevronRight,
  Filter,
  Calendar,
  Activity,
  Clock,
  CheckCircle2,
  XCircle as XCircleIcon,
  AlertCircle,
  ArrowRight,
  Menu,
  Shield,
  Zap,
  Truck,
  UserX,
  Trash2,
  Bell,
  DollarSign,
  Globe,
  ChevronDown,
  CircleDot,
} from "lucide-react"

// ──────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────

const formatGNF = (amount: number) =>
  new Intl.NumberFormat("fr-GN").format(amount) + " GNF"

const formatDate = (date: string | Date) =>
  new Date(date).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })

const formatDateTime = (date: string | Date) =>
  new Date(date).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

const fullFrenchDate = () =>
  new Date().toLocaleDateString("fr-FR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  })

const currentTime = () =>
  new Date().toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  })

type RideStatus = Ride["status"]

const statusConfig: Record<RideStatus, { label: string; color: string; bg: string; dot: string }> = {
  pending: { label: "En attente", color: "text-amber-700 dark:text-amber-400", bg: "bg-amber-100 dark:bg-amber-900/30", dot: "bg-amber-500" },
  accepted: { label: "Acceptée", color: "text-emerald-700 dark:text-emerald-400", bg: "bg-emerald-100 dark:bg-emerald-900/30", dot: "bg-emerald-500" },
  in_progress: { label: "En cours", color: "text-blue-700 dark:text-blue-400", bg: "bg-blue-100 dark:bg-blue-900/30", dot: "bg-blue-500" },
  completed: { label: "Terminée", color: "text-emerald-700 dark:text-emerald-400", bg: "bg-emerald-100 dark:bg-emerald-900/30", dot: "bg-emerald-500" },
  cancelled: { label: "Annulée", color: "text-red-700 dark:text-red-400", bg: "bg-red-100 dark:bg-red-900/30", dot: "bg-red-500" },
}

const getInitials = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2)

// Chart configs
const revenueChartConfig = {
  revenue: { label: "Revenu", color: "oklch(0.508 0.118 165.612)" },
} satisfies ChartConfig

const rideDistChartConfig = {
  completed: { label: "Terminées", color: "oklch(0.508 0.118 165.612)" },
  in_progress: { label: "En cours", color: "oklch(0.769 0.188 70.08)" },
  cancelled: { label: "Annulées", color: "oklch(0.577 0.245 27.325)" },
  pending: { label: "En attente", color: "oklch(0.828 0.189 84.429)" },
  accepted: { label: "Acceptées", color: "oklch(0.765 0.177 163.223)" },
} satisfies ChartConfig

const PIE_COLORS = ["oklch(0.508 0.118 165.612)", "oklch(0.769 0.188 70.08)", "oklch(0.577 0.245 27.325)", "oklch(0.828 0.189 84.429)", "oklch(0.765 0.177 163.223)"]

// ──────────────────────────────────────────────
// Demo Data
// ──────────────────────────────────────────────

interface DemoDriver {
  id: string
  name: string
  phone: string
  zone: string
  isOnline: boolean
  rating: number
  totalRides: number
  avatar?: string | null
  vehicle: { type: string; brand: string; model: string; plate: string; color: string }
}

interface DemoPassenger {
  id: string
  name: string
  email: string
  phone: string
  totalRides: number
  lastRide: string
  isBlocked: boolean
}

interface DemoRide extends Omit<Ride, "passenger" | "driver" | "vehicle"> {
  passengerName: string
  driverName: string | null
  vehicleType: string | null
}

const demoRides: DemoRide[] = [
  { id: "ride-001", status: "completed", passengerId: "p-001", driverId: "d-001", vehicleId: "v-001", pickupAddress: "Almamya, Kaloum", pickupLat: 9.5092, pickupLng: -13.7122, pickupZone: "Kaloum", dropoffAddress: "Kipé, Ratoma", dropoffLat: 9.6350, dropoffLng: -13.6280, dropoffZone: "Ratoma", estimatedFare: 25000, actualFare: 27500, distance: 12.5, duration: 35, passengerRating: 5, driverRating: 4, passengerNote: "Excellent chauffeur", driverNote: "Passager agréable", startedAt: "2025-01-15T08:30:00", completedAt: "2025-01-15T09:05:00", cancelledAt: null, createdAt: "2025-01-15T08:25:00", passengerName: "Abdoulaye Camara", driverName: "Mamadou Diallo", vehicleType: "standard" },
  { id: "ride-002", status: "completed", passengerId: "p-002", driverId: "d-002", vehicleId: "v-002", pickupAddress: "Madina, Matoto", pickupLat: 9.5850, pickupLng: -13.5830, pickupZone: "Matoto", dropoffAddress: "Boulbinet, Kaloum", dropoffLat: 9.5100, dropoffLng: -13.7200, dropoffZone: "Kaloum", estimatedFare: 35000, actualFare: 38000, distance: 18.3, duration: 45, passengerRating: 5, driverRating: 5, passengerNote: null, driverNote: "Bon trajet", startedAt: "2025-01-15T09:15:00", completedAt: "2025-01-15T10:00:00", cancelledAt: null, createdAt: "2025-01-15T09:10:00", passengerName: "Fatoumata Bah", driverName: "Ibrahim Sylla", vehicleType: "premium" },
  { id: "ride-003", status: "in_progress", passengerId: "p-003", driverId: "d-003", vehicleId: "v-003", pickupAddress: "Cosa, Dixinn", pickupLat: 9.5450, pickupLng: -13.6750, pickupZone: "Dixinn", dropoffAddress: "Hamdallaye, Matam", dropoffLat: 9.5600, pickupLng: -13.6500, dropoffZone: "Matam", estimatedFare: 15000, actualFare: null, distance: null, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: null, startedAt: "2025-01-15T10:30:00", completedAt: null, cancelledAt: null, createdAt: "2025-01-15T10:25:00", passengerName: "Ousmane Condé", driverName: "Sekou Touré", vehicleType: "standard" },
  { id: "ride-004", status: "pending", passengerId: "p-004", driverId: null, vehicleId: null, pickupAddress: "Marché Niger, Kaloum", pickupLat: 9.5070, pickupLng: -13.7130, pickupZone: "Kaloum", dropoffAddress: "La Voie, Dixinn", dropoffLat: 9.5400, dropoffLng: -13.6700, dropoffZone: "Dixinn", estimatedFare: 12000, actualFare: null, distance: null, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: null, startedAt: null, completedAt: null, cancelledAt: null, createdAt: "2025-01-15T10:45:00", passengerName: "Mariama Diallo", driverName: null, vehicleType: null },
  { id: "ride-005", status: "completed", passengerId: "p-005", driverId: "d-004", vehicleId: "v-004", pickupAddress: "Coléah, Ratoma", pickupLat: 9.6200, pickupLng: -13.6200, pickupZone: "Ratoma", dropoffAddress: "Kaloum, Centre-ville", dropoffLat: 9.5092, dropoffLng: -13.7122, dropoffZone: "Kaloum", estimatedFare: 30000, actualFare: 32000, distance: 15.7, duration: 40, passengerRating: 4, driverRating: 5, passengerNote: "Très bien", driverNote: null, startedAt: "2025-01-14T14:00:00", completedAt: "2025-01-14T14:40:00", cancelledAt: null, createdAt: "2025-01-14T13:55:00", passengerName: "Alpha Barry", driverName: "Moussa Keita", vehicleType: "standard" },
  { id: "ride-006", status: "cancelled", passengerId: "p-006", driverId: "d-005", vehicleId: "v-005", pickupAddress: "Bambéto, Ratoma", pickupLat: 9.6400, pickupLng: -13.6100, pickupZone: "Ratoma", dropoffAddress: "Enco 5, Matoto", dropoffLat: 9.5900, pickupLng: -13.5900, dropoffZone: "Matoto", estimatedFare: 20000, actualFare: null, distance: null, duration: null, passengerRating: null, driverRating: null, passengerNote: "Trop long d'attendre", driverNote: null, startedAt: null, completedAt: null, cancelledAt: "2025-01-14T16:30:00", createdAt: "2025-01-14T16:00:00", passengerName: "Aissatou Soumah", driverName: "Younoussa Bah", vehicleType: "van" },
  { id: "ride-007", status: "completed", passengerId: "p-001", driverId: "d-006", vehicleId: "v-006", pickupAddress: "Sept Niveaux, Kaloum", pickupLat: 9.5120, pickupLng: -13.7100, pickupZone: "Kaloum", dropoffAddress: "Cité du commerce, Matam", dropoffLat: 9.5550, dropoffLng: -13.6550, dropoffZone: "Matam", estimatedFare: 18000, actualFare: 19000, distance: 8.2, duration: 22, passengerRating: 5, driverRating: 5, passengerNote: null, driverNote: null, startedAt: "2025-01-14T08:00:00", completedAt: "2025-01-14T08:22:00", cancelledAt: null, createdAt: "2025-01-14T07:55:00", passengerName: "Abdoulaye Camara", driverName: "Aboubacar Camara", vehicleType: "premium" },
  { id: "ride-008", status: "accepted", passengerId: "p-002", driverId: "d-007", vehicleId: "v-007", pickupAddress: "Gbessia, Matoto", pickupLat: 9.6000, pickupLng: -13.5700, pickupZone: "Matoto", dropoffAddress: "Kipé, Ratoma", dropoffLat: 9.6350, dropoffLng: -13.6280, dropoffZone: "Ratoma", estimatedFare: 28000, actualFare: null, distance: null, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: null, startedAt: null, completedAt: null, cancelledAt: null, createdAt: "2025-01-15T11:00:00", passengerName: "Fatoumata Bah", driverName: "Lamine Diabaté", vehicleType: "standard" },
  { id: "ride-009", status: "completed", passengerId: "p-003", driverId: "d-001", vehicleId: "v-001", pickupAddress: "Almamya, Kaloum", pickupLat: 9.5092, pickupLng: -13.7122, pickupZone: "Kaloum", dropoffAddress: "Madina, Matoto", dropoffLat: 9.5850, pickupLng: -13.5830, dropoffZone: "Matoto", estimatedFare: 32000, actualFare: 35000, distance: 16.8, duration: 42, passengerRating: 4, driverRating: 4, passengerNote: null, driverNote: "Trajet normal", startedAt: "2025-01-13T17:00:00", completedAt: "2025-01-13T17:42:00", cancelledAt: null, createdAt: "2025-01-13T16:55:00", passengerName: "Ousmane Condé", driverName: "Mamadou Diallo", vehicleType: "standard" },
  { id: "ride-010", status: "completed", passengerId: "p-004", driverId: "d-002", vehicleId: "v-002", pickupAddress: "Riviera, Ratoma", pickupLat: 9.6300, pickupLng: -13.6350, pickupZone: "Ratoma", dropoffAddress: "Kaloum Port", dropoffLat: 9.5050, pickupLng: -13.7250, dropoffZone: "Kaloum", estimatedFare: 28000, actualFare: 29500, distance: 14.1, duration: 38, passengerRating: 5, driverRating: 5, passengerNote: "Super service", driverNote: null, startedAt: "2025-01-13T09:30:00", completedAt: "2025-01-13T10:08:00", cancelledAt: null, createdAt: "2025-01-13T09:25:00", passengerName: "Mariama Diallo", driverName: "Ibrahim Sylla", vehicleType: "premium" },
  { id: "ride-011", status: "cancelled", passengerId: "p-005", driverId: null, vehicleId: null, pickupAddress: "Tombolia, Matam", pickupLat: 9.5520, pickupLng: -13.6620, pickupZone: "Matam", dropoffAddress: "Lambanyi, Ratoma", dropoffLat: 9.6450, pickupLng: -13.6150, dropoffZone: "Ratoma", estimatedFare: 15000, actualFare: null, distance: null, duration: null, passengerRating: null, driverRating: null, passengerNote: "Annulé par le passager", driverNote: null, startedAt: null, completedAt: null, cancelledAt: "2025-01-12T15:20:00", createdAt: "2025-01-12T15:00:00", passengerName: "Alpha Barry", driverName: null, vehicleType: null },
  { id: "ride-012", status: "completed", passengerId: "p-006", driverId: "d-003", vehicleId: "v-003", pickupAddress: "Kipé, Ratoma", pickupLat: 9.6350, pickupLng: -13.6280, pickupZone: "Ratoma", dropoffAddress: "Belle Vue, Dixinn", dropoffLat: 9.5350, pickupLng: -13.6800, dropoffZone: "Dixinn", estimatedFare: 20000, actualFare: 21000, distance: 9.5, duration: 25, passengerRating: 4, driverRating: 4, passengerNote: null, driverNote: null, startedAt: "2025-01-12T11:00:00", completedAt: "2025-01-12T11:25:00", cancelledAt: null, createdAt: "2025-01-12T10:55:00", passengerName: "Aissatou Soumah", driverName: "Sekou Touré", vehicleType: "standard" },
  { id: "ride-013", status: "in_progress", passengerId: "p-007", driverId: "d-008", vehicleId: "v-008", pickupAddress: "Conakry International Airport", pickupLat: 9.5900, pickupLng: -13.5700, pickupZone: "Matoto", dropoffAddress: "Novotel, Kaloum", dropoffLat: 9.5050, pickupLng: -13.7150, dropoffZone: "Kaloum", estimatedFare: 45000, actualFare: null, distance: null, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: null, startedAt: "2025-01-15T12:00:00", completedAt: null, cancelledAt: null, createdAt: "2025-01-15T11:50:00", passengerName: "Kadiatou Bangoura", driverName: "Fal Diallo", vehicleType: "premium" },
  { id: "ride-014", status: "completed", passengerId: "p-008", driverId: "d-004", vehicleId: "v-004", pickupAddress: "Dar Es Salam, Ratoma", pickupLat: 9.6150, pickupLng: -13.6250, pickupZone: "Ratoma", dropoffAddress: "Madina, Matoto", dropoffLat: 9.5850, pickupLng: -13.5830, dropoffZone: "Matoto", estimatedFare: 22000, actualFare: 24000, distance: 11.3, duration: 30, passengerRating: 5, driverRating: 5, passengerNote: null, driverNote: null, startedAt: "2025-01-11T07:30:00", completedAt: "2025-01-11T08:00:00", cancelledAt: null, createdAt: "2025-01-11T07:25:00", passengerName: "Sékou Conde", driverName: "Moussa Keita", vehicleType: "standard" },
  { id: "ride-015", status: "pending", passengerId: "p-009", driverId: null, vehicleId: null, pickupAddress: "Tombo, Kaloum", pickupLat: 9.5000, pickupLng: -13.7300, pickupZone: "Kaloum", dropoffAddress: "Simbaya, Matoto", dropoffLat: 9.5700, pickupLng: -13.5750, dropoffZone: "Matoto", estimatedFare: 38000, actualFare: null, distance: null, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: null, startedAt: null, completedAt: null, cancelledAt: null, createdAt: "2025-01-15T12:15:00", passengerName: "Fanta Camara", driverName: null, vehicleType: null },
  { id: "ride-016", status: "completed", passengerId: "p-010", driverId: "d-005", vehicleId: "v-005", pickupAddress: "Capitale, Dixinn", pickupLat: 9.5400, pickupLng: -13.6800, pickupZone: "Dixinn", dropoffAddress: "Kipé Golf, Ratoma", dropoffLat: 9.6400, pickupLng: -13.6100, dropoffZone: "Ratoma", estimatedFare: 18000, actualFare: 18500, distance: 9.0, duration: 24, passengerRating: 5, driverRating: 4, passengerNote: "Ponctuel", driverNote: null, startedAt: "2025-01-10T16:00:00", completedAt: "2025-01-10T16:24:00", cancelledAt: null, createdAt: "2025-01-10T15:55:00", passengerName: "Ibrahima Sow", driverName: "Younoussa Bah", vehicleType: "van" },
  { id: "ride-017", status: "accepted", passengerId: "p-011", driverId: "d-006", vehicleId: "v-006", pickupAddress: "Matam, Marché", pickupLat: 9.5580, pickupLng: -13.6600, pickupZone: "Matam", dropoffAddress: "Cosa, Dixinn", dropoffLat: 9.5450, pickupLng: -13.6750, dropoffZone: "Dixinn", estimatedFare: 10000, actualFare: null, distance: null, duration: null, passengerRating: null, driverRating: null, passengerNote: null, driverNote: null, startedAt: null, completedAt: null, cancelledAt: null, createdAt: "2025-01-15T12:20:00", passengerName: "Hawa Baldé", driverName: "Aboubacar Camara", vehicleType: "standard" },
  { id: "ride-018", status: "completed", passengerId: "p-012", driverId: "d-007", vehicleId: "v-007", pickupAddress: "Cameroun, Matoto", pickupLat: 9.5950, pickupLng: -13.5600, pickupZone: "Matoto", dropoffAddress: "Centre-ville, Kaloum", dropoffLat: 9.5092, pickupLng: -13.7122, dropoffZone: "Kaloum", estimatedFare: 42000, actualFare: 45000, distance: 20.5, duration: 55, passengerRating: 4, driverRating: 5, passengerNote: null, driverNote: "Long trajet mais bon", startedAt: "2025-01-09T06:30:00", completedAt: "2025-01-09T07:25:00", cancelledAt: null, createdAt: "2025-01-09T06:20:00", passengerName: "Mamadou Lamarana", driverName: "Lamine Diabaté", vehicleType: "premium" },
]

const demoDrivers: DemoDriver[] = [
  { id: "d-001", name: "Mamadou Diallo", phone: "+224 621 00 00 01", zone: "Kaloum", isOnline: true, rating: 4.8, totalRides: 342, vehicle: { type: "standard", brand: "Toyota", model: "Corolla", plate: "CG-123-AB", color: "Blanc" } },
  { id: "d-002", name: "Ibrahim Sylla", phone: "+224 622 00 00 02", zone: "Matoto", isOnline: true, rating: 4.9, totalRides: 528, vehicle: { type: "premium", brand: "Mercedes", model: "C-Class", plate: "CG-456-CD", color: "Noir" } },
  { id: "d-003", name: "Sekou Touré", phone: "+224 623 00 00 03", zone: "Dixinn", isOnline: true, rating: 4.5, totalRides: 186, vehicle: { type: "standard", brand: "Hyundai", model: "Accent", plate: "CG-789-EF", color: "Argent" } },
  { id: "d-004", name: "Moussa Keita", phone: "+224 624 00 00 04", zone: "Ratoma", isOnline: false, rating: 4.7, totalRides: 275, vehicle: { type: "standard", brand: "Nissan", model: "Sunny", plate: "CG-321-GH", color: "Bleu" } },
  { id: "d-005", name: "Younoussa Bah", phone: "+224 625 00 00 05", zone: "Ratoma", isOnline: true, rating: 4.3, totalRides: 98, vehicle: { type: "van", brand: "Toyota", model: "Hiace", plate: "CG-654-IJ", color: "Blanc" } },
  { id: "d-006", name: "Aboubacar Camara", phone: "+224 626 00 00 06", zone: "Matam", isOnline: true, rating: 4.6, totalRides: 210, vehicle: { type: "premium", brand: "Audi", model: "A4", plate: "CG-987-KL", color: "Gris" } },
  { id: "d-007", name: "Lamine Diabaté", phone: "+224 627 00 00 07", zone: "Matoto", isOnline: false, rating: 4.4, totalRides: 157, vehicle: { type: "standard", brand: "Kia", model: "Rio", plate: "CG-147-MN", color: "Rouge" } },
  { id: "d-008", name: "Fal Diallo", phone: "+224 628 00 00 08", zone: "Matoto", isOnline: true, rating: 4.9, totalRides: 612, vehicle: { type: "premium", brand: "BMW", model: "3 Series", plate: "CG-258-OP", color: "Noir" } },
]

const demoPassengers: DemoPassenger[] = [
  { id: "p-001", name: "Abdoulaye Camara", email: "abdoulaye.c@email.com", phone: "+224 661 00 00 01", totalRides: 24, lastRide: "2025-01-15T09:05:00", isBlocked: false },
  { id: "p-002", name: "Fatoumata Bah", email: "fatoumata.b@email.com", phone: "+224 662 00 00 02", totalRides: 18, lastRide: "2025-01-15T11:00:00", isBlocked: false },
  { id: "p-003", name: "Ousmane Condé", email: "ousmane.c@email.com", phone: "+224 663 00 00 03", totalRides: 12, lastRide: "2025-01-15T10:30:00", isBlocked: false },
  { id: "p-004", name: "Mariama Diallo", email: "mariama.d@email.com", phone: "+224 664 00 00 04", totalRides: 8, lastRide: "2025-01-13T10:08:00", isBlocked: false },
  { id: "p-005", name: "Alpha Barry", email: "alpha.b@email.com", phone: "+224 665 00 00 05", totalRides: 15, lastRide: "2025-01-14T14:40:00", isBlocked: false },
  { id: "p-006", name: "Aissatou Soumah", email: "aissatou.s@email.com", phone: "+224 666 00 00 06", totalRides: 6, lastRide: "2025-01-12T11:25:00", isBlocked: true },
  { id: "p-007", name: "Kadiatou Bangoura", email: "kadiatou.b@email.com", phone: "+224 667 00 00 07", totalRides: 32, lastRide: "2025-01-15T12:00:00", isBlocked: false },
  { id: "p-008", name: "Sékou Conde", email: "sekou.c@email.com", phone: "+224 668 00 00 08", totalRides: 4, lastRide: "2025-01-11T08:00:00", isBlocked: false },
  { id: "p-009", name: "Fanta Camara", email: "fanta.c@email.com", phone: "+224 669 00 00 09", totalRides: 1, lastRide: "2025-01-15T12:15:00", isBlocked: false },
  { id: "p-010", name: "Ibrahima Sow", email: "ibrahima.s@email.com", phone: "+224 670 00 00 10", totalRides: 21, lastRide: "2025-01-10T16:24:00", isBlocked: false },
  { id: "p-011", name: "Hawa Baldé", email: "hawa.b@email.com", phone: "+224 671 00 00 11", totalRides: 9, lastRide: "2025-01-15T12:20:00", isBlocked: false },
  { id: "p-012", name: "Mamadou Lamarana", email: "mamadou.l@email.com", phone: "+224 672 00 00 12", totalRides: 45, lastRide: "2025-01-09T07:25:00", isBlocked: false },
]

const demoZones: (Zone & { activeRides: number; activeDrivers: number; description: string })[] = [
  { id: "z-001", name: "Kaloum", nameFr: "Kaloum", lat: 9.5092, lng: -13.7122, radius: 3.5, activeRides: 5, activeDrivers: 2, description: "Centre-ville, siège gouvernemental, quartier des affaires" },
  { id: "z-002", name: "Dixinn", nameFr: "Dixinn", lat: 9.5450, lng: -13.6750, radius: 3.0, activeRides: 3, activeDrivers: 1, description: "Zone résidentielle, ambassades, universités" },
  { id: "z-003", name: "Matam", nameFr: "Matam", lat: 9.5580, lng: -13.6600, radius: 2.5, activeRides: 2, activeDrivers: 1, description: "Zone commerciale, marché central, artisanat" },
  { id: "z-004", name: "Ratoma", nameFr: "Ratoma", lat: 9.6300, lng: -13.6250, radius: 5.0, activeRides: 4, activeDrivers: 2, description: "Grande zone résidentielle, Kipé, Cameroun" },
  { id: "z-005", name: "Matoto", nameFr: "Matoto", lat: 9.5850, lng: -13.5830, radius: 6.0, activeRides: 4, activeDrivers: 3, description: "Aéroport international, Gbessia, Madina" },
]

const revenueChartData = [
  { day: "Lun", revenue: 2500000 },
  { day: "Mar", revenue: 3100000 },
  { day: "Mer", revenue: 2800000 },
  { day: "Jeu", revenue: 3500000 },
  { day: "Ven", revenue: 4200000 },
  { day: "Sam", revenue: 1800000 },
  { day: "Dim", revenue: 1500000 },
]

// ──────────────────────────────────────────────
// Navigation items
// ──────────────────────────────────────────────

const navItems = [
  { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboard },
  { id: "rides", label: "Courses", icon: Car },
  { id: "drivers", label: "Chauffeurs", icon: UserCheck },
  { id: "passengers", label: "Passagers", icon: Users },
  { id: "zones", label: "Zones", icon: Map },
  { id: "settings", label: "Paramètres", icon: Settings },
  { id: "monitoring", label: "Monitoring", icon: Activity },
] as const

type NavItem = (typeof navItems)[number]["id"]

// ──────────────────────────────────────────────
// Sub-components
// ──────────────────────────────────────────────

function StatusBadge({ status }: { status: RideStatus }) {
  const cfg = statusConfig[status]
  return (
    <Badge variant="secondary" className={cn("gap-1.5 font-medium text-xs", cfg.bg, cfg.color)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", cfg.dot)} />
      {cfg.label}
    </Badge>
  )
}

function TimelineItem({
  icon,
  label,
  time,
  active,
  color,
}: {
  icon: React.ReactNode
  label: string
  time: string
  active?: boolean
  color?: string
}) {
  return (
    <div className={cn("flex items-center gap-2 text-sm", active ? "text-foreground" : "text-muted-foreground")}>
      <span className={cn("flex items-center justify-center h-6 w-6 rounded-full bg-muted", color)}>
        {icon}
      </span>
      <div className="flex-1 flex items-center justify-between">
        <span>{label}</span>
        <span className="text-xs text-muted-foreground">{time}</span>
      </div>
    </div>
  )
}

// ──────────────────────────────────────────────
// Sidebar (shared between desktop and mobile)
// ──────────────────────────────────────────────

function SidebarContent({
  activeTab,
  onTabChange,
  userName,
  onLogout,
}: {
  activeTab: NavItem
  onTabChange: (id: NavItem) => void
  userName: string
  onLogout: () => void
}) {
  return (
    <div className="flex h-full flex-col bg-card">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-border">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl mova-gradient">
          <Car className="h-5 w-5 text-white" />
        </div>
        <div>
          <h1 className="text-lg font-bold tracking-tight mova-gradient-text">MOVA</h1>
          <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-widest">Admin Panel</p>
        </div>
      </div>

      {/* Nav items */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-emerald-500 text-white shadow-sm shadow-emerald-500/25"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="h-4.5 w-4.5" />
                {item.label}
              </button>
            )
          })}
        </nav>
      </ScrollArea>

      {/* User info */}
      <div className="border-t border-border px-4 py-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9">
            <AvatarFallback className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400 text-xs font-bold">
              {getInitials(userName)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{userName}</p>
            <Badge variant="secondary" className="mt-0.5 text-[10px] px-1.5 py-0 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
              <Shield className="h-2.5 w-2.5 mr-1" />
              Administrateur
            </Badge>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-red-500"
            onClick={onLogout}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}

// ──────────────────────────────────────────────
// Main Component
// ──────────────────────────────────────────────

export default function AdminView() {
  const {
    user,
    setStats,
    setAllRides,
    setAllDrivers,
    setAllPassengers,
    setZones,
    setView,
    logout,
    setIsLoading,
  } = useAppStore()

  const [activeTab, setActiveTab] = useState<NavItem>("dashboard")
  const [mobileOpen, setMobileOpen] = useState(false)
  const [now, setNow] = useState(new Date())

  // Rides tab state
  const [rideSearch, setRideSearch] = useState("")
  const [rideStatusFilter, setRideStatusFilter] = useState<string>("all")
  const [rideZoneFilter, setRideZoneFilter] = useState<string>("all")
  const [ridePage, setRidePage] = useState(1)
  const RIDE_PAGE_SIZE = 8

  // Drivers tab state
  const [driverSearch, setDriverSearch] = useState("")
  const [driverZoneFilter, setDriverZoneFilter] = useState<string>("all")
  const [driverOnlineFilter, setDriverOnlineFilter] = useState<"all" | "online" | "offline">("all")

  // Passengers tab state
  const [passengerSearch, setPassengerSearch] = useState("")

  // Zones tab state
  const [zoneStates, setZoneStates] = useState<Record<string, boolean>>(
    Object.fromEntries(demoZones.map((z) => [z.id, true]))
  )

  // Settings tab state
  const [settings, setSettings] = useState({
    platformName: "MOVA",
    contactEmail: "contact@mova.gn",
    supportPhone: "+224 622 00 00 00",
    baseFareStandard: 5000,
    baseFarePremium: 10000,
    baseFareVan: 8000,
    perKmRateStandard: 1200,
    perKmRatePremium: 1800,
    perKmRateVan: 1000,
    notifyNewRide: true,
    notifyDriverOnline: true,
    notifyPayment: true,
    notifyAlerts: true,
  })

  // Dialog state
  const [selectedRide, setSelectedRide] = useState<DemoRide | null>(null)
  const [selectedDriver, setSelectedDriver] = useState<DemoDriver | null>(null)
  const [selectedPassenger, setSelectedPassenger] = useState<DemoPassenger | null>(null)
  const [alertDialog, setAlertDialog] = useState<{ open: boolean; type: string; target: string | null }>({
    open: false,
    type: "",
    target: null,
  })

  // Clock
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60000)
    return () => clearInterval(interval)
  }, [])

  // Load demo data on mount
  useEffect(() => {
    setIsLoading(true)
    const completedRides = demoRides.filter((r) => r.status === "completed")
    const totalRevenue = completedRides.reduce((sum, r) => sum + (r.actualFare || 0), 0)
    const avgRating = completedRides.length
      ? completedRides.reduce((sum, r) => sum + (r.driverRating || 0), 0) / completedRides.length
      : 0

    setStats({
      totalRides: 1247,
      activeDrivers: demoDrivers.filter((d) => d.isOnline).length,
      totalPassengers: demoPassengers.length,
      totalRevenue: 18750000,
      averageRating: 4.87,
    })

    setAllRides(demoRides as unknown as Ride[])
    setAllDrivers(
      demoDrivers.map((d) => ({
        id: d.id,
        name: d.name,
        email: "",
        phone: d.phone,
        role: "driver" as const,
        avatar: null,
        isOnline: d.isOnline,
        rating: d.rating,
        totalRides: d.totalRides,
        zone: d.zone,
        currentLat: null,
        currentLng: null,
      }))
    )
    setAllPassengers(
      demoPassengers.map((p) => ({
        id: p.id,
        name: p.name,
        email: p.email,
        phone: p.phone,
        role: "passenger" as const,
        avatar: null,
        isOnline: false,
        rating: 0,
        totalRides: p.totalRides,
        zone: null,
        currentLat: null,
        currentLng: null,
      }))
    )
    setZones(demoZones.map(({ activeRides, activeDrivers, description, ...z }) => z))

    setTimeout(() => setIsLoading(false), 500)
  }, [setStats, setAllRides, setAllDrivers, setAllPassengers, setZones, setIsLoading])

  // ── Derived data ──

  const filteredRides = useMemo(() => {
    return demoRides.filter((ride) => {
      if (rideSearch) {
        const q = rideSearch.toLowerCase()
        const match =
          ride.id.toLowerCase().includes(q) ||
          ride.passengerName.toLowerCase().includes(q) ||
          (ride.driverName && ride.driverName.toLowerCase().includes(q))
        if (!match) return false
      }
      if (rideStatusFilter !== "all" && ride.status !== rideStatusFilter) return false
      if (rideZoneFilter !== "all" && ride.pickupZone !== rideZoneFilter && ride.dropoffZone !== rideZoneFilter)
        return false
      return true
    })
  }, [rideSearch, rideStatusFilter, rideZoneFilter])

  const pagedRides = filteredRides.slice((ridePage - 1) * RIDE_PAGE_SIZE, ridePage * RIDE_PAGE_SIZE)
  const rideTotalPages = Math.max(1, Math.ceil(filteredRides.length / RIDE_PAGE_SIZE))

  const filteredDrivers = useMemo(() => {
    return demoDrivers.filter((d) => {
      if (driverSearch) {
        const q = driverSearch.toLowerCase()
        if (!d.name.toLowerCase().includes(q) && !d.phone.includes(q)) return false
      }
      if (driverZoneFilter !== "all" && d.zone !== driverZoneFilter) return false
      if (driverOnlineFilter === "online" && !d.isOnline) return false
      if (driverOnlineFilter === "offline" && d.isOnline) return false
      return true
    })
  }, [driverSearch, driverZoneFilter, driverOnlineFilter])

  const filteredPassengers = useMemo(() => {
    if (!passengerSearch) return demoPassengers
    const q = passengerSearch.toLowerCase()
    return demoPassengers.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.phone.includes(q)
    )
  }, [passengerSearch])

  const rideDistData = useMemo(() => {
    const counts: Record<string, number> = { completed: 0, in_progress: 0, cancelled: 0, pending: 0, accepted: 0 }
    demoRides.forEach((r) => {
      if (r.status in counts) counts[r.status]++
    })
    return Object.entries(counts)
      .filter(([, v]) => v > 0)
      .map(([name, value]) => ({ name, value }))
  }, [])

  const recentActivity = demoRides.slice(0, 5)

  // ── Handlers ──

  const handleCancelRide = (rideId: string) => {
    toast.success(`Course ${rideId} annulée avec succès`)
    setAlertDialog({ open: false, type: "", target: null })
  }

  const handleToggleDriver = (driverId: string) => {
    toast.success("Statut du chauffeur mis à jour")
    setAlertDialog({ open: false, type: "", target: null })
  }

  const handleDeleteDriver = (driverId: string) => {
    toast.success("Chauffeur supprimé")
    setAlertDialog({ open: false, type: "", target: null })
  }

  const handleTogglePassengerBlock = (passengerId: string) => {
    toast.success("Statut du passager mis à jour")
    setAlertDialog({ open: false, type: "", target: null })
  }

  const handleSaveSettings = () => {
    toast.success("Paramètres sauvegardés avec succès")
  }

  const handleLogout = () => {
    logout()
    toast.info("Déconnexion réussie")
  }

  const handleAssignDriver = (rideId: string) => {
    toast.success("Chauffeur assigné à la course")
  }

  const handleTabChange = (id: NavItem) => {
    // Navigate to monitoring standalone view via the store
    if (id === 'monitoring') {
      setView('monitoring')
      setMobileOpen(false)
      return
    }
    setActiveTab(id)
    setMobileOpen(false)
  }

  // ──────────────────────────────────────────────
  // Render
  // ──────────────────────────────────────────────

  return (
    <div className="flex h-screen w-full overflow-hidden bg-muted/30">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-64 flex-shrink-0 border-r border-border">
        <SidebarContent activeTab={activeTab} onTabChange={handleTabChange} userName={user?.name || "Admin MOVA"} onLogout={handleLogout} />
      </aside>

      {/* Mobile sidebar */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-64 p-0">
          <SheetTitle className="sr-only">Menu de navigation</SheetTitle>
          <SidebarContent activeTab={activeTab} onTabChange={handleTabChange} userName={user?.name || "Admin MOVA"} onLogout={handleLogout} />
        </SheetContent>
      </Sheet>

      {/* Main content */}
      <main className="flex-1 overflow-hidden flex flex-col">
        {/* Mobile header */}
        <div className="lg:hidden flex items-center gap-3 border-b border-border bg-card px-4 py-3">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setMobileOpen(true)}>
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg mova-gradient">
              <Car className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold mova-gradient-text">MOVA</span>
          </div>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-4 md:p-6 lg:p-8 max-w-7xl mx-auto w-full">
            {/* ─── DASHBOARD TAB ─── */}
            {activeTab === "dashboard" && (
              <div className="space-y-6">
                {/* Welcome banner */}
                <Card className="mova-gradient overflow-hidden">
                  <CardContent className="p-6 md:p-8">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      <div>
                        <h2 className="text-2xl md:text-3xl font-bold text-white">
                          Bonjour, {user?.name || "Admin"} 👋
                        </h2>
                        <p className="text-emerald-100/80 mt-1 capitalize">{fullFrenchDate()}</p>
                      </div>
                      <div className="flex items-center gap-2 bg-white/15 rounded-xl px-4 py-2 backdrop-blur-sm">
                        <Clock className="h-4 w-4 text-white/80" />
                        <span className="text-white font-medium text-sm">{currentTime()}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Total rides */}
                  <Card className="mova-card-hover">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/30">
                          <Car className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-sm font-medium">
                          <TrendingUp className="h-3.5 w-3.5" />
                          <span>+12.5%</span>
                        </div>
                      </div>
                      <div className="mt-3">
                        <p className="text-2xl font-bold">1 247</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Courses totales</p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Active drivers */}
                  <Card className="mova-card-hover">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/30">
                          <Users className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                        </div>
                        <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400 text-sm font-medium">
                          <Activity className="h-3.5 w-3.5" />
                          <span>En ligne</span>
                        </div>
                      </div>
                      <div className="mt-3">
                        <p className="text-2xl font-bold">
                          {demoDrivers.filter((d) => d.isOnline).length}
                          <span className="text-base font-normal text-muted-foreground">/{demoDrivers.length}</span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">Chauffeurs actifs</p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Revenue */}
                  <Card className="mova-card-hover">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-900/30">
                          <Banknote className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                        </div>
                        <div className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 text-sm font-medium">
                          <TrendingUp className="h-3.5 w-3.5" />
                          <span>+8.2%</span>
                        </div>
                      </div>
                      <div className="mt-3">
                        <p className="text-xl font-bold">18 750 000</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Revenus (mois) · GNF</p>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Rating */}
                  <Card className="mova-card-hover">
                    <CardContent className="p-5">
                      <div className="flex items-center justify-between">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/30">
                          <Star className="h-5 w-5 text-amber-600 dark:text-amber-400 fill-amber-500" />
                        </div>
                        <div className="flex items-center gap-1 text-amber-600 dark:text-amber-400 text-sm font-medium">
                          <TrendingUp className="h-3.5 w-3.5" />
                          <span>+0.12</span>
                        </div>
                      </div>
                      <div className="mt-3">
                        <p className="text-2xl font-bold">4.87</p>
                        <p className="text-xs text-muted-foreground mt-0.5">Note moyenne</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Charts row */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* Revenue chart */}
                  <Card className="lg:col-span-2">
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-base font-semibold">Revenus — 7 derniers jours</CardTitle>
                          <CardDescription>Chiffre d&apos;affaires quotidien en GNF</CardDescription>
                        </div>
                        <Badge variant="secondary" className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-xs">
                          <DollarSign className="h-3 w-3 mr-1" />
                          Total: 19 400 000 GNF
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <ChartContainer config={revenueChartConfig} className="h-[280px] w-full">
                        <BarChart data={revenueChartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                          <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 11 }}
                            tickFormatter={(v) => `${(v / 1000000).toFixed(1)}M`}
                          />
                          <ChartTooltip
                            content={
                              <ChartTooltipContent
                                formatter={(value) => (
                                  <span className="font-mono font-medium">{formatGNF(value as number)}</span>
                                )}
                              />
                            }
                          />
                          <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ChartContainer>
                    </CardContent>
                  </Card>

                  {/* Ride distribution pie */}
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base font-semibold">Répartition des courses</CardTitle>
                      <CardDescription>Par statut actuel</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ChartContainer config={rideDistChartConfig} className="h-[200px] w-full">
                        <PieChart>
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Pie
                            data={rideDistData}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={80}
                            paddingAngle={3}
                            dataKey="value"
                            nameKey="name"
                          >
                            {rideDistData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                        </PieChart>
                      </ChartContainer>
                      <div className="flex flex-wrap gap-2 mt-2 justify-center">
                        {rideDistData.map((entry, index) => {
                          const cfg = statusConfig[entry.name as RideStatus]
                          return cfg ? (
                            <div key={entry.name} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }} />
                              {cfg.label} ({entry.value})
                            </div>
                          ) : null
                        })}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Recent activity */}
                <Card>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-base font-semibold">Activité récente</CardTitle>
                        <CardDescription>Les 5 dernières courses</CardDescription>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="text-xs h-8"
                        onClick={() => setActiveTab("rides")}
                      >
                        Voir tout
                        <ArrowRight className="h-3 w-3 ml-1" />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs">ID</TableHead>
                          <TableHead className="text-xs">Passager</TableHead>
                          <TableHead className="text-xs hidden sm:table-cell">Trajet</TableHead>
                          <TableHead className="text-xs">Statut</TableHead>
                          <TableHead className="text-xs hidden md:table-cell">Tarif</TableHead>
                          <TableHead className="text-xs hidden sm:table-cell">Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {recentActivity.map((ride) => (
                          <TableRow
                            key={ride.id}
                            className="cursor-pointer hover:bg-muted/50"
                            onClick={() => setSelectedRide(ride)}
                          >
                            <TableCell className="text-xs font-mono">{ride.id.slice(0, 9)}</TableCell>
                            <TableCell className="text-xs font-medium">{ride.passengerName}</TableCell>
                            <TableCell className="text-xs hidden sm:table-cell">
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <span className="truncate max-w-[100px]">{ride.pickupZone}</span>
                                <ArrowRight className="h-3 w-3 flex-shrink-0" />
                                <span className="truncate max-w-[100px]">{ride.dropoffZone}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <StatusBadge status={ride.status} />
                            </TableCell>
                            <TableCell className="text-xs hidden md:table-cell font-mono">
                              {ride.actualFare ? formatGNF(ride.actualFare) : formatGNF(ride.estimatedFare)}
                            </TableCell>
                            <TableCell className="text-xs hidden sm:table-cell text-muted-foreground">
                              {formatDate(ride.createdAt)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ─── RIDES TAB ─── */}
            {activeTab === "rides" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold">Gestion des Courses</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {filteredRides.length} course{filteredRides.length !== 1 ? "s" : ""} trouvée{filteredRides.length !== 1 ? "s" : ""}
                  </p>
                </div>

                {/* Filters */}
                <Card>
                  <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Rechercher par ID, passager, chauffeur..."
                          className="pl-9 h-9 text-sm"
                          value={rideSearch}
                          onChange={(e) => {
                            setRideSearch(e.target.value)
                            setRidePage(1)
                          }}
                        />
                      </div>
                      <Select value={rideStatusFilter} onValueChange={(v) => { setRideStatusFilter(v); setRidePage(1) }}>
                        <SelectTrigger className="h-9 w-full sm:w-[160px] text-sm">
                          <SelectValue placeholder="Statut" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Tous les statuts</SelectItem>
                          <SelectItem value="pending">En attente</SelectItem>
                          <SelectItem value="accepted">Acceptée</SelectItem>
                          <SelectItem value="in_progress">En cours</SelectItem>
                          <SelectItem value="completed">Terminée</SelectItem>
                          <SelectItem value="cancelled">Annulée</SelectItem>
                        </SelectContent>
                      </Select>
                      <Select value={rideZoneFilter} onValueChange={(v) => { setRideZoneFilter(v); setRidePage(1) }}>
                        <SelectTrigger className="h-9 w-full sm:w-[140px] text-sm">
                          <SelectValue placeholder="Zone" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Toutes les zones</SelectItem>
                          <SelectItem value="Kaloum">Kaloum</SelectItem>
                          <SelectItem value="Dixinn">Dixinn</SelectItem>
                          <SelectItem value="Matam">Matam</SelectItem>
                          <SelectItem value="Ratoma">Ratoma</SelectItem>
                          <SelectItem value="Matoto">Matoto</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>

                {/* Rides table */}
                <Card>
                  <CardContent className="p-0">
                    <div className="overflow-x-auto mova-scrollbar max-h-[500px] overflow-y-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="sticky top-0 bg-card z-10">
                            <TableHead className="text-xs">ID</TableHead>
                            <TableHead className="text-xs">Passager</TableHead>
                            <TableHead className="text-xs">Chauffeur</TableHead>
                            <TableHead className="text-xs hidden lg:table-cell">Trajet</TableHead>
                            <TableHead className="text-xs">Statut</TableHead>
                            <TableHead className="text-xs hidden md:table-cell">Tarif</TableHead>
                            <TableHead className="text-xs hidden sm:table-cell">Date</TableHead>
                            <TableHead className="text-xs w-[50px]"></TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pagedRides.length === 0 ? (
                            <TableRow>
                              <TableCell colSpan={8} className="p-0">
                                <EmptyState
                                  icon={Filter}
                                  title="Aucune donnée disponible"
                                  description="Les données apparaîtront ici"
                                  variant="subtle"
                                />
                              </TableCell>
                            </TableRow>
                          ) : (
                            pagedRides.map((ride) => (
                              <TableRow key={ride.id} className="hover:bg-muted/50">
                                <TableCell className="text-xs font-mono">{ride.id.slice(0, 9)}</TableCell>
                                <TableCell className="text-xs font-medium">{ride.passengerName}</TableCell>
                                <TableCell className="text-xs text-muted-foreground">
                                  {ride.driverName || (
                                    <span className="italic text-muted-foreground/70">Non assigné</span>
                                  )}
                                </TableCell>
                                <TableCell className="text-xs hidden lg:table-cell">
                                  <div className="flex items-center gap-1 text-muted-foreground">
                                    <span className="truncate max-w-[90px]">{ride.pickupZone}</span>
                                    <ArrowRight className="h-3 w-3 flex-shrink-0" />
                                    <span className="truncate max-w-[90px]">{ride.dropoffZone}</span>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <StatusBadge status={ride.status} />
                                </TableCell>
                                <TableCell className="text-xs hidden md:table-cell font-mono">
                                  {ride.actualFare ? formatGNF(ride.actualFare) : formatGNF(ride.estimatedFare)}
                                </TableCell>
                                <TableCell className="text-xs hidden sm:table-cell text-muted-foreground">
                                  {formatDate(ride.createdAt)}
                                </TableCell>
                                <TableCell>
                                  <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                      <Button variant="ghost" size="icon" className="h-7 w-7">
                                        <MoreHorizontal className="h-4 w-4" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem onClick={() => setSelectedRide(ride)}>
                                        <Eye className="h-4 w-4 mr-2" />
                                        Voir détails
                                      </DropdownMenuItem>
                                      {(ride.status === "pending" || ride.status === "accepted") && (
                                        <DropdownMenuItem
                                          onClick={() =>
                                            setAlertDialog({ open: true, type: "cancel-ride", target: ride.id })
                                          }
                                          className="text-red-600 focus:text-red-600"
                                        >
                                          <XCircle className="h-4 w-4 mr-2" />
                                          Annuler
                                        </DropdownMenuItem>
                                      )}
                                      {ride.status === "pending" && (
                                        <DropdownMenuItem onClick={() => handleAssignDriver(ride.id)}>
                                          <UserPlus className="h-4 w-4 mr-2" />
                                          Assigner chauffeur
                                        </DropdownMenuItem>
                                      )}
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>

                    {/* Pagination */}
                    {rideTotalPages > 1 && (
                      <div className="flex items-center justify-between border-t border-border px-4 py-3">
                        <p className="text-xs text-muted-foreground">
                          Page {ridePage} sur {rideTotalPages} · {filteredRides.length} résultats
                        </p>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            disabled={ridePage <= 1}
                            onClick={() => setRidePage(ridePage - 1)}
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            disabled={ridePage >= rideTotalPages}
                            onClick={() => setRidePage(ridePage + 1)}
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ─── DRIVERS TAB ─── */}
            {activeTab === "drivers" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold">Gestion des Chauffeurs</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {demoDrivers.length} chauffeurs enregistrés · {demoDrivers.filter((d) => d.isOnline).length} en ligne
                  </p>
                </div>

                {/* Filters */}
                <Card>
                  <CardContent className="p-4">
                    <div className="flex flex-col sm:flex-row gap-3">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="Rechercher par nom ou téléphone..."
                          className="pl-9 h-9 text-sm"
                          value={driverSearch}
                          onChange={(e) => setDriverSearch(e.target.value)}
                        />
                      </div>
                      <Select value={driverZoneFilter} onValueChange={setDriverZoneFilter}>
                        <SelectTrigger className="h-9 w-full sm:w-[160px] text-sm">
                          <SelectValue placeholder="Zone" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Toutes les zones</SelectItem>
                          <SelectItem value="Kaloum">Kaloum</SelectItem>
                          <SelectItem value="Dixinn">Dixinn</SelectItem>
                          <SelectItem value="Matam">Matam</SelectItem>
                          <SelectItem value="Ratoma">Ratoma</SelectItem>
                          <SelectItem value="Matoto">Matoto</SelectItem>
                        </SelectContent>
                      </Select>
                      <div className="flex rounded-lg border border-input bg-background">
                        {(["all", "online", "offline"] as const).map((v) => (
                          <Button
                            key={v}
                            variant="ghost"
                            size="sm"
                            className={cn(
                              "h-9 text-xs rounded-none border-x border-input first:rounded-l-lg last:rounded-r-lg first:border-x-0 last:border-x-0",
                              driverOnlineFilter === v && "bg-emerald-500 text-white hover:bg-emerald-600 hover:text-white"
                            )}
                            onClick={() => setDriverOnlineFilter(v)}
                          >
                            {v === "all" ? "Tous" : v === "online" ? "En ligne" : "Hors ligne"}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Driver cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredDrivers.length === 0 ? (
                    <div className="col-span-full">
                      <Card className="border-0 shadow-sm">
                        <CardContent className="p-0">
                          <EmptyState
                            icon={UserCheck}
                            title="Aucun chauffeur trouvé"
                            description="Les données des chauffeurs apparaîtront ici"
                            variant="subtle"
                          />
                        </CardContent>
                      </Card>
                    </div>
                  ) : (
                    filteredDrivers.map((driver) => (
                      <Card key={driver.id} className="mova-card-hover">
                        <CardContent className="p-5">
                          <div className="flex items-start justify-between">
                            <div className="flex items-center gap-3">
                              <div className="relative">
                                <Avatar className="h-11 w-11">
                                  <AvatarFallback className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-sm font-bold">
                                    {getInitials(driver.name)}
                                  </AvatarFallback>
                                </Avatar>
                                <span
                                  className={cn(
                                    "absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-background",
                                    driver.isOnline ? "bg-emerald-500 mova-pulse-dot" : "bg-gray-400"
                                  )}
                                />
                              </div>
                              <div>
                                <p className="font-semibold text-sm">{driver.name}</p>
                                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                  <Phone className="h-3 w-3" />
                                  {driver.phone}
                                </p>
                              </div>
                            </div>
                            <Badge variant="secondary" className="text-xs bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400">
                              {driver.zone}
                            </Badge>
                          </div>

                          <Separator className="my-3" />

                          <div className="grid grid-cols-2 gap-3">
                            <div className="flex items-center gap-2">
                              <Car className="h-4 w-4 text-muted-foreground" />
                              <div>
                                <p className="text-xs text-muted-foreground">Courses</p>
                                <p className="text-sm font-semibold">{driver.totalRides}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                              <div>
                                <p className="text-xs text-muted-foreground">Note</p>
                                <p className="text-sm font-semibold">{driver.rating}</p>
                              </div>
                            </div>
                          </div>

                          <Separator className="my-3" />

                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Truck className="h-3.5 w-3.5" />
                            <span>
                              {driver.vehicle.brand} {driver.vehicle.model} · {driver.vehicle.plate}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1 ml-5.5">
                            <Badge variant="outline" className="text-[10px] h-5">
                              {driver.vehicle.type === "standard"
                                ? "Standard"
                                : driver.vehicle.type === "premium"
                                ? "Premium"
                                : "Van"}
                            </Badge>
                            <span>{driver.vehicle.color}</span>
                          </div>

                          <Separator className="my-3" />

                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 h-8 text-xs"
                              onClick={() => setSelectedDriver(driver)}
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              Profil
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() =>
                                setAlertDialog({ open: true, type: "toggle-driver", target: driver.id })
                              }
                            >
                              <Zap className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 text-xs text-red-500 hover:text-red-600"
                              onClick={() =>
                                setAlertDialog({ open: true, type: "delete-driver", target: driver.id })
                              }
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ─── PASSENGERS TAB ─── */}
            {activeTab === "passengers" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold">Gestion des Passagers</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {demoPassengers.length} passagers enregistrés
                  </p>
                </div>

                {/* Search */}
                <Card>
                  <CardContent className="p-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Rechercher par nom, email ou téléphone..."
                        className="pl-9 h-9 text-sm"
                        value={passengerSearch}
                        onChange={(e) => setPassengerSearch(e.target.value)}
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Passenger cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredPassengers.length === 0 ? (
                    <div className="col-span-full">
                      <Card className="border-0 shadow-sm">
                        <CardContent className="p-0">
                          <EmptyState
                            icon={Users}
                            title="Aucun passager trouvé"
                            description="Les données des passagers apparaîtront ici"
                            variant="subtle"
                          />
                        </CardContent>
                      </Card>
                    </div>
                  ) : (
                    filteredPassengers.map((passenger) => (
                      <Card key={passenger.id} className={cn("mova-card-hover", passenger.isBlocked && "opacity-60")}>
                        <CardContent className="p-5">
                          <div className="flex items-start gap-3">
                            <Avatar className="h-11 w-11">
                              <AvatarFallback className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 text-sm font-bold">
                                {getInitials(passenger.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="font-semibold text-sm truncate">{passenger.name}</p>
                                {passenger.isBlocked && (
                                  <Badge variant="secondary" className="text-[10px] bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 flex-shrink-0">
                                    <UserX className="h-2.5 w-2.5 mr-0.5" />
                                    Bloqué
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                                <Mail className="h-3 w-3" />
                                <span className="truncate">{passenger.email}</span>
                              </div>
                              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                                <Phone className="h-3 w-3" />
                                {passenger.phone}
                              </div>
                            </div>
                          </div>

                          <Separator className="my-3" />

                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <p className="text-xs text-muted-foreground">Courses totales</p>
                              <p className="text-sm font-semibold">{passenger.totalRides}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Dernière course</p>
                              <p className="text-sm font-medium">{formatDate(passenger.lastRide)}</p>
                            </div>
                          </div>

                          <Separator className="my-3" />

                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 h-8 text-xs"
                              onClick={() => setSelectedPassenger(passenger)}
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              Détails
                            </Button>
                            <Button
                              variant={passenger.isBlocked ? "outline" : "destructive"}
                              size="sm"
                              className="h-8 text-xs"
                              onClick={() =>
                                setAlertDialog({
                                  open: true,
                                  type: passenger.isBlocked ? "unblock-passenger" : "block-passenger",
                                  target: passenger.id,
                                })
                              }
                            >
                              {passenger.isBlocked ? (
                                <>
                                  <UserCheck className="h-3 w-3 mr-1" />
                                  Débloquer
                                </>
                              ) : (
                                <>
                                  <UserX className="h-3 w-3 mr-1" />
                                  Bloquer
                                </>
                              )}
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* ─── ZONES TAB ─── */}
            {activeTab === "zones" && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-2xl font-bold">Gestion des Zones</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    Communes de Conakry · Configuration des zones de couverture
                  </p>
                </div>

                {/* Zone cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {demoZones.map((zone) => {
                    const maxActivity = Math.max(...demoZones.map((z) => z.activeRides + z.activeDrivers))
                    const activity = zone.activeRides + zone.activeDrivers
                    const intensity = activity / maxActivity
                    const isActive = zoneStates[zone.id]
                    return (
                      <Card
                        key={zone.id}
                        className={cn(
                          "mova-card-hover transition-all",
                          !isActive && "opacity-50 grayscale"
                        )}
                      >
                        <CardContent className="p-5">
                          <div className="flex items-start justify-between">
                            <div>
                              <h3 className="font-bold text-base">{zone.nameFr}</h3>
                              <p className="text-xs text-muted-foreground mt-0.5">{zone.description}</p>
                            </div>
                            <div
                              className={cn(
                                "flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-full",
                                isActive
                                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400"
                                  : "bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400"
                              )}
                            >
                              <CircleDot className="h-3 w-3" />
                              {isActive ? "Active" : "Inactive"}
                            </div>
                          </div>

                          {/* Heatmap bar */}
                          <div className="mt-4">
                            <div className="flex items-center justify-between text-xs text-muted-foreground mb-1.5">
                              <span>Activité</span>
                              <span className="font-medium">{activity} unités</span>
                            </div>
                            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{
                                  width: `${Math.max(intensity * 100, 5)}%`,
                                  background: `linear-gradient(90deg, oklch(0.765 0.177 163.223), oklch(${Math.max(0.508 - intensity * 0.15, 0.35)} ${0.118 + intensity * 0.05} 165.612))`,
                                }}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-3 mt-4">
                            <div className="flex items-center gap-2">
                              <Car className="h-4 w-4 text-emerald-500" />
                              <div>
                                <p className="text-xs text-muted-foreground">Courses actives</p>
                                <p className="text-sm font-bold">{zone.activeRides}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <UserCheck className="h-4 w-4 text-amber-500" />
                              <div>
                                <p className="text-xs text-muted-foreground">Chauffeurs actifs</p>
                                <p className="text-sm font-bold">{zone.activeDrivers}</p>
                              </div>
                            </div>
                          </div>

                          <div className="mt-4">
                            <div className="flex items-center justify-between">
                              <Label className="text-xs text-muted-foreground">Zone active</Label>
                              <Switch
                                checked={isActive}
                                onCheckedChange={(checked) =>
                                  setZoneStates((prev) => ({ ...prev, [zone.id]: checked }))
                                }
                              />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>

                {/* Activity legend */}
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="font-medium text-foreground">Intensité d&apos;activité :</span>
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-12 rounded-full bg-emerald-300" />
                        <span>Élevée</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-8 rounded-full bg-emerald-500" />
                        <span>Moyenne</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="h-3 w-4 rounded-full bg-emerald-700" />
                        <span>Faible</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ─── SETTINGS TAB ─── */}
            {activeTab === "settings" && (
              <div className="space-y-6 max-w-3xl">
                <div>
                  <h2 className="text-2xl font-bold">Paramètres</h2>
                  <p className="text-sm text-muted-foreground mt-1">Configuration de la plateforme MOVA</p>
                </div>

                {/* General */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Globe className="h-4 w-4 text-emerald-500" />
                      Général
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-2">
                      <Label className="text-sm">Nom de la plateforme</Label>
                      <Input
                        value={settings.platformName}
                        onChange={(e) => setSettings({ ...settings, platformName: e.target.value })}
                        className="h-9"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label className="text-sm">Email de contact</Label>
                      <Input
                        type="email"
                        value={settings.contactEmail}
                        onChange={(e) => setSettings({ ...settings, contactEmail: e.target.value })}
                        className="h-9"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label className="text-sm">Téléphone support</Label>
                      <Input
                        value={settings.supportPhone}
                        onChange={(e) => setSettings({ ...settings, supportPhone: e.target.value })}
                        className="h-9"
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Pricing */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-amber-500" />
                      Tarification
                    </CardTitle>
                    <CardDescription>Tarifs de base en GNF</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {(["Standard", "Premium", "Van"] as const).map((type) => (
                      <div key={type} className="space-y-2">
                        <Label className="text-sm font-medium">{type}</Label>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="grid gap-1.5">
                            <Label className="text-xs text-muted-foreground">Tarif de base</Label>
                            <Input
                              type="number"
                              value={settings[`baseFare${type}` as keyof typeof settings]}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  [`baseFare${type}`]: parseInt(e.target.value) || 0,
                                })
                              }
                              className="h-9 text-sm"
                            />
                          </div>
                          <div className="grid gap-1.5">
                            <Label className="text-xs text-muted-foreground">Prix/km</Label>
                            <Input
                              type="number"
                              value={settings[`perKmRate${type}` as keyof typeof settings]}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  [`perKmRate${type}`]: parseInt(e.target.value) || 0,
                                })
                              }
                              className="h-9 text-sm"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>

                {/* Notifications */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Bell className="h-4 w-4 text-emerald-500" />
                      Notifications
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {[
                      { key: "notifyNewRide" as const, label: "Nouvelle course", desc: "Notifier lorsqu'une course est créée" },
                      { key: "notifyDriverOnline" as const, label: "Chauffeur en ligne", desc: "Notifier lorsqu'un chauffeur se connecte" },
                      { key: "notifyPayment" as const, label: "Paiement reçu", desc: "Notifier pour chaque paiement reçu" },
                      { key: "notifyAlerts" as const, label: "Alertes système", desc: "Notifications d'erreurs et avertissements" },
                    ].map((item) => (
                      <div key={item.key} className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium">{item.label}</p>
                          <p className="text-xs text-muted-foreground">{item.desc}</p>
                        </div>
                        <Switch
                          checked={settings[item.key]}
                          onCheckedChange={(checked) =>
                            setSettings({ ...settings, [item.key]: checked })
                          }
                        />
                      </div>
                    ))}
                  </CardContent>
                </Card>

                <Button
                  className="mova-gradient text-white hover:opacity-90 transition-opacity"
                  size="lg"
                  onClick={handleSaveSettings}
                >
                  Sauvegarder les paramètres
                </Button>
              </div>
            )}
          </div>
        </ScrollArea>
      </main>

      {/* ─── Ride Detail Dialog ─── */}
      <Dialog open={!!selectedRide} onOpenChange={() => setSelectedRide(null)}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto mova-scrollbar">
          {selectedRide && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  Détails de la course
                  <StatusBadge status={selectedRide.status} />
                </DialogTitle>
                <DialogDescription className="font-mono text-xs">{selectedRide.id}</DialogDescription>
              </DialogHeader>

              {/* Passenger & Driver */}
              <div className="grid grid-cols-2 gap-3 mt-2">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground mb-1.5">Passager</p>
                  <div className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 text-xs font-bold">
                        {getInitials(selectedRide.passengerName)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{selectedRide.passengerName}</p>
                      {selectedRide.passengerRating && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                          <span className="text-xs">{selectedRide.passengerRating}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground mb-1.5">Chauffeur</p>
                  <div className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-xs font-bold">
                        {selectedRide.driverName ? getInitials(selectedRide.driverName) : "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {selectedRide.driverName || "Non assigné"}
                      </p>
                      {selectedRide.driverRating && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <Star className="h-3 w-3 text-amber-500 fill-amber-500" />
                          <span className="text-xs">{selectedRide.driverRating}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Route */}
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground mb-2">Trajet</p>
                <div className="flex items-start gap-2">
                  <div className="flex flex-col items-center gap-1 pt-1">
                    <div className="h-2 w-2 rounded-full bg-emerald-500" />
                    <div className="w-0.5 h-6 bg-border" />
                    <div className="h-2 w-2 rounded-full bg-red-500" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <div>
                      <p className="text-sm font-medium">{selectedRide.pickupAddress}</p>
                      <p className="text-xs text-muted-foreground">{selectedRide.pickupZone}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium">{selectedRide.dropoffAddress}</p>
                      <p className="text-xs text-muted-foreground">{selectedRide.dropoffZone}</p>
                    </div>
                  </div>
                </div>
                {selectedRide.distance && (
                  <div className="flex gap-4 mt-3 text-xs text-muted-foreground">
                    <span>📏 {selectedRide.distance} km</span>
                    <span>⏱ {selectedRide.duration} min</span>
                  </div>
                )}
              </div>

              {/* Payment info */}
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground mb-2">Paiement</p>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground">Tarif estimé</p>
                    <p className="text-sm font-mono font-medium">{formatGNF(selectedRide.estimatedFare)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Tarif réel</p>
                    <p className="text-sm font-mono font-bold">
                      {selectedRide.actualFare ? formatGNF(selectedRide.actualFare) : "—"}
                    </p>
                  </div>
                </div>
                {selectedRide.vehicleType && (
                  <div className="mt-2">
                    <Badge variant="outline" className="text-xs">
                      {selectedRide.vehicleType === "standard"
                        ? "Standard"
                        : selectedRide.vehicleType === "premium"
                        ? "Premium"
                        : "Van"}
                    </Badge>
                  </div>
                )}
              </div>

              {/* Timeline */}
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground mb-2">Chronologie</p>
                <div className="space-y-2">
                  <TimelineItem
                    icon={<Clock className="h-3 w-3" />}
                    label="Créée"
                    time={formatDateTime(selectedRide.createdAt)}
                    active
                  />
                  {selectedRide.startedAt && (
                    <TimelineItem
                      icon={<CheckCircle2 className="h-3 w-3" />}
                      label="Démarrée"
                      time={formatDateTime(selectedRide.startedAt)}
                      active
                    />
                  )}
                  {selectedRide.completedAt && (
                    <TimelineItem
                      icon={<CheckCircle2 className="h-3 w-3" />}
                      label="Terminée"
                      time={formatDateTime(selectedRide.completedAt)}
                      active
                    />
                  )}
                  {selectedRide.cancelledAt && (
                    <TimelineItem
                      icon={<XCircleIcon className="h-3 w-3" />}
                      label="Annulée"
                      time={formatDateTime(selectedRide.cancelledAt)}
                      active
                      color="text-red-500"
                    />
                  )}
                </div>
              </div>

              {/* Notes */}
              {(selectedRide.passengerNote || selectedRide.driverNote) && (
                <div className="rounded-lg border border-border p-3">
                  <p className="text-xs text-muted-foreground mb-2">Commentaires</p>
                  <div className="space-y-2 text-sm">
                    {selectedRide.passengerNote && (
                      <div>
                        <span className="text-xs font-medium text-muted-foreground">Passager : </span>
                        <span>&ldquo;{selectedRide.passengerNote}&rdquo;</span>
                      </div>
                    )}
                    {selectedRide.driverNote && (
                      <div>
                        <span className="text-xs font-medium text-muted-foreground">Chauffeur : </span>
                        <span>&ldquo;{selectedRide.driverNote}&rdquo;</span>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── Driver Detail Dialog ─── */}
      <Dialog open={!!selectedDriver} onOpenChange={() => setSelectedDriver(null)}>
        <DialogContent className="max-w-lg">
          {selectedDriver && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  Profil du Chauffeur
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      selectedDriver.isOnline ? "bg-emerald-500" : "bg-gray-400"
                    )}
                  />
                </DialogTitle>
              </DialogHeader>

              <div className="flex items-center gap-4 mt-2">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-xl font-bold">
                    {getInitials(selectedDriver.name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-lg font-bold">{selectedDriver.name}</h3>
                  <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" />
                    {selectedDriver.phone}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge
                      variant="secondary"
                      className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 text-xs"
                    >
                      {selectedDriver.zone}
                    </Badge>
                    <div className="flex items-center gap-0.5 text-amber-500 text-sm">
                      <Star className="h-3.5 w-3.5 fill-amber-500" />
                      <span className="font-bold">{selectedDriver.rating}</span>
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg border border-border p-3 text-center">
                  <Car className="h-5 w-5 text-emerald-500 mx-auto mb-1" />
                  <p className="text-2xl font-bold">{selectedDriver.totalRides}</p>
                  <p className="text-xs text-muted-foreground">Courses totales</p>
                </div>
                <div className="rounded-lg border border-border p-3 text-center">
                  <Star className="h-5 w-5 text-amber-500 mx-auto mb-1 fill-amber-500" />
                  <p className="text-2xl font-bold">{selectedDriver.rating}</p>
                  <p className="text-xs text-muted-foreground">Note moyenne</p>
                </div>
              </div>

              <Separator />

              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground mb-2">Véhicule</p>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>
                    <span className="text-muted-foreground">Type :</span>{" "}
                    <span className="font-medium capitalize">{selectedDriver.vehicle.type}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Marque :</span>{" "}
                    <span className="font-medium">{selectedDriver.vehicle.brand}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Modèle :</span>{" "}
                    <span className="font-medium">{selectedDriver.vehicle.model}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Immat. :</span>{" "}
                    <span className="font-mono font-medium">{selectedDriver.vehicle.plate}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Couleur :</span>{" "}
                    <span className="font-medium">{selectedDriver.vehicle.color}</span>
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── Passenger Detail Dialog ─── */}
      <Dialog open={!!selectedPassenger} onOpenChange={() => setSelectedPassenger(null)}>
        <DialogContent className="max-w-lg">
          {selectedPassenger && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  Détails du Passager
                  {selectedPassenger.isBlocked && (
                    <Badge variant="secondary" className="text-xs bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400">
                      Bloqué
                    </Badge>
                  )}
                </DialogTitle>
              </DialogHeader>

              <div className="flex items-center gap-4 mt-2">
                <Avatar className="h-16 w-16">
                  <AvatarFallback className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 text-xl font-bold">
                    {getInitials(selectedPassenger.name)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-lg font-bold">{selectedPassenger.name}</h3>
                  <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" />
                    {selectedPassenger.email}
                  </p>
                  <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
                    <Phone className="h-3.5 w-3.5" />
                    {selectedPassenger.phone}
                  </p>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg border border-border p-3 text-center">
                  <Car className="h-5 w-5 text-emerald-500 mx-auto mb-1" />
                  <p className="text-2xl font-bold">{selectedPassenger.totalRides}</p>
                  <p className="text-xs text-muted-foreground">Courses totales</p>
                </div>
                <div className="rounded-lg border border-border p-3 text-center">
                  <Calendar className="h-5 w-5 text-amber-500 mx-auto mb-1" />
                  <p className="text-sm font-bold mt-1">{formatDate(selectedPassenger.lastRide)}</p>
                  <p className="text-xs text-muted-foreground">Dernière course</p>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── Alert Dialog ─── */}
      <AlertDialog
        open={alertDialog.open}
        onOpenChange={(open) => !open && setAlertDialog({ open: false, type: "", target: null })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {alertDialog.type === "cancel-ride" && "Annuler cette course ?"}
              {alertDialog.type === "toggle-driver" && "Modifier le statut du chauffeur ?"}
              {alertDialog.type === "delete-driver" && "Supprimer ce chauffeur ?"}
              {alertDialog.type === "block-passenger" && "Bloquer ce passager ?"}
              {alertDialog.type === "unblock-passenger" && "Débloquer ce passager ?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {alertDialog.type === "cancel-ride" &&
                "Cette action est irréversible. Le passager et le chauffeur seront notifiés de l'annulation."}
              {alertDialog.type === "toggle-driver" &&
                "Le chauffeur ne pourra plus recevoir de nouvelles courses tant qu'il est désactivé."}
              {alertDialog.type === "delete-driver" &&
                "Cette action est irréversible. Toutes les données du chauffeur seront supprimées."}
              {alertDialog.type === "block-passenger" &&
                "Le passager ne pourra plus commander de courses sur la plateforme."}
              {alertDialog.type === "unblock-passenger" &&
                "Le passager pourra à nouveau commander des courses sur la plateforme."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!alertDialog.target) return
                if (alertDialog.type === "cancel-ride") handleCancelRide(alertDialog.target)
                if (alertDialog.type === "toggle-driver") handleToggleDriver(alertDialog.target)
                if (alertDialog.type === "delete-driver") handleDeleteDriver(alertDialog.target)
                if (alertDialog.type === "block-passenger" || alertDialog.type === "unblock-passenger")
                  handleTogglePassengerBlock(alertDialog.target)
              }}
              className={
                alertDialog.type === "delete-driver" || alertDialog.type === "block-passenger"
                  ? "bg-red-600 hover:bg-red-700"
                  : ""
              }
            >
              {alertDialog.type === "cancel-ride" && "Confirmer l'annulation"}
              {alertDialog.type === "toggle-driver" && "Modifier le statut"}
              {alertDialog.type === "delete-driver" && "Supprimer définitivement"}
              {alertDialog.type === "block-passenger" && "Bloquer le passager"}
              {alertDialog.type === "unblock-passenger" && "Débloquer le passager"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}


