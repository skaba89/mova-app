'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useAppStore } from '@/lib/mova/store'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Progress } from '@/components/ui/progress'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Checkbox } from '@/components/ui/checkbox'
import { Textarea } from '@/components/ui/textarea'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart'
import {
  LayoutDashboard,
  Users,
  Calendar,
  FileText,
  Building2,
  Settings,
  Menu,
  ChevronLeft,
  ChevronRight,
  Car,
  Wallet,
  Star,
  TrendingDown,
  TrendingUp,
  Search,
  Plus,
  Download,
  Filter,
  MoreVertical,
  Eye,
  Pencil,
  Ban,
  ChevronDown,
  ArrowRight,
  Clock,
  MapPin,
  Phone,
  Mail,
  Globe,
  Key,
  Webhook,
  Save,
  X,
  Check,
  AlertTriangle,
  Receipt,
  CircleDollarSign,
  UserPlus,
  Route,
  Timer,
  Building,
  ShieldCheck,
  Bell,
  MessageCircle,
  Copy,
  ExternalLink,
} from 'lucide-react'

// ── GNF Formatter ──
const fmt = (n: number) => new Intl.NumberFormat('fr-GN').format(n) + ' GNF'
const fmtShort = (n: number) => {
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace('.0', '') + 'M'
  if (n >= 1000) return (n / 1000).toFixed(0) + 'K'
  return n.toString()
}

// ── Demo Data ──
const COMPANY = {
  name: 'Guicopres',
  fullName: 'Guinée Commerce et Prestation de Services',
  id: 'CORP-GN-2024-00847',
  siret: 'GN-2024-B-00847',
  address: 'Quartier du Commerce, Kaloum, Conakry',
  contact: '+224 622 33 44 55',
  email: 'contact@guicopres.gn',
}

interface Employee {
  id: string
  name: string
  email: string
  phone: string
  department: string
  position: string
  status: 'actif' | 'inactif'
  monthlyRides: number
  totalSpent: number
  lastRide: string
  monthlyLimit: number
  avatar?: string
}

const DEPARTMENTS = ['Direction', 'Technique', 'Administration', 'Logistique']

const DEMO_EMPLOYEES: Employee[] = [
  { id: 'E001', name: 'Mamadou Bah', email: 'm.bah@guicopres.gn', phone: '+224 621 11 22 33', department: 'Direction', position: 'Directeur Général', status: 'actif', monthlyRides: 28, totalSpent: 380000, lastRide: '2024-12-18', monthlyLimit: 500000 },
  { id: 'E002', name: 'Aminata Condé', email: 'a.conde@guicopres.gn', phone: '+224 622 44 55 66', department: 'Technique', position: 'Ingénieure Chef', status: 'actif', monthlyRides: 22, totalSpent: 250000, lastRide: '2024-12-17', monthlyLimit: 300000 },
  { id: 'E003', name: 'Sekou Touré', email: 's.toure@guicopres.gn', phone: '+224 623 77 88 99', department: 'Administration', position: 'Responsable RH', status: 'actif', monthlyRides: 15, totalSpent: 180000, lastRide: '2024-12-18', monthlyLimit: 200000 },
  { id: 'E004', name: 'Fatoumata Diallo', email: 'f.diallo@guicopres.gn', phone: '+224 624 00 11 22', department: 'Direction', position: 'Assistante de Direction', status: 'actif', monthlyRides: 18, totalSpent: 210000, lastRide: '2024-12-16', monthlyLimit: 250000 },
  { id: 'E005', name: 'Ibrahima Soumah', email: 'i.soumah@guicopres.gn', phone: '+224 625 33 44 55', department: 'Logistique', position: 'Chef Logistique', status: 'actif', monthlyRides: 35, totalSpent: 420000, lastRide: '2024-12-18', monthlyLimit: 500000 },
  { id: 'E006', name: 'Mariama Camara', email: 'm.camara@guicopres.gn', phone: '+224 626 66 77 88', department: 'Technique', position: 'Technicienne', status: 'actif', monthlyRides: 12, totalSpent: 140000, lastRide: '2024-12-15', monthlyLimit: 200000 },
  { id: 'E007', name: 'Abdoulaye Sylla', email: 'a.sylla@guicopres.gn', phone: '+224 627 99 00 11', department: 'Administration', position: 'Comptable', status: 'actif', monthlyRides: 10, totalSpent: 120000, lastRide: '2024-12-14', monthlyLimit: 150000 },
  { id: 'E008', name: 'Hawa Barry', email: 'h.barry@guicopres.gn', phone: '+224 628 22 33 44', department: 'Direction', position: 'Directrice Commerciale', status: 'actif', monthlyRides: 25, totalSpent: 310000, lastRide: '2024-12-18', monthlyLimit: 400000 },
  { id: 'E009', name: 'Ousmane Bangoura', email: 'o.bangoura@guicopres.gn', phone: '+224 629 55 66 77', department: 'Logistique', position: 'Chauffeur société', status: 'inactif', monthlyRides: 0, totalSpent: 0, lastRide: '2024-11-30', monthlyLimit: 100000 },
  { id: 'E010', name: 'Kadiatou Bah', email: 'k.bah@guicopres.gn', phone: '+224 620 88 99 00', department: 'Technique', position: 'Chef de Projet', status: 'actif', monthlyRides: 20, totalSpent: 230000, lastRide: '2024-12-17', monthlyLimit: 300000 },
  { id: 'E011', name: 'Moussa Keita', email: 'm.keita@guicopres.gn', phone: '+224 621 11 22 44', department: 'Administration', position: 'Secrétaire Général', status: 'actif', monthlyRides: 8, totalSpent: 95000, lastRide: '2024-12-13', monthlyLimit: 150000 },
  { id: 'E012', name: 'Aissatou Fofana', email: 'a.fofana@guicopres.gn', phone: '+224 622 33 44 56', department: 'Direction', position: 'Directrice Financière', status: 'actif', monthlyRides: 19, totalSpent: 275000, lastRide: '2024-12-18', monthlyLimit: 350000 },
]

interface Booking {
  id: string
  date: string
  time: string
  employee: string
  employeeDept: string
  pickup: string
  dropoff: string
  service: 'Standard' | 'Premium' | 'Moto' | 'Livraison'
  costCenter: string
  status: 'Planifiée' | 'En cours' | 'Terminée' | 'Annulée'
  fare: number
  instructions?: string
}

