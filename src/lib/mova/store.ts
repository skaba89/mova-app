import { create } from "zustand"

export type View = "landing" | "passenger" | "driver" | "admin" | "auth" | "wallet" | "corporate" | "delivery" | "moto" | "carpool" | "intercity" | "school" | "promotions" | "referral" | "profile" | "monitoring"

export interface User {
  id: string
  name: string
  email: string
  phone: string
  role: "passenger" | "driver" | "admin" | "courier" | "business"
  avatar?: string | null
  isOnline: boolean
  rating: number
  totalRides: number
  zone?: string | null
  currentLat?: number | null
  currentLng?: number | null
}

export interface Ride {
  id: string
  status: "pending" | "accepted" | "in_progress" | "completed" | "cancelled"
  passengerId: string
  driverId?: string | null
  vehicleId?: string | null
  pickupAddress: string
  pickupLat: number
  pickupLng: number
  pickupZone: string
  dropoffAddress: string
  dropoffLat: number
  dropoffLng: number
  dropoffZone: string
  estimatedFare: number
  actualFare?: number | null
  distance?: number | null
  duration?: number | null
  passengerRating?: number | null
  driverRating?: number | null
  passengerNote?: string | null
  driverNote?: string | null
  startedAt?: string | null
  completedAt?: string | null
  cancelledAt?: string | null
  createdAt: string
  passenger?: User
  driver?: User
  vehicle?: {
    id: string
    type: string
    brand: string
    model: string
    plate: string
    color?: string | null
  } | null
}

export interface Zone {
  id: string
  name: string
  nameFr: string
  lat: number
  lng: number
  radius: number
}

export interface AppStats {
  totalRides: number
  activeDrivers: number
  totalPassengers: number
  totalRevenue: number
  averageRating: number
}

interface AppState {
  // Navigation
  currentView: View
  previousView: View
  setView: (view: View) => void
  goBack: () => void

