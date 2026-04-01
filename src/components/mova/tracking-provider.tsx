"use client"

/**
 * MOVA Tracking Provider
 * ======================
 * A React context provider that wraps the Socket.IO tracking connection
 * and provides it to the entire component tree.
 *
 * Usage:
 *   // In layout.tsx or page.tsx:
 *   <TrackingProvider>
 *     <YourApp />
 *   </TrackingProvider>
 *
 *   // In any child component:
 *   const tracking = useTrackingContext()
 *   tracking.joinAsDriver({ driverId: "xxx", zone: "Kaloum", lat: 9.5, lng: -13.7 })
 *
 * The provider:
 *   - Manages the socket connection lifecycle
 *   - Stores the current ride data in state
 *   - Tracks driver location during active rides
 *   - Provides convenient methods for all tracking operations
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef,
  type ReactNode,
} from "react"
import {
  useTracking,
  type ConnectionStatus,
  type NearbyDriver,
  type RideAssignedData,
  type RideTrackData,
  type RideCompletedData,
  type RideStatusUpdate,
  type RideAvailableData,
  type RideRequestedData,
  type RideAcceptedData,
} from "@/hooks/use-tracking"

// ─── Context Types ───────────────────────────────────────────────────────────

interface TrackingContextValue {
  /** Socket connection status */
  connectionStatus: ConnectionStatus
  /** Whether connected to tracking service */
  isConnected: boolean
  /** Socket ID */
  socketId: string | null

  /** Current ride status (if any) */
  currentRideStatus: string | null
  /** Current ride ID */
  currentRideId: string | null
  /** Real-time driver location during active ride */
  driverLocation: { lat: number; lng: number; timestamp: number } | null
  /** Assigned driver info (when ride is accepted) */
  assignedDriver: RideAssignedData | null
  /** Nearby available drivers */
  nearbyDrivers: NearbyDriver[]
  /** Pending ride request data */
  pendingRide: RideRequestedData | null
  /** Last error message from the tracking service */
  lastError: string | null

  // ── Driver Methods ──────────────────────────────────────────────────

  joinAsDriver: (data: {
    driverId: string
    zone: string
    lat: number
    lng: number
    name?: string
    vehicleType?: string
    vehiclePlate?: string
    rating?: number
  }) => void
  updateLocation: (data: { driverId: string; lat: number; lng: number }) => void
  goOnline: (data: { driverId: string }) => void
  goOffline: (data: { driverId: string }) => void

  // ── Passenger Methods ───────────────────────────────────────────────

  joinAsPassenger: (data: { passengerId: string; name?: string }) => void
  requestRide: (data: {
    passengerId: string
    pickupLat: number
    pickupLng: number
    pickupZone: string
    dropoffLat: number
    dropoffLng: number
    dropoffZone: string
  }) => void
  cancelRide: (data: { rideId: string }) => void
  getNearbyDrivers: (data: { zone: string; lat?: number; lng?: number }) => void

  // ── Ride Methods ────────────────────────────────────────────────────

  acceptRide: (data: { rideId: string; driverId: string }) => void
  startRide: (data: { rideId: string }) => void
  completeRide: (data: { rideId: string; fare?: number }) => void

  // ── Utility ─────────────────────────────────────────────────────────

  disconnect: () => void
  reconnect: () => void
  clearError: () => void
}

const TrackingContext = createContext<TrackingContextValue | null>(null)

// ─── Provider Component ──────────────────────────────────────────────────────

interface TrackingProviderProps {
  children: ReactNode
}

