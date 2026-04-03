"use client"

/**
 * MOVA Real-Time Tracking Hook
 * =============================
 * A React hook that provides Socket.IO client methods for real-time ride tracking.
 *
 * Usage:
 *   const tracking = useTracking()
 *   tracking.joinAsDriver({ driverId, zone, lat, lng })
 *   tracking.requestRide({ ... })
 *
 * Connection:
 *   The socket connects to the tracking service on port 3004 via Caddy proxy.
 *   URL: io("/?XTransformPort=3004")
 *
 * Event Reference:
 *   See /mini-services/tracking-service/index.ts for full event documentation.
 */

import { useEffect, useRef, useState, useCallback } from "react"

// ─── Type Definitions ────────────────────────────────────────────────────────

export interface NearbyDriver {
  driverId: string
  name: string
  zone: string
  lat: number
  lng: number
  vehicleType: string
  vehiclePlate: string
  rating: number
}

export interface RideAssignedData {
  rideId: string
  driverId: string
  driverName: string
  driverLat: number
  driverLng: number
  vehicleType: string
  vehiclePlate: string
  driverRating: number
  etaMinutes: number
  message: string
}

export interface RideTrackData {
  rideId: string
  driverId: string
  lat: number
  lng: number
  timestamp: number
}

export interface RideCompletedData {
  rideId: string
  status: string
  fare: number
  duration: number
  distance: number
  dropoffLat?: number
  dropoffLng?: number
  completedAt: number
  message: string
}

export interface RideStatusUpdate {
  rideId: string
  status: string
  startedAt?: number
  completedAt?: number
  fare?: number
  message?: string
  cancelledBy?: string
}

export interface RideRequestedData {
  rideId: string
  message: string
  pickupZone: string
  estimatedWait: string
}

export interface RideAvailableData {
  rideId: string
  passengerId: string
  pickupLat: number
  pickupLng: number
  pickupZone: string
  dropoffLat: number
  dropoffLng: number
  dropoffZone: string
  requestedAt: number
}

export interface RideAcceptedData {
  rideId: string
  passengerId: string
  pickupLat: number
  pickupLng: number
  pickupZone: string
  dropoffLat: number
  dropoffLng: number
  dropoffZone: string
  message: string
}

export type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error"

// ─── Socket type (lazy loaded) ──────────────────────────────────────────────

type SocketType = {
  connected: boolean
  emit: (event: string, data: unknown) => void
  on: (event: string, callback: (...args: unknown[]) => void) => void
  off: (event: string, callback?: (...args: unknown[]) => void) => void
  disconnect: () => void
  connect: () => void
  id?: string
}

// ─── Callback types for event listeners ──────────────────────────────────────

export interface TrackingEventListeners {
  onRideAvailable?: (data: RideAvailableData) => void
  onRideAssigned?: (data: RideAssignedData) => void
  onRideRequested?: (data: RideRequestedData) => void
  onRideAccepted?: (data: RideAcceptedData) => void
  onRideStatusUpdate?: (data: RideStatusUpdate) => void
  onRideCompleted?: (data: RideCompletedData) => void
  onRideCancelled?: (data: { rideId: string; message: string }) => void
  onRideNoDrivers?: (data: { rideId: string; message: string }) => void
  onDriverLocation?: (data: RideTrackData) => void
  onDriverNearby?: (data: { drivers: NearbyDriver[]; count: number; zone: string }) => void
  onDriverStatusChanged?: (data: { isOnline: boolean; message: string }) => void
  onDriverJoined?: (data: { success: boolean; driverId: string; zone: string; message: string }) => void
  onPassengerJoined?: (data: { success: boolean; passengerId: string; message: string }) => void
  onError?: (data: { message: string }) => void
  onServiceShutdown?: (data: { message: string }) => void
}

// ─── Hook Return Type ────────────────────────────────────────────────────────

export interface UseTrackingReturn {
  /** Current connection status */
  connectionStatus: ConnectionStatus
  /** Whether the socket is connected */
  isConnected: boolean
  /** The socket ID (if connected) */
  socketId: string | null

  // ── Driver Methods ────────────────────────────────────────────────────

  /** Register as a driver with the tracking service */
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

  /** Send a location update */
  updateLocation: (data: { driverId: string; lat: number; lng: number }) => void

  /** Go online (available for rides) */
  goOnline: (data: { driverId: string }) => void

  /** Go offline (unavailable for rides) */
  goOffline: (data: { driverId: string }) => void

  // ── Passenger Methods ─────────────────────────────────────────────────

