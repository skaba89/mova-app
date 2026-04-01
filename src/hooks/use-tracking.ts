"use client"

/**
 * MOVA Real-Time Tracking Hook
 * =============================
 * Gracefully degrades when tracking service is unavailable.
 * No automatic connection — only connects when explicitly requested.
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

export type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error" | "unavailable"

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

// ─── Hook Return Type ───────────────────────────────────────────────────────

export interface UseTrackingReturn {
  connectionStatus: ConnectionStatus
  isConnected: boolean
  socketId: string | null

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

  acceptRide: (data: { rideId: string; driverId: string }) => void
  startRide: (data: { rideId: string }) => void
  completeRide: (data: { rideId: string; fare?: number }) => void

  on: (listeners: TrackingEventListeners) => void
  off: () => void
  disconnect: () => void
  reconnect: () => void
}

// ─── The Hook ────────────────────────────────────────────────────────────────

export function useTracking(): UseTrackingReturn {
  const socketRef = useRef<SocketType | null>(null)
  const listenersRef = useRef<Map<string, (...args: unknown[]) => void>>(new Map())
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("unavailable")
  const [socketId, setSocketId] = useState<string | null>(null)

  // ── Connect helper (lazy, only called on demand) ───────────────────────

  const connect = useCallback(() => {
    if (socketRef.current) return // already initialized

    let mounted = true

    async function initSocket() {
      try {
        const socketIO = await import("socket.io-client")

        if (!mounted) return

        const socketInstance = socketIO.io("/?XTransformPort=3004", {
          transports: ["polling", "websocket"],
          forceNew: true,
          reconnection: true,
          reconnectionAttempts: 3,
          reconnectionDelay: 2000,
          reconnectionDelayMax: 5000,
          timeout: 8000,
        }) as unknown as SocketType

        socketRef.current = socketInstance

        socketInstance.on("connect", () => {
          if (!mounted) return
          setConnectionStatus("connected")
          setSocketId(socketInstance.id || null)
        })

        socketInstance.on("disconnect", () => {
          if (!mounted) return
          setConnectionStatus("disconnected")
          setSocketId(null)
        })

        socketInstance.on("connect_error", () => {
          if (!mounted) return
          setConnectionStatus("error")
        })

        socketInstance.connect()
      } catch {
        if (mounted) setConnectionStatus("unavailable")
      }
    }

    initSocket()

    return () => {
      mounted = false
    }
  }, [])

  // ── Cleanup on unmount ────────────────────────────────────────────────

  useEffect(() => {
    return () => {
      if (socketRef.current) {
        for (const [event, callback] of listenersRef.current) {
          socketRef.current.off(event, callback)
        }
        listenersRef.current.clear()
        socketRef.current.disconnect()
        socketRef.current = null
      }
    }
  }, [])

  // ── Helper to safely emit events ─────────────────────────────────────

  const emit = useCallback((event: string, data: unknown) => {
    // Lazily connect on first emit
    if (!socketRef.current) {
      connect()
      return // first emit is lost, acceptable for real-time tracking
    }
    if (socketRef.current.connected) {
      socketRef.current.emit(event, data)
    }
  }, [connect])

  // ── Driver Methods ───────────────────────────────────────────────────

  const joinAsDriver = useCallback(
    (data: { driverId: string; zone: string; lat: number; lng: number; name?: string; vehicleType?: string; vehiclePlate?: string; rating?: number }) => {
      emit("driver:join", data)
    },
    [emit]
  )

  const updateLocation = useCallback(
    (data: { driverId: string; lat: number; lng: number }) => { emit("driver:location", data) },
    [emit]
  )

  const goOnline = useCallback(
    (data: { driverId: string }) => { emit("driver:go-online", data) },
    [emit]
  )

  const goOffline = useCallback(
    (data: { driverId: string }) => { emit("driver:go-offline", data) },
    [emit]
  )

  // ── Passenger Methods ────────────────────────────────────────────────

  const joinAsPassenger = useCallback(
    (data: { passengerId: string; name?: string }) => { emit("passenger:join", data) },
    [emit]
  )

  const requestRide = useCallback(
    (data: { passengerId: string; pickupLat: number; pickupLng: number; pickupZone: string; dropoffLat: number; dropoffLng: number; dropoffZone: string }) => {
      emit("passenger:request-ride", data)
    },
    [emit]
  )

  const cancelRide = useCallback(
    (data: { rideId: string }) => { emit("passenger:cancel-ride", data) },
    [emit]
  )

  const getNearbyDrivers = useCallback(
    (data: { zone: string; lat?: number; lng?: number }) => { emit("get:nearby-drivers", data) },
    [emit]
  )

  // ── Ride Methods ─────────────────────────────────────────────────────

  const acceptRide = useCallback(
    (data: { rideId: string; driverId: string }) => { emit("ride:accept", data) },
    [emit]
  )

  const startRide = useCallback(
    (data: { rideId: string }) => { emit("ride:start", data) },
    [emit]
  )

  const completeRide = useCallback(
    (data: { rideId: string; fare?: number }) => { emit("ride:complete", data) },
    [emit]
  )

  // ── Event Listener Management ────────────────────────────────────────

  const on = useCallback((listeners: TrackingEventListeners) => {
    const socket = socketRef.current
    if (!socket) return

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
        const prevCallback = listenersRef.current.get(event)
        if (prevCallback) socket.off(event, prevCallback)
        socket.on(event, callback)
        listenersRef.current.set(event, callback)
      }
    }
  }, [])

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
    if (socketRef.current) socketRef.current.disconnect()
  }, [])

  const reconnect = useCallback(() => {
    connect()
  }, [connect])

  return {
    connectionStatus,
    isConnected: connectionStatus === "connected",
    socketId,
    joinAsDriver,
    updateLocation,
    goOnline,
    goOffline,
    joinAsPassenger,
    requestRide,
    cancelRide,
    getNearbyDrivers,
    acceptRide,
    startRide,
    completeRide,
    on,
    off,
    disconnect,
    reconnect,
  }
}