export function TrackingProvider({ children }: TrackingProviderProps) {
  const tracking = useTracking()

  // ── State ─────────────────────────────────────────────────────────────

  const [currentRideStatus, setCurrentRideStatus] = useState<string | null>(null)
  const [currentRideId, setCurrentRideId] = useState<string | null>(null)
  const [driverLocation, setDriverLocation] = useState<{
    lat: number
    lng: number
    timestamp: number
  } | null>(null)
  const [assignedDriver, setAssignedDriver] = useState<RideAssignedData | null>(null)
  const [nearbyDrivers, setNearbyDrivers] = useState<NearbyDriver[]>([])
  const [pendingRide, setPendingRide] = useState<RideRequestedData | null>(null)
  const [lastError, setLastError] = useState<string | null>(null)

  const locationUpdateTimerRef = useRef<NodeJS.Timeout | null>(null)
  const simulationActiveRef = useRef(false)

  // ── Clear error ──────────────────────────────────────────────────────

  const clearError = useCallback(() => {
    setLastError(null)
  }, [])

  // ── Auto-clear error after 5 seconds ─────────────────────────────────

  useEffect(() => {
    if (lastError) {
      const timer = setTimeout(() => setLastError(null), 5000)
      return () => clearTimeout(timer)
    }
  }, [lastError])

  // ── Register event listeners ─────────────────────────────────────────

  useEffect(() => {
    tracking.on({
      // Passenger: ride request acknowledged
      onRideRequested: (data: RideRequestedData) => {
        setPendingRide(data)
        setCurrentRideId(data.rideId)
        setCurrentRideStatus("pending")
      },

      // Driver: new ride available in zone
      onRideAvailable: (data: RideAvailableData) => {
        // This is handled by the driver dashboard component
        console.log("[TrackingProvider] Ride available:", data.rideId)
      },

      // Passenger: driver accepted the ride
      onRideAssigned: (data: RideAssignedData) => {
        setAssignedDriver(data)
        setCurrentRideId(data.rideId)
        setCurrentRideStatus("accepted")
        setPendingRide(null)
      },

      // Driver: ride accepted confirmation
      onRideAccepted: (data: RideAcceptedData) => {
        setCurrentRideId(data.rideId)
        setCurrentRideStatus("accepted")
        console.log("[TrackingProvider] Ride accepted as driver:", data.rideId)
      },

      // Both: ride status update (started, etc.)
      onRideStatusUpdate: (data: RideStatusUpdate) => {
        setCurrentRideStatus(data.status)
        if (data.rideId) setCurrentRideId(data.rideId)

        // Clear state on completion or cancellation
        if (data.status === "completed" || data.status === "cancelled") {
          setAssignedDriver(null)
          setDriverLocation(null)
          if (locationUpdateTimerRef.current) {
            clearInterval(locationUpdateTimerRef.current)
            locationUpdateTimerRef.current = null
            simulationActiveRef.current = false
          }
        }

        if (data.status === "cancelled") {
          setLastError(data.message || "Ride cancelled")
        }
      },

      // Both: ride completed
      onRideCompleted: (data: RideCompletedData) => {
        setCurrentRideStatus("completed")
        setAssignedDriver(null)
        setDriverLocation(null)
        if (locationUpdateTimerRef.current) {
          clearInterval(locationUpdateTimerRef.current)
          locationUpdateTimerRef.current = null
          simulationActiveRef.current = false
        }
      },

      // Both: ride cancelled
      onRideCancelled: (data: { rideId: string; message: string }) => {
        setLastError(data.message)
        setCurrentRideStatus("cancelled")
        setAssignedDriver(null)
        setDriverLocation(null)
        setPendingRide(null)
      },

      // Passenger: no drivers available for ride
      onRideNoDrivers: (data: { rideId: string; message: string }) => {
        setLastError(data.message)
        setCurrentRideStatus(null)
        setCurrentRideId(null)
        setPendingRide(null)
      },

      // Passenger: real-time driver location during ride
      onDriverLocation: (data: RideTrackData) => {
        setDriverLocation({
          lat: data.lat,
          lng: data.lng,
          timestamp: data.timestamp,
        })
      },

      // Passenger: nearby available drivers
      onDriverNearby: (data: { drivers: NearbyDriver[]; count: number; zone: string }) => {
        setNearbyDrivers(data.drivers)
      },

      // Error from server
      onError: (data: { message: string }) => {
        setLastError(data.message)
      },

      // Service shutdown notice
      onServiceShutdown: (data: { message: string }) => {
        setLastError(data.message)
      },
    })

    return () => {
      tracking.off()
    }
  }, [tracking])

  // ── Driver Location Simulation ───────────────────────────────────────
  // When a driver joins and goes online, we can simulate slight movement
  // to make the demo more realistic. This is a client-side feature.

  const startDriverSimulation = useCallback(
    (driverId: string, lat: number, lng: number) => {
      if (simulationActiveRef.current) return
      simulationActiveRef.current = true

      let simLat = lat
      let simLng = lng

      locationUpdateTimerRef.current = setInterval(() => {
        // Slightly randomize position to simulate movement
        simLat += (Math.random() - 0.5) * 0.0005
        simLng += (Math.random() - 0.5) * 0.0005
        tracking.updateLocation({ driverId, lat: simLat, lng: simLng })
      }, 3000) // Update every 3 seconds
    },
    [tracking]
  )

  // ── Wrapped Methods ──────────────────────────────────────────────────

  const joinAsDriverWrapped = useCallback(
    (data: {
      driverId: string
      zone: string
      lat: number
      lng: number
      name?: string
      vehicleType?: string
      vehiclePlate?: string
      rating?: number
    }) => {
      tracking.joinAsDriver(data)
      // Start location simulation for demo purposes
      startDriverSimulation(data.driverId, data.lat, data.lng)
    },
    [tracking, startDriverSimulation]
  )

  // ── Cleanup on unmount ───────────────────────────────────────────────

  useEffect(() => {
    return () => {
      if (locationUpdateTimerRef.current) {
        clearInterval(locationUpdateTimerRef.current)
      }
    }
  }, [])

  // ── Context Value ────────────────────────────────────────────────────

  const value: TrackingContextValue = {
    connectionStatus: tracking.connectionStatus,
    isConnected: tracking.isConnected,
    socketId: tracking.socketId,

    currentRideStatus,
    currentRideId,
    driverLocation,
    assignedDriver,
    nearbyDrivers,
    pendingRide,
    lastError,

    joinAsDriver: joinAsDriverWrapped,
    updateLocation: tracking.updateLocation,
    goOnline: tracking.goOnline,
    goOffline: tracking.goOffline,

    joinAsPassenger: tracking.joinAsPassenger,
    requestRide: tracking.requestRide,
    cancelRide: tracking.cancelRide,
    getNearbyDrivers: tracking.getNearbyDrivers,

    acceptRide: tracking.acceptRide,
    startRide: tracking.startRide,
    completeRide: tracking.completeRide,

    disconnect: tracking.disconnect,
    reconnect: tracking.reconnect,
    clearError,
  }

  return (
    <TrackingContext.Provider value={value}>
      {children}
    </TrackingContext.Provider>
  )
}

// ─── Consumer Hook ────────────────────────────────────────────────────────────

/**
 * Access the tracking context from any component inside TrackingProvider.
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const tracking = useTrackingContext()
 *
 *   if (!tracking.isConnected) return <p>Connecting...</p>
 *
 *   return (
 *     <button onClick={() => tracking.getNearbyDrivers({ zone: "Kaloum" })}>
 *       Find Drivers
 *     </button>
 *   )
 * }
 * ```
 */
export function useTrackingContext(): TrackingContextValue {
  const context = useContext(TrackingContext)
  if (!context) {
    throw new Error(
      "useTrackingContext must be used within a <TrackingProvider>. " +
        "Wrap your component tree with <TrackingProvider> to enable real-time tracking."
    )
  }
  return context
}