const DEMO_BOOKINGS: Booking[] = [
  { id: 'B001', date: '2024-12-19', time: '08:30', employee: 'Mamadou Bah', employeeDept: 'Direction', pickup: 'Kaloum — Bureau DG', dropoff: 'Aéroport Gbessia', service: 'Premium', costCenter: 'Direction Générale', status: 'Planifiée', fare: 25000 },
  { id: 'B002', date: '2024-12-19', time: '09:00', employee: 'Aminata Condé', employeeDept: 'Technique', pickup: 'Matoto — Site Technique', dropoff: 'Kipé — Client Orange', service: 'Standard', costCenter: 'Département Technique', status: 'En cours', fare: 12000 },
  { id: 'B003', date: '2024-12-18', time: '14:30', employee: 'Sekou Touré', employeeDept: 'Administration', pickup: 'Dixinn — RH Central', dropoff: 'Madina — Centre Formation', service: 'Standard', costCenter: 'Administration', status: 'Terminée', fare: 8000 },
  { id: 'B004', date: '2024-12-18', time: '10:15', employee: 'Fatoumata Diallo', employeeDept: 'Direction', pickup: 'Kaloum — Bureau DG', dropoff: 'Ratoma — Ministère', service: 'Premium', costCenter: 'Direction Générale', status: 'Terminée', fare: 15000 },
  { id: 'B005', date: '2024-12-19', time: '11:00', employee: 'Ibrahima Soumah', employeeDept: 'Logistique', pickup: 'Matam — Entrepôt', dropoff: 'Almamya — Chantier', service: 'Livraison', costCenter: 'Logistique', status: 'Planifiée', fare: 18000 },
  { id: 'B006', date: '2024-12-17', time: '16:00', employee: 'Hawa Barry', employeeDept: 'Direction', pickup: 'Kipé — Hôtel Riviera', dropoff: 'Kaloum — Bureau DG', service: 'Premium', costCenter: 'Direction Générale', status: 'Terminée', fare: 20000 },
  { id: 'B007', date: '2024-12-18', time: '08:00', employee: 'Kadiatou Bah', employeeDept: 'Technique', pickup: 'Matoto — Site Technique', dropoff: 'Kaloum — Siège Airtel', service: 'Standard', costCenter: 'Département Technique', status: 'Terminée', fare: 15000 },
  { id: 'B008', date: '2024-12-17', time: '13:00', employee: 'Ousmane Bangoura', employeeDept: 'Logistique', pickup: 'Ratoma — Marché', dropoff: 'Matam — Entrepôt', service: 'Livraison', costCenter: 'Logistique', status: 'Annulée', fare: 0 },
]

interface Invoice {
  id: string
  number: string
  period: string
  amountTTC: number
  amountHT: number
  tva: number
  status: 'Payée' | 'En attente' | 'En retard'
  ridesCount: number
  paidDate?: string
  dueDate: string
}

const DEMO_INVOICES: Invoice[] = [
  { id: 'INV001', number: 'FAC-2024-012', period: 'Décembre 2024', amountTTC: 4250000, amountHT: 3541667, tva: 708333, status: 'En attente', ridesCount: 312, dueDate: '2025-01-15' },
  { id: 'INV002', number: 'FAC-2024-011', period: 'Novembre 2024', amountTTC: 3780000, amountHT: 3150000, tva: 630000, status: 'Payée', ridesCount: 278, dueDate: '2024-12-15', paidDate: '2024-12-10' },
  { id: 'INV003', number: 'FAC-2024-010', period: 'Octobre 2024', amountTTC: 4100000, amountHT: 3416667, tva: 683333, status: 'Payée', ridesCount: 295, dueDate: '2024-11-15', paidDate: '2024-11-12' },
  { id: 'INV004', number: 'FAC-2024-009', period: 'Septembre 2024', amountTTC: 3550000, amountHT: 2958333, tva: 591667, status: 'Payée', ridesCount: 256, dueDate: '2024-10-15', paidDate: '2024-10-08' },
  { id: 'INV005', number: 'FAC-2024-008', period: 'Août 2024', amountTTC: 3200000, amountHT: 2666667, tva: 533333, status: 'Payée', ridesCount: 231, dueDate: '2024-09-15', paidDate: '2024-09-14' },
  { id: 'INV006', number: 'FAC-2024-007', period: 'Juillet 2024', amountTTC: 2890000, amountHT: 2408333, tva: 481667, status: 'En retard', ridesCount: 205, dueDate: '2024-08-15' },
]

interface CostCenter {
  id: string
  name: string
  budget: number
  used: number
  manager: string
  lastUpdate: string
  employeeCount: number
}

const DEMO_COST_CENTERS: CostCenter[] = [
  { id: 'CC001', name: 'Direction Générale', budget: 3000000, used: 1950000, manager: 'Mamadou Bah', lastUpdate: '2024-12-18', employeeCount: 5 },
  { id: 'CC002', name: 'Département Technique', budget: 1500000, used: 1170000, manager: 'Aminata Condé', lastUpdate: '2024-12-18', employeeCount: 3 },
  { id: 'CC003', name: 'Administration', budget: 1000000, used: 420000, manager: 'Sekou Touré', lastUpdate: '2024-12-17', employeeCount: 3 },
  { id: 'CC004', name: 'Logistique', budget: 500000, used: 455000, manager: 'Ibrahima Soumah', lastUpdate: '2024-12-18', employeeCount: 2 },
]

const MONTHLY_SPEND = [
  { month: 'Juil', amount: 2890000 },
  { month: 'Août', amount: 3200000 },
  { month: 'Sept', amount: 3550000 },
  { month: 'Oct', amount: 4100000 },
  { month: 'Nov', amount: 3780000 },
  { month: 'Déc', amount: 4250000 },
]

const INVOICE_CHART = [
  { month: 'Juil', total: 2890000 },
  { month: 'Août', total: 3200000 },
  { month: 'Sept', total: 3550000 },
  { month: 'Oct', total: 4100000 },
  { month: 'Nov', total: 3780000 },
  { month: 'Déc', total: 4250000 },
]

const DEPARTMENTS_BREAKDOWN = [
  { name: 'Direction', percentage: 45, amount: 2012500, color: 'bg-emerald-500' },
  { name: 'Technique', percentage: 25, amount: 1062500, color: 'bg-amber-500' },
  { name: 'Administration', percentage: 15, amount: 637500, color: 'bg-emerald-400' },
  { name: 'Logistique', percentage: 15, amount: 637500, color: 'bg-amber-400' },
]

const RECENT_RIDES = [
  { id: 'B004', employee: 'Fatoumata Diallo', route: 'Kaloum → Ratoma', fare: 15000, date: '18/12 10:15', status: 'Terminée' },
  { id: 'B003', employee: 'Sekou Touré', route: 'Dixinn → Madina', fare: 8000, date: '18/12 14:30', status: 'Terminée' },
  { id: 'B007', employee: 'Kadiatou Bah', route: 'Matoto → Kaloum', fare: 15000, date: '18/12 08:00', status: 'Terminée' },
  { id: 'B006', employee: 'Hawa Barry', route: 'Kipé → Kaloum', fare: 20000, date: '17/12 16:00', status: 'Terminée' },
  { id: 'B008', employee: 'Ousmane Bangoura', route: 'Ratoma → Matam', fare: 0, date: '17/12 13:00', status: 'Annulée' },
]

const NAV_ITEMS = [
  { key: 'dashboard', label: 'Tableau de bord', icon: LayoutDashboard },
  { key: 'employees', label: 'Employés', icon: Users },
  { key: 'bookings', label: 'Réservations', icon: Calendar },
  { key: 'invoices', label: 'Factures', icon: FileText },
  { key: 'costcenters', label: 'Centres de coûts', icon: Building2 },
  { key: 'settings', label: 'Paramètres', icon: Settings },
]

const invoiceChartConfig = {
  total: { label: 'Montant TTC', color: 'oklch(0.696 0.17 162.48)' },
}

// ── Helper: Status Badge ──
function StatusBadge({ status }: { status: string }) {
  const variants: Record<string, string> = {
    'Planifiée': 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800',
    'En cours': 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800',
    'Terminée': 'bg-muted text-muted-foreground border-muted-foreground/20',
    'Annulée': 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800',
    'Payée': 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800',
    'En attente': 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800',
    'En retard': 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800',
    actif: 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800',
    inactif: 'bg-muted text-muted-foreground border-muted-foreground/20',
  }
  return (
    <Badge variant="outline" className={variants[status] || 'bg-muted'}>
      {status}
    </Badge>
  )
}