  /** Register as a passenger */
  joinAsPassenger: (data: { passengerId: string; name?: string }) => void

  /** Request a new ride */
  requestRide: (data: {
    passengerId: string
    pickupLat: number
    pickupLng: number
    pickupZone: string
    dropoffLat: number
    dropoffLng: number
    dropoffZone: string
  }) => void

  /** Cancel a pending or active ride */
  cancelRide: (data: { rideId: string }) => void

  /** Request nearby drivers for a zone */
  getNearbyDrivers: (data: { zone: string; lat?: number; lng?: number }) => void

  // ── Ride Methods ──────────────────────────────────────────────────────

  /** Accept a ride (driver) */
  acceptRide: (data: { rideId: string; driverId: string }) => void

  /** Start a ride (driver) */
  startRide: (data: { rideId: string }) => void

  /** Complete a ride (driver) */
  completeRide: (data: { rideId: string; fare?: number }) => void

  // ── Utility ───────────────────────────────────────────────────────────

  /** Register event listeners */
  on: (listeners: TrackingEventListeners) => void

  /** Remove all registered event listeners */
  off: () => void

  /** Manually disconnect */
  disconnect: () => void

  /** Manually reconnect */
  reconnect: () => void
}

// ─── The Hook ────────────────────────────────────────────────────────────────