  // Auth (JWT-based)
  user: User | null
  token: string | null
  isAuthenticated: boolean
  setUser: (user: User | null, token?: string | null) => void
  loginAs: (role: "passenger" | "driver" | "admin") => void
  logout: () => void
  login: (identifier: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (data: { name: string; email: string; phone: string; password: string; role: string }) => Promise<{ success: boolean; error?: string }>
  checkAuth: () => Promise<void>

  // Booking
  pickupAddress: string
  dropoffAddress: string
  selectedVehicleType: "standard" | "premium" | "van"
  estimatedFare: number | null
  currentRide: Ride | null
  rideHistory: Ride[]
  setPickupAddress: (address: string) => void
  setDropoffAddress: (address: string) => void
  setSelectedVehicleType: (type: "standard" | "premium" | "van") => void
  setEstimatedFare: (fare: number | null) => void
  setCurrentRide: (ride: Ride | null) => void
  setRideHistory: (rides: Ride[]) => void

  // Driver
  isDriverOnline: boolean
  availableRides: Ride[]
  driverEarnings: number
  setIsDriverOnline: (online: boolean) => void
  setAvailableRides: (rides: Ride[]) => void
  setDriverEarnings: (earnings: number) => void

  // Admin
  stats: AppStats
  allRides: Ride[]
  allDrivers: User[]
  allPassengers: User[]
  zones: Zone[]
  setStats: (stats: AppStats) => void
  setAllRides: (rides: Ride[]) => void
  setAllDrivers: (drivers: User[]) => void
  setAllPassengers: (passengers: User[]) => void
  setZones: (zones: Zone[]) => void

  // UI
  isLoading: boolean
  sidebarOpen: boolean
  setIsLoading: (loading: boolean) => void
  setSidebarOpen: (open: boolean) => void
}

const TOKEN_KEY = "mova_token"
const USER_KEY = "mova_user"

function getStoredAuth(): { user: User | null; token: string | null } {
  if (typeof window === "undefined") return { user: null, token: null }
  try {
    const token = localStorage.getItem(TOKEN_KEY)
    const userStr = localStorage.getItem(USER_KEY)
    const user = userStr ? JSON.parse(userStr) : null
    return { user, token }
  } catch {
    return { user: null, token: null }
  }
}

function storeAuth(user: User | null, token: string | null) {
  if (typeof window === "undefined") return
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
  else localStorage.removeItem(USER_KEY)
}

function clearAuth() {
  if (typeof window === "undefined") return
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export const useAppStore = create<AppState>((set, get) => ({
  // Navigation
  currentView: "landing",
  previousView: "landing",
  setView: (view) =>
    set((state) => ({ currentView: view, previousView: state.currentView })),
  goBack: () =>
    set((state) => ({
      currentView: state.previousView,
      previousView: "landing",
    })),

  // Auth
  user: null,
  token: null,
  isAuthenticated: false,
  setUser: (user, token) => {
    const state = get()
    const t = token !== undefined ? token : state.token
    storeAuth(user, t)
    set({ user, token: t, isAuthenticated: !!user })
  },
  // Demo mode login (kept for dev/testing)
  loginAs: (role) => {
    const demoUser: User = {
      id: "demo",
      name: role === "admin" ? "Admin MOVA" : role === "driver" ? "Mamadou Diallo" : "Abdoulaye Camara",
      email: `${role}@mova.gn`,
      phone: "+224621000000",
      role,
      isOnline: true,
      rating: 4.8,
      totalRides: 50,
      zone: "Kaloum",
    }
    storeAuth(demoUser, "demo-token")
    set({ user: demoUser, token: "demo-token", isAuthenticated: true })
  },
  logout: () => {
    clearAuth()
    set({ user: null, token: null, isAuthenticated: false, currentView: "landing" })
  },

  // Real login with JWT
  login: async (identifier, password) => {
    try {
      const res = await fetch("/api/mova/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || "Erreur de connexion" }
      }
      const { user, token } = data
      storeAuth(user, token)
      set({ user, token, isAuthenticated: true })
      return { success: true }
    } catch {
      return { success: false, error: "Erreur de connexion au serveur" }
    }
  },

  // Real register with JWT
  register: async (formData) => {
    try {
      const res = await fetch("/api/mova/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || "Erreur lors de l'inscription" }
      }
      const { user, token } = data
      storeAuth(user, token)
      set({ user, token, isAuthenticated: true })
      return { success: true }
    } catch {
      return { success: false, error: "Erreur de connexion au serveur" }
    }
  },

  // Check stored auth on mount
  checkAuth: async () => {
    const { user, token } = getStoredAuth()
    if (!user || !token) {
      set({ user: null, token: null, isAuthenticated: false })
      return
    }
    // Verify token is still valid
    try {
      const res = await fetch("/api/mova/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        if (data.success && data.user) {
          storeAuth(data.user, token)
          set({ user: data.user, token, isAuthenticated: true })
          return
        }
      }
      // Token invalid — clear auth
      clearAuth()
      set({ user: null, token: null, isAuthenticated: false })
    } catch {
      // Network error — keep stored auth as fallback
      set({ user, token, isAuthenticated: true })
    }
  },

  // Booking
  pickupAddress: "",
  dropoffAddress: "",
  selectedVehicleType: "standard",
  estimatedFare: null,
  currentRide: null,
  rideHistory: [],
  setPickupAddress: (pickupAddress) => set({ pickupAddress }),
  setDropoffAddress: (dropoffAddress) => set({ dropoffAddress }),
  setSelectedVehicleType: (selectedVehicleType) => set({ selectedVehicleType }),
  setEstimatedFare: (estimatedFare) => set({ estimatedFare }),
  setCurrentRide: (currentRide) => set({ currentRide }),
  setRideHistory: (rideHistory) => set({ rideHistory }),

  // Driver
  isDriverOnline: true,
  availableRides: [],
  driverEarnings: 0,
  setIsDriverOnline: (isDriverOnline) => set({ isDriverOnline }),
  setAvailableRides: (availableRides) => set({ availableRides }),
  setDriverEarnings: (driverEarnings) => set({ driverEarnings }),

  // Admin
  stats: { totalRides: 0, activeDrivers: 0, totalPassengers: 0, totalRevenue: 0, averageRating: 0 },
  allRides: [],
  allDrivers: [],
  allPassengers: [],
  zones: [],
  setStats: (stats) => set({ stats }),
  setAllRides: (allRides) => set({ allRides }),
  setAllDrivers: (allDrivers) => set({ allDrivers }),
  setAllPassengers: (allPassengers) => set({ allPassengers }),
  setZones: (zones) => set({ zones }),

  // UI
  isLoading: false,
  sidebarOpen: false,
  setIsLoading: (isLoading) => set({ isLoading }),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
}))