// ── Helper: Progress color by threshold ──
function getProgressColor(pct: number) {
  if (pct >= 90) return '[&>div]:bg-red-500'
  if (pct >= 75) return '[&>div]:bg-amber-500'
  return '[&>div]:bg-emerald-500'
}

// ── Sidebar Content ──
function SidebarContent({
  activeTab,
  setActiveTab,
  collapsed,
  onLogout,
}: {
  activeTab: string
  setActiveTab: (tab: string) => void
  collapsed: boolean
  onLogout: () => void
}) {
  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-4 border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl mova-gradient flex items-center justify-center shrink-0">
            <svg width="22" height="22" viewBox="0 0 32 32" fill="none">
              <path d="M6 22L16 6L26 22H6Z" fill="white" fillOpacity="0.9" />
              <circle cx="16" cy="20" r="3" fill="white" />
            </svg>
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <h1 className="text-lg font-bold mova-gradient-text">MOVA</h1>
              <p className="text-[10px] text-muted-foreground leading-tight">Enterprise</p>
            </div>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto mova-scrollbar">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.key
          return (
            <button
              key={item.key}
              onClick={() => setActiveTab(item.key)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
              }`}
              title={collapsed ? item.label : undefined}
            >
              <Icon className="w-5 h-5 shrink-0" />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </button>
          )
        })}
      </nav>

      {/* Company info */}
      <div className="p-3 border-t border-border/50">
        <div className="flex items-center gap-3 px-3 py-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{COMPANY.name}</p>
              <p className="text-[10px] text-muted-foreground truncate">{COMPANY.id}</p>
            </div>
          )}
        </div>
        <button
          onClick={onLogout}
          className={`w-full flex items-center gap-3 px-3 py-2 mt-1 rounded-lg text-sm text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all`}
          title={collapsed ? 'Se déconnecter' : undefined}
        >
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
          {!collapsed && <span>Se déconnecter</span>}
        </button>
      </div>
    </div>
  )
}

// ── Main Component ──
export default function CorporateView() {
  const { user, setView, logout } = useAppStore()
  const [activeTab, setActiveTab] = useState('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  // Employee state
  const [empSearch, setEmpSearch] = useState('')
  const [empDeptFilter, setEmpDeptFilter] = useState('all')
  const [empStatusFilter, setEmpStatusFilter] = useState('all')
  const [addEmpDialog, setAddEmpDialog] = useState(false)
  const [empDetailDialog, setEmpDetailDialog] = useState<Employee | null>(null)

  // Booking state
  const [addBookingDialog, setAddBookingDialog] = useState(false)
  const [bookingFilter, setBookingFilter] = useState('all')

  // Invoice state
  const [invoiceDetailDialog, setInvoiceDetailDialog] = useState<Invoice | null>(null)

  // Settings state
  const [settings, setSettings] = useState({
    companyName: COMPANY.name,
    siret: COMPANY.siret,
    address: COMPANY.address,
    contact: COMPANY.contact,
    services: { standard: true, premium: true, moto: false, livraison: true },
    maxFare: '50000',
    hourStart: '6',
    hourEnd: '23',
    approvalThreshold: '25000',
    weekendRides: true,
    notifEmail: true,
    notifSms: false,
    webhookUrl: 'https://guicopres.gn/api/mova/webhook',
    apiKey: 'mk_live_gn_2024_a8f3e2d1c4b5a6d7e8f9',
  })

  const handleLogout = useCallback(() => {
    logout()
    toast.success('Déconnexion réussie')
  }, [logout])

  // Filtered employees
  const filteredEmployees = useMemo(() => {
    return DEMO_EMPLOYEES.filter((e) => {
      const matchSearch =
        !empSearch ||
        e.name.toLowerCase().includes(empSearch.toLowerCase()) ||
        e.email.toLowerCase().includes(empSearch.toLowerCase())
      const matchDept = empDeptFilter === 'all' || e.department === empDeptFilter
      const matchStatus = empStatusFilter === 'all' || e.status === empStatusFilter
      return matchSearch && matchDept && matchStatus
    })
  }, [empSearch, empDeptFilter, empStatusFilter])

  // Filtered bookings
  const filteredBookings = useMemo(() => {
    if (bookingFilter === 'all') return DEMO_BOOKINGS
    return DEMO_BOOKINGS.filter((b) => b.status === bookingFilter)
  }, [bookingFilter])

  return (
    <div className="min-h-screen flex bg-background">
      {/* ── Desktop Sidebar ── */}
      <aside
        className={`hidden lg:flex flex-col border-r border-border/50 bg-card transition-all duration-300 ${
          sidebarCollapsed ? 'w-[68px]' : 'w-64'
        }`}
      >
        <SidebarContent
          activeTab={activeTab}
          setActiveTab={(tab) => setActiveTab(tab)}
          collapsed={sidebarCollapsed}
          onLogout={handleLogout}
        />
        <div className="p-3 border-t border-border/50">
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-all"
          >
            {sidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {!sidebarCollapsed && <span>Réduire</span>}
          </button>
        </div>
      </aside>

      {/* ── Mobile Header + Sheet ── */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 mova-glass border-b border-border/50">
        <div className="flex items-center justify-between px-4 py-3">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 p-0">
              <SidebarContent
                activeTab={activeTab}
                setActiveTab={(tab) => { setActiveTab(tab); setMobileOpen(false) }}
                collapsed={false}
                onLogout={handleLogout}
              />
            </SheetContent>
          </Sheet>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg mova-gradient flex items-center justify-center">
              <svg width="18" height="18" viewBox="0 0 32 32" fill="none">
                <path d="M6 22L16 6L26 22H6Z" fill="white" fillOpacity="0.9" />
                <circle cx="16" cy="20" r="3" fill="white" />
              </svg>
            </div>
            <span className="text-lg font-bold mova-gradient-text">MOVA Enterprise</span>
          </div>
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-emerald-100 text-emerald-700 text-xs">
              {user?.name?.split(' ').map(n => n[0]).join('') || 'AD'}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>

      {/* ── Main Content ── */}
      <main className="flex-1 min-h-screen overflow-y-auto mova-scrollbar pt-16 lg:pt-0">
        <div className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8">
          {activeTab === 'dashboard' && <DashboardTab />}
          {activeTab === 'employees' && (
            <EmployeesTab
              search={empSearch}
              setSearch={setEmpSearch}
              deptFilter={empDeptFilter}
              setDeptFilter={setEmpDeptFilter}
              statusFilter={empStatusFilter}
              setStatusFilter={setEmpStatusFilter}
              employees={filteredEmployees}
              onAdd={() => setAddEmpDialog(true)}
              onViewDetail={setEmpDetailDialog}
            />
          )}
          {activeTab === 'bookings' && (
            <BookingsTab
              filter={bookingFilter}
              setFilter={setBookingFilter}
              bookings={filteredBookings}
              onAdd={() => setAddBookingDialog(true)}
            />
          )}
          {activeTab === 'invoices' && (
            <InvoicesTab
              onViewDetail={(inv) => setInvoiceDetailDialog(inv)}
            />
          )}
          {activeTab === 'costcenters' && <CostCentersTab />}
          {activeTab === 'settings' && (
            <SettingsTab settings={settings} setSettings={setSettings} />
          )}
        </div>
      </main>

      {/* ── Dialogs ── */}
      <AddEmployeeDialog open={addEmpDialog} onOpenChange={setAddEmpDialog} />
      <EmployeeDetailDialog employee={empDetailDialog} onClose={() => setEmpDetailDialog(null)} />
      <AddBookingDialog open={addBookingDialog} onOpenChange={setAddBookingDialog} />
      <InvoiceDetailDialog invoice={invoiceDetailDialog} onClose={() => setInvoiceDetailDialog(null)} />
    </div>
  )
}

// ══════════════════════════════════════════════════════
// TAB 1 — DASHBOARD
// ══════════════════════════════════════════════════════
function DashboardTab() {
  const [apiStatus, setApiStatus] = useState<Array<{ status: string; count: number }> | null>(null)
  const budgetPct = Math.round((4250000 / 6000000) * 100)

  // Fetch real booking status from analytics API
  useEffect(() => {
    fetch('/api/mova/analytics')
      .then(r => r.ok ? r.json() : null)
      .then(json => { if (json?.ridesByStatus?.length) setApiStatus(json.ridesByStatus) })
      .catch(() => { /* fallback to computed demo data */ })
  }, [])

  // Monthly spend derived from invoice data with trend
  const monthlySpend = useMemo(() => {
    const data = MONTHLY_SPEND
    const trend = data.length >= 2
      ? Math.round(((data[data.length - 1].amount - data[data.length - 2].amount) / data[data.length - 2].amount) * 100)
      : 0
    return { data, trend, isUp: trend >= 0 }
  }, [])

  // Top spenders derived from employee booking data
  const topSpenders = useMemo(() =>
    [...DEMO_EMPLOYEES]
      .filter(e => e.status === 'actif' && e.totalSpent > 0)
      .sort((a, b) => b.totalSpent - a.totalSpent)
      .slice(0, 5)
      .map((e, i) => ({ rank: i + 1, name: e.name, department: e.department, total: e.totalSpent, rides: e.monthlyRides })),
  [])

  // Booking status: API data if available, else computed from demo bookings
  const statusData = useMemo(() => {
    if (apiStatus && apiStatus.length > 0) {
      const total = apiStatus.reduce((s, r) => s + r.count, 0)
      const cm: Record<string, string> = { pending: '#f59e0b', scheduled: '#f59e0b', accepted: '#10b981', in_progress: '#10b981', completed: '#64748b', cancelled: '#ef4444' }
      const lm: Record<string, string> = { pending: 'En attente', scheduled: 'Planifiée', accepted: 'Confirmée', in_progress: 'En cours', completed: 'Terminée', cancelled: 'Annulée' }
      return { items: apiStatus.map(r => ({ status: lm[r.status] || r.status, count: r.count, percentage: total > 0 ? Math.round((r.count / total) * 100) : 0, color: cm[r.status] || '#6b7280' })), total }
    }
    const counts: Record<string, number> = {}
    DEMO_BOOKINGS.forEach(b => { counts[b.status] = (counts[b.status] || 0) + 1 })
    const total = DEMO_BOOKINGS.length
    const cm: Record<string, string> = { 'Planifiée': '#f59e0b', 'En cours': '#10b981', 'Terminée': '#64748b', 'Annulée': '#ef4444' }
    return { items: Object.entries(counts).map(([status, count]) => ({ status, count, percentage: total > 0 ? Math.round((count / total) * 100) : 0, color: cm[status] || '#6b7280' })), total }
  }, [apiStatus])

  return (
    <div className="space-y-6">
      {/* Company Banner */}
      <Card className="overflow-hidden">
        <div className="mova-gradient p-6 md:p-8 text-white">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center">
                  <Building2 className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold">{COMPANY.name}</h1>
                  <p className="text-white/80 text-sm">{COMPANY.fullName}</p>
                </div>
              </div>
              <div className="flex items-center gap-4 text-sm text-white/70 mt-2">
                <span className="flex items-center gap-1"><Globe className="w-3.5 h-3.5" /> {COMPANY.id}</span>
                <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {COMPANY.address}</span>
              </div>
            </div>
            <Badge className="bg-white/20 text-white border-white/30 text-sm px-3 py-1 self-start">
              Compte Enterprise
            </Badge>
          </div>
        </div>
      </Card>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="mova-card-hover">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                <Users className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <Badge variant="outline" className="text-emerald-600 border-emerald-200 dark:text-emerald-400 dark:border-emerald-800 text-xs">
                75%
              </Badge>
            </div>
            <p className="text-2xl font-bold">45<span className="text-muted-foreground text-base font-normal">/60</span></p>
            <p className="text-xs text-muted-foreground mt-1">Employés actifs</p>
          </CardContent>
        </Card>

        <Card className="mova-card-hover">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <Car className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <Badge variant="outline" className="text-emerald-600 border-emerald-200 dark:text-emerald-400 dark:border-emerald-800 text-xs">
                <TrendingUp className="w-3 h-3 mr-1" />+18%
              </Badge>
            </div>
            <p className="text-2xl font-bold">312</p>
            <p className="text-xs text-muted-foreground mt-1">Courses ce mois</p>
          </CardContent>
        </Card>

        <Card className="mova-card-hover">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                <Wallet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <span className="text-xs text-muted-foreground font-medium">{budgetPct}%</span>
            </div>
            <p className="text-lg font-bold">{fmtShort(4250000)}</p>
            <Progress value={budgetPct} className={`h-2 mt-2 ${getProgressColor(budgetPct)}`} />
            <p className="text-xs text-muted-foreground mt-1">de {fmtShort(6000000)} GNF</p>
          </CardContent>
        </Card>

        <Card className="mova-card-hover">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                <TrendingDown className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <Badge variant="outline" className="text-emerald-600 border-emerald-200 dark:text-emerald-400 dark:border-emerald-800 text-xs">
                -8%
              </Badge>
            </div>
            <p className="text-2xl font-bold">{fmtShort(13622)}</p>
            <p className="text-xs text-muted-foreground mt-1">Coût moyen/course</p>
          </CardContent>
        </Card>

        <Card className="mova-card-hover">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <Star className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
            <div className="flex items-baseline gap-1">
              <p className="text-2xl font-bold">4.8</p>
              <div className="flex">
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} className={`w-3.5 h-3.5 ${s <= 4 ? 'text-amber-400 fill-amber-400' : 'text-amber-200'}`} />
                ))}
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Note moyenne</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Spend — SVG Line Chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Dépenses mensuelles</CardTitle>
              <div className={`flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                monthlySpend.isUp ? 'text-emerald-700 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-950/50' : 'text-red-700 bg-red-50 dark:text-red-400 dark:bg-red-950/50'
              }`}>
                {monthlySpend.isUp ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                {monthlySpend.isUp ? '+' : ''}{monthlySpend.trend}% vs mois préc.
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {(() => {
              const data = monthlySpend.data
              const n = data.length
              const maxVal = Math.max(...data.map(d => d.amount))
              const minVal = Math.min(...data.map(d => d.amount))
              const range = maxVal - minVal || 1
              const vw = 500, vh = 200, pT = 15, pB = 30
              const cH = vh - pT - pB
              const pts = data.map((d, i) => ({
                x: n > 1 ? (i / (n - 1)) * vw : vw / 2,
                y: pT + cH - ((d.amount - minVal) / range) * cH,
                ...d,
              }))
              const linePath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
              const areaPath = `${linePath} L${pts[pts.length - 1].x},${pT + cH} L${pts[0].x},${pT + cH} Z`
              return (
                <svg viewBox={`0 0 ${vw} ${vh}`} className="w-full h-auto">
                  <defs>
                    <linearGradient id="spendAreaFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity="0.18" />
                      <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>
                  {[0, 1, 2, 3].map(i => (
                    <line key={i} x1="0" y1={pT + (i / 3) * cH} x2={vw} y2={pT + (i / 3) * cH} stroke="currentColor" strokeWidth="0.5" className="text-border/40" />
                  ))}
                  <path d={areaPath} fill="url(#spendAreaFill)" />
                  <path d={linePath} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  {pts.map((p, i) => (
                    <g key={i}>
                      <circle cx={p.x} cy={p.y} r="5" fill="#10b981" stroke="white" strokeWidth="2.5" className="drop-shadow-sm" />
                      <text x={p.x} y={p.y - 12} textAnchor="middle" className="fill-foreground" style={{ fontSize: '9px', fontWeight: 600 }}>{fmtShort(p.amount)}</text>
                      <text x={p.x} y={vh - 8} textAnchor="middle" className="fill-muted-foreground" style={{ fontSize: '11px' }}>{p.month}</text>
                    </g>
                  ))}
                </svg>
              )
            })()}
          </CardContent>
        </Card>

        {/* Booking Status Donut */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Répartition par statut</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center">
            <svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Répartition des courses par statut">
              <circle cx="70" cy="70" r="52" fill="none" stroke="currentColor" strokeWidth="14" className="text-muted/20" />
              {(() => {
                const circ = 2 * Math.PI * 52
                const segments = statusData.items.reduce<Array<{ seg: number; off: number; color: string }>>((acc, item) => {
                  const seg = statusData.total > 0 ? (item.count / statusData.total) * circ : 0
                  const off = acc.length > 0 ? acc[acc.length - 1].off + acc[acc.length - 1].seg : 0
                  acc.push({ seg, off, color: item.color })
                  return acc
                }, [])
                return segments.map((s, i) => (
                  <circle key={i} cx="70" cy="70" r="52" fill="none" stroke={s.color} strokeWidth="14"
                    strokeDasharray={`${s.seg} ${circ - s.seg}`} strokeDashoffset={-s.off}
                    transform="rotate(-90 70 70)" strokeLinecap="round" />
                ))
              })()}
              <text x="70" y="63" textAnchor="middle" dominantBaseline="central" className="fill-foreground" style={{ fontSize: '24px', fontWeight: 700 }}>{statusData.total}</text>
              <text x="70" y="84" textAnchor="middle" dominantBaseline="central" className="fill-muted-foreground" style={{ fontSize: '10px' }}>courses</text>
            </svg>
            <div className="mt-4 w-full space-y-2.5">
              {statusData.items.map(item => (
                <div key={item.status} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-sm text-muted-foreground">{item.status}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold">{item.count}</span>
                    <span className="text-xs text-muted-foreground">{item.percentage}%</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Top Spenders + Department Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top 5 Spenders */}
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Top 5 dépenseurs</CardTitle>
              <Badge variant="outline" className="text-xs">Ce mois</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {topSpenders.map(sp => (
              <div key={sp.rank} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/40 transition-colors">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                  sp.rank === 1 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                  : sp.rank === 2 ? 'bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
                  : sp.rank === 3 ? 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400'
                  : 'bg-muted text-muted-foreground'
                }`}>
                  {sp.rank}
                </div>
                <Avatar className="h-8 w-8 shrink-0">
                  <AvatarFallback className="text-[10px] bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400">
                    {sp.name.split(' ').map(n => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{sp.name}</p>
                  <p className="text-[10px] text-muted-foreground">{sp.department} · {sp.rides} courses</p>
                </div>
                <span className="text-sm font-bold shrink-0">{fmtShort(sp.total)}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Department Breakdown */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Répartition par département</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {DEPARTMENTS_BREAKDOWN.map((dept) => (
              <div key={dept.name} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{dept.name}</span>
                  <span className="text-muted-foreground">{dept.percentage}% — {fmt(dept.amount)}</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${dept.color}`}
                    style={{ width: `${dept.percentage}%` }}
                  />
                </div>
              </div>
            ))}
            <Separator />
            <div className="flex justify-between text-sm font-medium">
              <span>Total</span>
              <span>{fmt(4350000)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Activité récente</CardTitle>
            <Badge variant="outline" className="text-xs">5 dernières courses</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {RECENT_RIDES.map((ride) => (
              <div key={ride.id} className="flex items-center gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                  ride.status === 'Terminée' ? 'bg-emerald-100 dark:bg-emerald-900/30' :
                  ride.status === 'Annulée' ? 'bg-red-100 dark:bg-red-900/30' :
                  'bg-amber-100 dark:bg-amber-900/30'
                }`}>
                  {ride.status === 'Terminée' ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> :
                   ride.status === 'Annulée' ? <X className="w-4 h-4 text-red-600 dark:text-red-400" /> :
                   <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{ride.employee}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <Route className="w-3 h-3" /> {ride.route}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold">{ride.fare > 0 ? fmt(ride.fare) : '—'}</p>
                  <p className="text-xs text-muted-foreground">{ride.date}</p>
                </div>
                <StatusBadge status={ride.status} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ══════════════════════════════════════════════════════
// TAB 2 — EMPLOYEES
// ══════════════════════════════════════════════════════
function EmployeesTab({
  search, setSearch, deptFilter, setDeptFilter, statusFilter, setStatusFilter,
  employees, onAdd, onViewDetail,
}: {
  search: string; setSearch: (v: string) => void
  deptFilter: string; setDeptFilter: (v: string) => void
  statusFilter: string; setStatusFilter: (v: string) => void
  employees: Employee[]; onAdd: () => void; onViewDetail: (e: Employee) => void
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Employés</h2>
          <p className="text-sm text-muted-foreground">{employees.length} collaborateurs</p>
        </div>
        <Button onClick={onAdd} className="gap-2">
          <UserPlus className="w-4 h-4" /> Ajouter un employé
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Rechercher par nom ou email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={deptFilter} onValueChange={setDeptFilter}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder="Département" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les départements</SelectItem>
            {DEPARTMENTS.map((d) => (
              <SelectItem key={d} value={d}>{d}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[150px]">
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous</SelectItem>
            <SelectItem value="actif">Actif</SelectItem>
            <SelectItem value="inactif">Inactif</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Employee Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 max-h-[72vh] overflow-y-auto mova-scrollbar pr-1">
        {employees.map((emp) => {
          const usagePct = emp.monthlyLimit > 0 ? Math.round((emp.totalSpent / emp.monthlyLimit) * 100) : 0
          return (
            <Card key={emp.id} className="mova-card-hover">
              <CardContent className="p-4 space-y-4">
                {/* Header */}
                <div className="flex items-start gap-3">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-sm font-medium">
                      {emp.name.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold truncate">{emp.name}</p>
                      <StatusBadge status={emp.status} />
                    </div>
                    <p className="text-xs text-muted-foreground">{emp.position} — {emp.department}</p>
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="text-center">
                    <p className="text-base font-bold">{emp.monthlyRides}</p>
                    <p className="text-[10px] text-muted-foreground">Courses/mois</p>
                  </div>
                  <div className="text-center">
                    <p className="text-base font-bold">{fmtShort(emp.totalSpent)}</p>
                    <p className="text-[10px] text-muted-foreground">Dépensé</p>
                  </div>
                  <div className="text-center">
                    <p className="text-base font-bold text-xs">{emp.lastRide.slice(5)}</p>
                    <p className="text-[10px] text-muted-foreground">Dernière course</p>
                  </div>
                </div>

                {/* Limit */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Limite mensuelle</span>
                    <span className="font-medium">{fmt(emp.totalSpent)} / {fmt(emp.monthlyLimit)}</span>
                  </div>
                  <Progress value={usagePct} className={`h-1.5 ${getProgressColor(usagePct)}`} />
                </div>

                {/* Actions */}
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" className="flex-1 gap-1 text-xs" onClick={() => onViewDetail(emp)}>
                    <Eye className="w-3.5 h-3.5" /> Détails
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1 text-xs" onClick={() => toast.info('Fonctionnalité disponible bientôt')}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  {emp.status === 'actif' && (
                    <Button variant="outline" size="sm" className="gap-1 text-xs text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20" onClick={() => toast.info('Fonctionnalité disponible bientôt')}>
                      <Ban className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

// ── Add Employee Dialog ──
function AddEmployeeDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', department: 'Direction', position: '', limit: '100000' })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ajouter un employé</DialogTitle>
          <DialogDescription>Remplissez les informations du nouveau collaborateur</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Nom complet</Label>
            <Input placeholder="Ex: Mamadou Bah" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Email</Label>
              <Input type="email" placeholder="email@guicopres.gn" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Téléphone</Label>
              <Input placeholder="+224 6XX XX XX XX" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Département</Label>
              <Select value={form.department} onValueChange={(v) => setForm({ ...form, department: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Poste</Label>
              <Input placeholder="Ex: Ingénieur" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Limite mensuelle (GNF)</Label>
            <Input type="number" value={form.limit} onChange={(e) => setForm({ ...form, limit: e.target.value })} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button onClick={() => { toast.success(`Employé ${form.name} ajouté avec succès`); onOpenChange(false) }}>
            Ajouter
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Employee Detail Dialog ──
function EmployeeDetailDialog({ employee, onClose }: { employee: Employee | null; onClose: () => void }) {
  if (!employee) return null
  const usagePct = employee.monthlyLimit > 0 ? Math.round((employee.totalSpent / employee.monthlyLimit) * 100) : 0
  return (
    <Dialog open={!!employee} onOpenChange={() => onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Détails de l&apos;employé</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-14 w-14">
              <AvatarFallback className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 text-lg font-bold">
                {employee.name.split(' ').map(n => n[0]).join('')}
              </AvatarFallback>
            </Avatar>
            <div>
              <h3 className="text-lg font-bold">{employee.name}</h3>
              <p className="text-sm text-muted-foreground">{employee.position} — {employee.department}</p>
              <StatusBadge status={employee.status} />
            </div>
          </div>
          <Separator />
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="space-y-1">
              <p className="text-muted-foreground text-xs">Email</p>
              <p className="font-medium flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-muted-foreground" /> {employee.email}</p>
            </div>
            <div className="space-y-1">
              <p className="text-muted-foreground text-xs">Téléphone</p>
              <p className="font-medium flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-muted-foreground" /> {employee.phone}</p>
            </div>
            <div className="space-y-1">
              <p className="text-muted-foreground text-xs">Courses ce mois</p>
              <p className="font-medium text-lg">{employee.monthlyRides}</p>
            </div>
            <div className="space-y-1">
              <p className="text-muted-foreground text-xs">Total dépensé</p>
              <p className="font-medium text-lg">{fmt(employee.totalSpent)}</p>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Limite mensuelle</span>
              <span className="font-medium">{fmt(employee.totalSpent)} / {fmt(employee.monthlyLimit)}</span>
            </div>
            <Progress value={usagePct} className={`h-2 ${getProgressColor(usagePct)}`} />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ══════════════════════════════════════════════════════
// TAB 3 — BOOKINGS
// ══════════════════════════════════════════════════════
function BookingsTab({
  filter, setFilter, bookings, onAdd,
}: {
  filter: string; setFilter: (v: string) => void
  bookings: Booking[]; onAdd: () => void
}) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Réservations</h2>
          <p className="text-sm text-muted-foreground">{bookings.length} réservations</p>
        </div>
        <Button onClick={onAdd} className="gap-2">
          <Plus className="w-4 h-4" /> Réserver pour un collaborateur
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {['all', 'Planifiée', 'En cours', 'Terminée', 'Annulée'].map((s) => (
          <Button
            key={s}
            variant={filter === s ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilter(s)}
            className={filter === s ? '' : 'text-muted-foreground'}
          >
            {s === 'all' ? 'Toutes' : s}
          </Button>
        ))}
      </div>

      {/* Bookings Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[100px]">Date</TableHead>
                  <TableHead>Employé</TableHead>
                  <TableHead className="hidden md:table-cell">Trajet</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead className="hidden lg:table-cell">Centre de coûts</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead className="text-right">Tarif</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {bookings.map((b) => (
                  <TableRow key={b.id} className="hover:bg-muted/50">
                    <TableCell className="text-sm">
                      <div>{b.date.slice(5)}</div>
                      <div className="text-xs text-muted-foreground">{b.time}</div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Avatar className="h-7 w-7">
                          <AvatarFallback className="text-[10px] bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400">
                            {b.employee.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium">{b.employee}</p>
                          <p className="text-xs text-muted-foreground">{b.employeeDept}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <p className="text-sm flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-emerald-500" /> {b.pickup}
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <ArrowRight className="w-3 h-3" /> {b.dropoff}
                      </p>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="text-xs">
                        {b.service}
                      </Badge>
                    </TableCell>
                    <TableCell className="hidden lg:table-cell text-xs text-muted-foreground">
                      {b.costCenter}
                    </TableCell>
                    <TableCell><StatusBadge status={b.status} /></TableCell>
                    <TableCell className="text-right text-sm font-medium">
                      {b.fare > 0 ? fmt(b.fare) : '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ── Add Booking Dialog ──
function AddBookingDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [form, setForm] = useState({
    employee: '', pickup: '', dropoff: '', date: '', time: '',
    service: 'Standard', costCenter: '', instructions: '',
  })
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto mova-scrollbar">
        <DialogHeader>
          <DialogTitle>Réserver pour un collaborateur</DialogTitle>
          <DialogDescription>Planifiez une course pour un employé</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Collaborateur</Label>
            <Select value={form.employee} onValueChange={(v) => setForm({ ...form, employee: v })}>
              <SelectTrigger><SelectValue placeholder="Sélectionner un employé" /></SelectTrigger>
              <SelectContent>
                {DEMO_EMPLOYEES.filter(e => e.status === 'actif').map((e) => (
                  <SelectItem key={e.id} value={e.name}>{e.name} — {e.department}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Point de départ</Label>
              <Input placeholder="Ex: Kaloum — Bureau" value={form.pickup} onChange={(e) => setForm({ ...form, pickup: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Destination</Label>
              <Input placeholder="Ex: Aéroport Gbessia" value={form.dropoff} onChange={(e) => setForm({ ...form, dropoff: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Date</Label>
              <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Heure</Label>
              <Input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Type de service</Label>
              <Select value={form.service} onValueChange={(v) => setForm({ ...form, service: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Standard">Standard</SelectItem>
                  <SelectItem value="Premium">Premium</SelectItem>
                  <SelectItem value="Moto">Moto</SelectItem>
                  <SelectItem value="Livraison">Livraison</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Centre de coûts</Label>
              <Select value={form.costCenter} onValueChange={(v) => setForm({ ...form, costCenter: v })}>
                <SelectTrigger><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                <SelectContent>
                  {DEMO_COST_CENTERS.map((cc) => (
                    <SelectItem key={cc.id} value={cc.name}>{cc.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label>Instructions spéciales</Label>
            <Textarea placeholder="Instructions pour le chauffeur..." value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} rows={3} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button>
          <Button onClick={() => { toast.success('Réservation créée avec succès'); onOpenChange(false) }}>
            Confirmer la réservation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ══════════════════════════════════════════════════════
// TAB 4 — INVOICES
// ══════════════════════════════════════════════════════
function InvoicesTab({ onViewDetail }: { onViewDetail: (inv: Invoice) => void }) {
  const totalTTC = DEMO_INVOICES.reduce((s, i) => s + i.amountTTC, 0)
  const paidTotal = DEMO_INVOICES.filter(i => i.status === 'Payée').reduce((s, i) => s + i.amountTTC, 0)
  const pendingTotal = DEMO_INVOICES.filter(i => i.status !== 'Payée').reduce((s, i) => s + i.amountTTC, 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Factures</h2>
          <p className="text-sm text-muted-foreground">Gestion de la facturation</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={() => toast.info('Export CSV en cours...')}>
            <Download className="w-4 h-4" /> Exporter en CSV
          </Button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="mova-card-hover">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                <Receipt className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Total TTC</p>
                <p className="text-lg font-bold">{fmt(totalTTC)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="mova-card-hover">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center">
                <Check className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Payées</p>
                <p className="text-lg font-bold">{fmt(paidTotal)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="mova-card-hover">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">En attente / En retard</p>
                <p className="text-lg font-bold">{fmt(pendingTotal)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Invoice Chart */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Factures mensuelles</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={invoiceChartConfig} className="h-[240px] w-full">
            <BarChart data={INVOICE_CHART} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
              <XAxis dataKey="month" axisLine={false} tickLine={false} />
              <YAxis axisLine={false} tickLine={false} tickFormatter={(v) => fmtShort(v)} />
              <ChartTooltip content={<ChartTooltipContent formatter={(v) => fmt(Number(v))} />} />
              <Bar dataKey="total" radius={[6, 6, 0, 0]} fill="oklch(0.696 0.17 162.48)" />
            </BarChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Invoice Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Historique des factures</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>N° Facture</TableHead>
                  <TableHead>Période</TableHead>
                  <TableHead>Courses</TableHead>
                  <TableHead className="text-right">Montant TTC</TableHead>
                  <TableHead>Statut</TableHead>
                  <TableHead>Échéance</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {DEMO_INVOICES.map((inv) => (
                  <TableRow key={inv.id} className="hover:bg-muted/50">
                    <TableCell className="font-medium text-sm">{inv.number}</TableCell>
                    <TableCell className="text-sm">{inv.period}</TableCell>
                    <TableCell className="text-sm">{inv.ridesCount}</TableCell>
                    <TableCell className="text-right text-sm font-semibold">{fmt(inv.amountTTC)}</TableCell>
                    <TableCell><StatusBadge status={inv.status} /></TableCell>
                    <TableCell className="text-sm text-muted-foreground">{inv.dueDate}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onViewDetail(inv)} title="Voir détails">
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => toast.info('Téléchargement de la facture PDF...')} title="Télécharger PDF">
                          <Download className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ── Invoice Detail Dialog ──
function InvoiceDetailDialog({ invoice, onClose }: { invoice: Invoice | null; onClose: () => void }) {
  if (!invoice) return null
  return (
    <Dialog open={!!invoice} onOpenChange={() => onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Détails de la facture {invoice.number}</DialogTitle>
          <DialogDescription>{invoice.period}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <StatusBadge status={invoice.status} />
            <span className="text-sm text-muted-foreground">
              {invoice.paidDate ? `Payée le ${invoice.paidDate}` : `Échéance: ${invoice.dueDate}`}
            </span>
          </div>
          <Separator />
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Nombre de courses</span>
              <span className="font-medium">{invoice.ridesCount}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Montant HT</span>
              <span className="font-medium">{fmt(invoice.amountHT)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">TVA (18%)</span>
              <span className="font-medium">{fmt(invoice.tva)}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-base font-bold">
              <span>Total TTC</span>
              <span>{fmt(invoice.amountTTC)}</span>
            </div>
          </div>
          <Separator />
          <div className="text-sm text-muted-foreground">
            <p>Facturé à:</p>
            <p className="font-medium text-foreground mt-1">{COMPANY.name}</p>
            <p>{COMPANY.address}</p>
            <p>{COMPANY.siret}</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => toast.info('Téléchargement en cours...')} className="gap-2">
            <Download className="w-4 h-4" /> Télécharger PDF
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ══════════════════════════════════════════════════════
// TAB 5 — COST CENTERS
// ══════════════════════════════════════════════════════
function CostCentersTab() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold">Centres de coûts</h2>
          <p className="text-sm text-muted-foreground">{DEMO_COST_CENTERS.length} centres de coûts</p>
        </div>
        <Button className="gap-2" onClick={() => toast.info('Fonctionnalité disponible bientôt')}>
          <Plus className="w-4 h-4" /> Ajouter un centre
        </Button>
      </div>

      {/* Budget Allocation — Div-Based Bars */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Allocation budgétaire</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {DEMO_COST_CENTERS.map((cc) => {
            const pct = cc.budget > 0 ? Math.round((cc.used / cc.budget) * 100) : 0
            const barColor = pct >= 100 ? 'bg-red-500' : pct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'
            return (
              <div key={cc.id} className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">{cc.name}</span>
                  <span className="text-muted-foreground">{fmt(cc.used)} / {fmt(cc.budget)} ({pct}%)</span>
                </div>
                <div className="relative h-7 bg-muted rounded-lg overflow-hidden">
                  {/* Budget background */}
                  <div className="absolute inset-y-0 left-0 right-0 bg-muted rounded-lg" />
                  {/* Used foreground */}
                  <div
                    className={`absolute inset-y-0 left-0 rounded-lg transition-all duration-500 ${barColor}`}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                  {/* Percentage label */}
                  <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white mix-blend-difference">
                    {pct}%
                  </span>
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>

      {/* Cost Center Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {DEMO_COST_CENTERS.map((cc) => {
          const pct = Math.round((cc.used / cc.budget) * 100)
          const isCritical = pct >= 90
          return (
            <Card key={cc.id} className={`mova-card-hover ${isCritical ? 'border-red-200 dark:border-red-800' : ''}`}>
              <CardContent className="p-5 space-y-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      isCritical ? 'bg-red-100 dark:bg-red-900/30' :
                      pct >= 75 ? 'bg-amber-100 dark:bg-amber-900/30' :
                      'bg-emerald-100 dark:bg-emerald-900/30'
                    }`}>
                      {isCritical ? <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" /> :
                       <Building className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold">{cc.name}</h3>
                      <p className="text-xs text-muted-foreground">{cc.employeeCount} employés</p>
                    </div>
                  </div>
                  {isCritical && (
                    <Badge variant="outline" className="text-red-600 border-red-200 dark:text-red-400 dark:border-red-800 text-xs">
                      Budget critique
                    </Badge>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Budget alloué</span>
                    <span className="font-medium">{fmt(cc.budget)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Utilisé</span>
                    <span className={`font-medium ${isCritical ? 'text-red-600 dark:text-red-400' : ''}`}>{fmt(cc.used)} ({pct}%)</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Restant</span>
                    <span className="font-medium">{fmt(cc.budget - cc.used)}</span>
                  </div>
                </div>

                <Progress value={pct} className={`h-2.5 ${getProgressColor(pct)}`} />

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="w-3 h-3" /> Responsable: {cc.manager}</span>
                  <span>Dernière MAJ: {cc.lastUpdate.slice(5)}</span>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════
// TAB 6 — SETTINGS
// ══════════════════════════════════════════════════════
function SettingsTab({
  settings, setSettings,
}: {
  settings: typeof defaultSettings
  setSettings: React.Dispatch<React.SetStateAction<typeof defaultSettings>>
}) {
  // We define defaultSettings inline to avoid a circular reference
  // The actual initial state comes from the parent
  const update = <K extends keyof typeof settings>(key: K, value: (typeof settings)[K]) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  const updateService = (key: string, value: boolean) => {
    setSettings((prev) => ({ ...prev, services: { ...prev.services, [key]: value } }))
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-xl font-bold">Paramètres</h2>
        <p className="text-sm text-muted-foreground">Configuration de votre espace entreprise</p>
      </div>

      {/* Company Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Building2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            Informations de l&apos;entreprise
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Nom de l&apos;entreprise</Label>
              <Input value={settings.companyName} onChange={(e) => update('companyName', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>SIRET</Label>
              <Input value={settings.siret} onChange={(e) => update('siret', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Adresse</Label>
              <Input value={settings.address} onChange={(e) => update('address', e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Contact</Label>
              <Input value={settings.contact} onChange={(e) => update('contact', e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mobility Policy */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            Politique de mobilité
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Service Types */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Types de services autorisés</Label>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: 'standard', label: 'Standard', desc: 'Voiture standard' },
                { key: 'premium', label: 'Premium', desc: 'Voiture premium' },
                { key: 'moto', label: 'Moto', desc: 'Moto-taxi' },
                { key: 'livraison', label: 'Livraison', desc: 'Service de livraison' },
              ].map((s) => (
                <div key={s.key} className="flex items-center gap-3 p-3 rounded-lg border border-border/50">
                  <Checkbox
                    checked={settings.services[s.key as keyof typeof settings.services]}
                    onCheckedChange={(checked) => updateService(s.key, !!checked)}
                  />
                  <div>
                    <p className="text-sm font-medium">{s.label}</p>
                    <p className="text-xs text-muted-foreground">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Max Fare */}
          <div className="space-y-2">
            <Label>Tarif maximum par course (GNF)</Label>
            <Input
              type="number"
              value={settings.maxFare}
              onChange={(e) => update('maxFare', e.target.value)}
              className="max-w-xs"
            />
            <p className="text-xs text-muted-foreground">Les courses dépassant ce montant nécessiteront une approbation</p>
          </div>

          {/* Allowed Hours */}
          <div className="space-y-3">
            <Label>Heures autorisées</Label>
            <div className="flex items-center gap-4">
              <Input
                type="number"
                value={settings.hourStart}
                onChange={(e) => update('hourStart', e.target.value)}
                className="w-24"
                min="0"
                max="23"
              />
              <span className="text-muted-foreground font-medium">h —</span>
              <Input
                type="number"
                value={settings.hourEnd}
                onChange={(e) => update('hourEnd', e.target.value)}
                className="w-24"
                min="0"
                max="23"
              />
              <span className="text-muted-foreground font-medium">h</span>
            </div>
          </div>

          {/* Approval Threshold */}
          <div className="space-y-2">
            <Label>Approbation requise pour les courses dépassant (GNF)</Label>
            <Input
              type="number"
              value={settings.approvalThreshold}
              onChange={(e) => update('approvalThreshold', e.target.value)}
              className="max-w-xs"
            />
          </div>

          {/* Weekend Rides */}
          <div className="flex items-center justify-between p-3 rounded-lg border border-border/50">
            <div>
              <p className="text-sm font-medium">Courses le week-end</p>
              <p className="text-xs text-muted-foreground">Autoriser les courses les samedis et dimanches</p>
            </div>
            <Switch
              checked={settings.weekendRides}
              onCheckedChange={(checked) => update('weekendRides', checked)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Bell className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between p-3 rounded-lg border border-border/50">
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Notifications par email</p>
                <p className="text-xs text-muted-foreground">Recevoir les alertes par email</p>
              </div>
            </div>
            <Switch checked={settings.notifEmail} onCheckedChange={(checked) => update('notifEmail', checked)} />
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg border border-border/50">
            <div className="flex items-center gap-3">
              <MessageCircle className="w-4 h-4 text-muted-foreground" />
              <div>
                <p className="text-sm font-medium">Notifications par SMS</p>
                <p className="text-xs text-muted-foreground">Recevoir les alertes par SMS</p>
              </div>
            </div>
            <Switch checked={settings.notifSms} onCheckedChange={(checked) => update('notifSms', checked)} />
          </div>
        </CardContent>
      </Card>

      {/* API Integration */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Globe className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            Intégration API
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label className="flex items-center gap-1">
              <Webhook className="w-3.5 h-3.5" /> Webhook URL
            </Label>
            <div className="flex gap-2">
              <Input value={settings.webhookUrl} onChange={(e) => update('webhookUrl', e.target.value)} className="flex-1 font-mono text-sm" />
              <Button variant="outline" size="icon" onClick={() => { navigator.clipboard.writeText(settings.webhookUrl); toast.success('URL copiée') }}>
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-1">
              <Key className="w-3.5 h-3.5" /> Clé API
            </Label>
            <div className="flex gap-2">
              <Input value={settings.apiKey} onChange={(e) => update('apiKey', e.target.value)} className="flex-1 font-mono text-sm" type="password" />
              <Button variant="outline" size="icon" onClick={() => { navigator.clipboard.writeText(settings.apiKey); toast.success('Clé API copiée') }}>
                <Copy className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="icon" onClick={() => toast.info('Documentation API ouverte dans un nouvel onglet')}>
                <ExternalLink className="w-4 h-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Gardez cette clé secrète. Elle est utilisée pour authentifier les requêtes API.</p>
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button size="lg" className="gap-2 px-8" onClick={() => toast.success('Paramètres sauvegardés avec succès')}>
          <Save className="w-4 h-4" /> Sauvegarder
        </Button>
      </div>
    </div>
  )
}

// Type for the default settings reference
const defaultSettings = {
  companyName: COMPANY.name,
  siret: COMPANY.siret,
  address: COMPANY.address,
  contact: COMPANY.contact,
  services: { standard: true, premium: true, moto: false, livraison: true } as Record<string, boolean>,
  maxFare: '50000',
  hourStart: '6',
  hourEnd: '23',
  approvalThreshold: '25000',
  weekendRides: true,
  notifEmail: true,
  notifSms: false,
  webhookUrl: 'https://guicopres.gn/api/mova/webhook',
  apiKey: 'mk_live_gn_2024_a8f3e2d1c4b5a6d7e8f9',
}