export function useTracking(): UseTrackingReturn {
  const socketRef = useRef<SocketType | null>(null)
  const listenersRef = useRef<Map<string, (...args: unknown[]) => void>>(new Map())
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("disconnected")
  const [socketId, setSocketId] = useState<string | null>(null)

  // ── Initialize Socket Connection ──────────────────────────────────────

  useEffect(() => {
    let mounted = true

    async function initSocket() {
      try {
        // Dynamic import — socket.io-client may not be in the main package.json
        // so we check at runtime and gracefully degrade if unavailable
        const socketIO = await import("socket.io-client")

        if (!mounted) return

        const socketInstance = socketIO.io("/?XTransformPort=3004", {
          transports: ["websocket", "polling"],
          forceNew: true,
          reconnection: true,
          reconnectionAttempts: 10,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 10000,
          timeout: 15000,
        }) as unknown as SocketType

        socketRef.current = socketInstance

        // ── Connection Lifecycle ──────────────────────────────────────

        socketInstance.on("connect", () => {
          if (!mounted) return
          setConnectionStatus("connected")
          setSocketId(socketInstance.id || null)
          console.log("[useTracking] Connected to tracking service")
        })

        socketInstance.on("disconnect", (reason: unknown) => {
          if (!mounted) return
          setConnectionStatus("disconnected")
          setSocketId(null)
          console.log("[useTracking] Disconnected:", reason)
        })

        socketInstance.on("connect_error", (err: unknown) => {
          if (!mounted) return
          setConnectionStatus("error")
          console.error("[useTracking] Connection error:", err)
        })

        socketInstance.on("reconnect", (attemptNumber: unknown) => {
          if (!mounted) return
          setConnectionStatus("connected")
          setSocketId(socketInstance.id || null)
          console.log("[useTracking] Reconnected after attempt:", attemptNumber)
        })

        socketInstance.on("reconnect_attempt", (attemptNumber: unknown) => {
          if (!mounted) return
          setConnectionStatus("connecting")
          console.log("[useTracking] Reconnection attempt:", attemptNumber)
        })

        socketInstance.on("reconnect_failed", () => {
          if (!mounted) return
          setConnectionStatus("error")
          console.error("[useTracking] Reconnection failed")
        })

        // Start connection
        socketInstance.connect()

      } catch (err) {
        console.error(
          "[useTracking] Failed to load socket.io-client. Real-time tracking will not be available.",
          err
        )
        setConnectionStatus("error")
      }
    }

    initSocket()

    return () => {
      mounted = false
      if (socketRef.current) {
        // Remove all listeners before disconnecting
        const listeners = listenersRef.current
        for (const [event, callback] of listeners) {
          socketRef.current.off(event, callback)
        }
        listeners.clear()
        socketRef.current.disconnect()
        socketRef.current = null
      }
    }
  }, [])

  // ── Helper to safely emit events ─────────────────────────────────────

  const emit = useCallback((event: string, data: unknown) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit(event, data)
    } else {
      console.warn(
        `[useTracking] Cannot emit "${event}" — socket not connected`
      )
    }
  }, [])

  // ── Driver Methods ───────────────────────────────────────────────────

  const joinAsDriver = useCallback(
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
      emit("driver:join", data)
    },
    [emit]
  )

  const updateLocation = useCallback(
    (data: { driverId: string; lat: number; lng: number }) => {
      emit("driver:location", data)
    },
    [emit]
  )

  const goOnline = useCallback(
    (data: { driverId: string }) => {
      emit("driver:go-online", data)
    },
    [emit]
  )

  const goOffline = useCallback(
    (data: { driverId: string }) => {
      emit("driver:go-offline", data)
    },
    [emit]
  )

  // ── Passenger Methods ────────────────────────────────────────────────

  const joinAsPassenger = useCallback(
    (data: { passengerId: string; name?: string }) => {
      emit("passenger:join", data)
    },
    [emit]
  )

  const requestRide = useCallback(
    (data: {
      passengerId: string
      pickupLat: number
      pickupLng: number
      pickupZone: string
      dropoffLat: number
      dropoffLng: number
      dropoffZone: string
    }) => {
      emit("passenger:request-ride", data)
    },
    [emit]
  )

  const cancelRide = useCallback(
    (data: { rideId: string }) => {
      emit("passenger:cancel-ride", data)
    },
    [emit]
  )

  const getNearbyDrivers = useCallback(
    (data: { zone: string; lat?: number; lng?: number }) => {
      emit("get:nearby-drivers", data)
    },
    [emit]
  )

  // ── Ride Methods ─────────────────────────────────────────────────────

  const acceptRide = useCallback(
    (data: { rideId: string; driverId: string }) => {
      emit("ride:accept", data)
    },
    [emit]
  )

  const startRide = useCallback(
    (data: { rideId: string }) => {
      emit("ride:start", data)
    },
    [emit]
  )

  const completeRide = useCallback(
    (data: { rideId: string; fare?: number }) => {
      emit("ride:complete", data)
    },
    [emit]
  )

  // ── Event Listener Management ────────────────────────────────────────

  /**
   * Register event listeners. Pass an object with callback functions
   * for the events you want to listen to.
   *
   * Example:
   *   tracking.on({
   *     onRideAvailable: (data) => console.log('New ride:', data),
   *     onDriverLocation: (data) => updateMap(data.lat, data.lng),
   *   })
   */
  const on = useCallback((listeners: TrackingEventListeners) => {
    const socket = socketRef.current
    if (!socket) return

    // Event name → callback mapping
    const eventMap: Array<[string, ((...args: unknown[]) => void) | undefined]> = [
      ["ride:available", listeners.onRideAvailable],
      ["ride:assigned", listeners.onRideAssigned],
      ["ride:requested", listeners.onRideRequested],
      ["ride:accepted", listeners.onRideAccepted],
      ["ride:status-update", listeners.onRideStatusUpdate],
      ["ride:completed", listeners.onRideCompleted],
      ["ride:cancelled", listeners.onRideCancelled],
      ["ride:no-drivers", listeners.onRideNoDrivers],
      ["ride:track", listeners.onDriverLocation],
      ["driver:nearby", listeners.onDriverNearby],
      ["driver:status-changed", listeners.onDriverStatusChanged],
      ["driver:joined", listeners.onDriverJoined],
      ["passenger:joined", listeners.onPassengerJoined],
      ["error", listeners.onError],
      ["service:shutdown", listeners.onServiceShutdown],
    ]

    for (const [event, callback] of eventMap) {
      if (callback) {
        // Remove previous listener for this event if any
        const prevCallback = listenersRef.current.get(event)
        if (prevCallback) {
          socket.off(event, prevCallback)
        }
        // Register the new listener
        socket.on(event, callback)
        listenersRef.current.set(event, callback)
      }
    }
  }, [])

  /**
   * Remove all registered event listeners.
   */
  const off = useCallback(() => {
    const socket = socketRef.current
    if (!socket) return

    for (const [event, callback] of listenersRef.current) {
      socket.off(event, callback)
    }
    listenersRef.current.clear()
  }, [])

  // ── Utility Methods ──────────────────────────────────────────────────

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect()
    }
  }, [])

  const reconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.connect()
    }
  }, [])

  return {
    connectionStatus,
    isConnected: connectionStatus === "connected",
    socketId,

    // Driver
    joinAsDriver,
    updateLocation,
    goOnline,
    goOffline,

    // Passenger
    joinAsPassenger,
    requestRide,
    cancelRide,
    getNearbyDrivers,

    // Ride
    acceptRide,
    startRide,
    completeRide,

    // Utility
    on,
    off,
    disconnect,
    reconnect,
  }
}
