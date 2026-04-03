import { create } from "zustand"

export type View = "landing" | "passenger" | "driver" | "admin" | "auth" | "wallet" | "corporate" | "delivery" | "moto" | "carpool" | "intercity" | "school" | "promotions" | "referral" | "profile"

export interface User {
  id: string
  name: string
  email: string
  phone: string
  role: "passenger" | "driver" | "admin"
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

  // Auth
  user: User | null
  isAuthenticated: boolean
  setUser: (user: User | null) => void
  loginAs: (role: "passenger" | "driver" | "admin") => void
  logout: () => void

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

export const useAppStore = create<AppState>((set) => ({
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
  isAuthenticated: false,
  setUser: (user) => set({ user, isAuthenticated: !!user }),
  loginAs: (role) => set({ isAuthenticated: true, user: { id: "demo", name: role === "admin" ? "Admin MOVA" : role === "driver" ? "Mamadou Diallo" : "Abdoulaye Camara", email: `${role}@mova.gn`, phone: "+224621000000", role, isOnline: true, rating: 4.8, totalRides: 50, zone: "Kaloum" } }),
  logout: () => set({ user: null, isAuthenticated: false, currentView: "landing" }),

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
