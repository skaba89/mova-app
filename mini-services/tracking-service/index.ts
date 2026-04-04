/**
 * MOVA Real-Time Tracking Service (Enhanced)
 * ===========================================
 * A Socket.IO mini-service that handles all real-time ride tracking functionality.
 *
 * Port: 3004
 * Path: "/" (required for Caddy routing)
 *
 * Event Flow Overview:
 * ────────────────────
 * 1. Driver joins → registers in zone → available for rides
 * 2. Passenger requests ride → server broadcasts to drivers in same zone
 * 3. Driver accepts ride → server notifies passenger with driver info
 * 4. Driver starts ride → server broadcasts status update
 * 5. During ride, driver sends location updates → server forwards to passenger
 * 6. Driver completes ride → server broadcasts completion with fare
 * 7. Passenger subscribes to zone → receives periodic driver position broadcasts
 *
 * Data Structures:
 * - connectedDrivers: Map<socketId, DriverInfo> — all connected drivers
 * - connectedPassengers: Map<socketId, PassengerInfo> — all connected passengers
 * - activeRides: Map<rideId, RideData> — rides in progress
 * - pendingRides: Map<rideId, RideRequest> — rides waiting for acceptance
 * - zoneDrivers: Map<zone, Set<socketId>> — drivers indexed by zone
 * - zonePassengers: Map<zone, Set<socketId>> — passengers subscribed to zone updates
 * - passengerZoneSubscriptions: Map<socketId, Set<zone>> — reverse lookup for cleanup
 * - driverIdToCurrentRide: Map<driverId, rideId> — quick lookup for driver reconnect
 * - passengerIdToCurrentRide: Map<passengerId, rideId> — quick lookup for passenger reconnect
 * - locationRateLimiter: Map<driverId, { lastUpdate, pendingUpdate }> — per-driver rate limiter
 * - arrivingNotifiedRides: Set<rideId> — tracks rides that already emitted "arriving" status
 *
 * Enhanced Features (v2):
 * ──────────────────────
 * 1. Per-driver rate limiting for location updates (max 1/sec with buffering)
 * 2. "Arriving" geofencing when driver is within 200m of pickup
 * 3. Driver reconnect recovery (restores active ride state)
 * 4. Passenger reconnect recovery (restores active ride + driver location)
 * 5. Stale driver cleanup (60s warning, 120s notification)
 * 6. Enhanced graceful shutdown with isShuttingDown flag
 * 7. Admin HTTP monitoring endpoint at /api/stats
 * 8. Structured logging with timestamps and levels
 */

import { createServer, IncomingMessage, ServerResponse } from 'http'
import { Server, Socket } from 'socket.io'
import {
  isPersistenceAvailable,
  persistRideAccepted,
  persistRideStatus,
  persistDriverLocation,
  loadActiveRides,
  loadDriverLocations,
  disconnectPersistence,
  type PersistedRide,
  type PersistedDriverLocation,
} from './persistence'
import {
  verifySocketToken,
  isDemoMode,
  createDemoAuthPayload,
  type AuthPayload,
} from './auth'

// ─── Structured Logger ─────────────────────────────────────────────────────
// Format: [TIMESTAMP] [LEVEL] [event] message
// Levels: INFO, WARN, ERROR

type LogLevel = 'INFO' | 'WARN' | 'ERROR'

function log(level: LogLevel, event: string, message: string): void {
  const timestamp = new Date().toISOString()
  console.log(`[${timestamp}] [${level}] [${event}] ${message}`)
}

function logWarn(event: string, message: string): void {
  log('WARN', event, message)
}

function logError(event: string, message: string): void {
  log('ERROR', event, message)
}

function logInfo(event: string, message: string): void {
  log('INFO', event, message)
}

// ─── Type Definitions ────────────────────────────────────────────────────────

interface DriverInfo {
  socketId: string
  driverId: string
  name?: string
  zone: string
  lat: number
  lng: number
  isOnline: boolean
  currentRideId: string | null
  // Vehicle info (optional, sent when joining)
  vehicleType?: string
  vehiclePlate?: string
  rating?: number
  // Heading in degrees (0-360), updated on each location update
  heading: number
  // Timestamp of last location update
  lastLocationUpdate: number
}

interface PassengerInfo {
  socketId: string
  passengerId: string
  name?: string
  currentRideId: string | null
}

interface RideRequest {
  rideId: string
  passengerId: string
  passengerSocketId: string
  pickupLat: number
  pickupLng: number
  pickupZone: string
  dropoffLat: number
  dropoffLng: number
  dropoffZone: string
  requestedAt: number
  status: 'pending' | 'accepted' | 'cancelled'
}

interface RideData {
  rideId: string
  passengerId: string
  passengerSocketId: string
  driverId: string
  driverSocketId: string
  pickupLat: number
  pickupLng: number
  pickupZone: string
  dropoffLat: number
  dropoffLng: number
  dropoffZone: string
  status: 'accepted' | 'in_progress' | 'completed'
  startedAt: number | null
  completedAt: number | null
  fare: number | null
  // Driver's latest known location during the ride
  driverLat: number
  driverLng: number
}

/** Rate limiter entry for per-driver location update throttling */
interface RateLimitEntry {
  lastUpdate: number
  pendingUpdate: { lat: number; lng: number; driverId: string } | null
}

// ─── Server Setup ────────────────────────────────────────────────────────────

const httpServer = createServer()
const io = new Server(httpServer, {
  // DO NOT change the path — used by Caddy to forward requests to the correct port
  path: '/',
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
})

// ─── Server Start Time (for uptime calculation) ─────────────────────────────

const SERVER_START_TIME = Date.now()

// ─── Graceful Shutdown Flag ─────────────────────────────────────────────────

let isShuttingDown = false

// ─── In-Memory State ─────────────────────────────────────────────────────────

/** All connected drivers keyed by their socket.id */
const connectedDrivers = new Map<string, DriverInfo>()

/** All connected passengers keyed by their socket.id */
const connectedPassengers = new Map<string, PassengerInfo>()

/** Rides that are waiting for a driver to accept */
const pendingRides = new Map<string, RideRequest>()

/** Rides that have been accepted and are in progress */
const activeRides = new Map<string, RideData>()

/** Drivers grouped by their operating zone for efficient ride matching */
const zoneDrivers = new Map<string, Set<string>>()

/** Passengers subscribed to receive real-time driver position updates per zone */
const zonePassengers = new Map<string, Set<string>>()

/** Reverse lookup: socketId → set of zones a passenger is subscribed to (for cleanup) */
const passengerZoneSubscriptions = new Map<string, Set<string>>()

/** Index: driverId → socketId for quick lookups */
const driverIdToSocket = new Map<string, string>()

/** Index: passengerId → socketId for quick lookups */
const passengerIdToSocket = new Map<string, string>()

/**
 * ENHANCEMENT 3: Index driverId → currentRideId for quick lookup on reconnect.
 * When a driver reconnects, we can instantly find their active ride.
 */
const driverIdToCurrentRide = new Map<string, string>()

/**
 * ENHANCEMENT 4: Index passengerId → currentRideId for quick lookup on reconnect.
 * When a passenger reconnects, we can instantly find their active ride.
 */
const passengerIdToCurrentRide = new Map<string, string>()

/**
 * ENHANCEMENT 1: Per-driver rate limiter for location updates.
 * Max 1 location update per second per driver. If updates come faster,
 * the latest one is buffered and emitted on the next interval.
 * Key: driverId, Value: { lastUpdate: timestamp, pendingUpdate: data | null }
 */
const locationRateLimiter = new Map<string, RateLimitEntry>()

/**
 * ENHANCEMENT 2: Tracks rides that have already emitted "arriving" status.
 * Ensures the "arriving" notification is sent only once per ride.
 */
const arrivingNotifiedRides = new Set<string>()

// ─── Persistence: Debounced Driver Location Writes ───────────────────────────

/**
 * Tracks the last persisted timestamp per driver.
 * Used to debounce persistDriverLocation() — only writes to DB every 10 seconds.
 * Key: driverId, Value: timestamp of last DB write
 */
const driverLocationPersistTimestamps = new Map<string, number>()

/** Interval at which to persist driver locations to DB (10 seconds) */
const DRIVER_LOCATION_PERSIST_INTERVAL_MS = 10_000

/**
 * Flag drivers whose location needs to be persisted on the next debounce sweep.
 * Set to true when a driver sends a location update, cleared after DB write.
 * Key: driverId, Value: { lat, lng, heading } — latest data to persist
 */
const pendingLocationPersist = new Map<string, { lat: number; lng: number; heading: number }>()

// ─── Helper Functions ────────────────────────────────────────────────────────

/**
 * Generate a unique ride ID.
 * Uses a timestamp + random suffix for uniqueness.
 */
function generateRideId(): string {
  return `ride_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`
}

/**
 * Calculate the distance between two coordinates using the Haversine formula.
 * Returns distance in kilometers.
 */
function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371 // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return R * c
}

/**
 * Calculate the bearing (heading) from one coordinate to another.
 * Returns degrees from 0 (North) to 360, clockwise.
 *
 * Formula:
 *   θ = atan2(sin(Δλ)·cos(φ2), cos(φ1)·sin(φ2) − sin(φ1)·cos(φ2)·cos(Δλ))
 */
function calculateBearing(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const lat1Rad = (lat1 * Math.PI) / 180
  const lat2Rad = (lat2 * Math.PI) / 180

  const y = Math.sin(dLng) * Math.cos(lat2Rad)
  const x =
    Math.cos(lat1Rad) * Math.sin(lat2Rad) -
    Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLng)

  let bearing = (Math.atan2(y, x) * 180) / Math.PI
  // Normalize to 0-360
  return ((bearing % 360) + 360) % 360
}

/**
 * Register a driver into a zone's driver set.
 */
function addDriverToZone(socketId: string, zone: string): void {
  if (!zoneDrivers.has(zone)) {
    zoneDrivers.set(zone, new Set())
  }
  zoneDrivers.get(zone)!.add(socketId)
}

/**
 * Remove a driver from a zone's driver set.
 */
function removeDriverFromZone(socketId: string, zone: string): void {
  const zoneSet = zoneDrivers.get(zone)
  if (zoneSet) {
    zoneSet.delete(socketId)
    if (zoneSet.size === 0) {
      zoneDrivers.delete(zone)
    }
  }
}

/**
 * Get a driver's info by socket ID.
 */
function getDriverBySocket(socketId: string): DriverInfo | undefined {
  return connectedDrivers.get(socketId)
}

/**
 * Get a passenger's info by socket ID.
 */
function getPassengerBySocket(socketId: string): PassengerInfo | undefined {
  return connectedPassengers.get(socketId)
}

/**
 * Get nearby online drivers within a given zone.
 * Returns an array of DriverInfo objects (without internal socketId).
 */
function getNearbyDrivers(
  zone: string,
  lat?: number,
  lng?: number,
  maxDistanceKm: number = 5
): Array<Omit<DriverInfo, 'socketId' | 'currentRideId'>> {
  const driversInZone = zoneDrivers.get(zone)
  if (!driversInZone) return []

  const result: Array<Omit<DriverInfo, 'socketId' | 'currentRideId'>> = []

  for (const socketId of driversInZone) {
    const driver = connectedDrivers.get(socketId)
    if (!driver) continue
    // Only return online drivers that don't have an active ride
    if (!driver.isOnline || driver.currentRideId) continue
    // If coordinates are provided, filter by distance
    if (lat !== undefined && lng !== undefined) {
      const dist = haversineDistance(lat, lng, driver.lat, driver.lng)
      if (dist > maxDistanceKm) continue
    }
    const { socketId: _, currentRideId: __, ...driverPublic } = driver
    result.push(driverPublic)
  }

  return result
}

/**
 * Broadcast a ride request to all online drivers in a specific zone.
 * This is the core matching function.
 */
function broadcastRideToZoneDrivers(rideRequest: RideRequest): void {
  const driversInZone = zoneDrivers.get(rideRequest.pickupZone)
  if (!driversInZone) {
    logInfo(
      'ride:available',
      `No drivers in zone "${rideRequest.pickupZone}" for ride ${rideRequest.rideId}`
    )
    return
  }

  const payload = {
    rideId: rideRequest.rideId,
    passengerId: rideRequest.passengerId,
    pickupLat: rideRequest.pickupLat,
    pickupLng: rideRequest.pickupLng,
    pickupZone: rideRequest.pickupZone,
    dropoffLat: rideRequest.dropoffLat,
    dropoffLng: rideRequest.dropoffLng,
    dropoffZone: rideRequest.dropoffZone,
    requestedAt: rideRequest.requestedAt,
  }

  let notifiedCount = 0
  for (const socketId of driversInZone) {
    const driver = connectedDrivers.get(socketId)
    if (!driver) continue
    if (!driver.isOnline || driver.currentRideId) continue
    io.to(socketId).emit('ride:available', payload)
    notifiedCount++
  }

  logInfo(
    'ride:available',
    `Broadcast ride ${rideRequest.rideId} to ${notifiedCount} drivers in zone "${rideRequest.pickupZone}"`
  )
}

/**
 * Clean up a pending ride when it is accepted or cancelled.
 */
function removePendingRide(rideId: string): void {
  pendingRides.delete(rideId)
}

/**
 * Clean up an active ride when it is completed.
 * Also cleans up the driverIdToCurrentRide and passengerIdToCurrentRide maps,
 * and removes the rideId from arrivingNotifiedRides set.
 */
function removeActiveRide(rideId: string): void {
  const ride = activeRides.get(rideId)
  if (ride) {
    // Free the driver
    const driver = connectedDrivers.get(ride.driverSocketId)
    if (driver) {
      driver.currentRideId = null
    }
    // Free the passenger
    const passenger = connectedPassengers.get(ride.passengerSocketId)
    if (passenger) {
      passenger.currentRideId = null
    }
    // Clean up quick-lookup maps
    driverIdToCurrentRide.delete(ride.driverId)
    passengerIdToCurrentRide.delete(ride.passengerId)
    // Clean up arriving notification tracking
    arrivingNotifiedRides.delete(rideId)
    activeRides.delete(rideId)
  }
}

/**
 * Log server stats periodically.
 */
function logStats(): void {
  const onlineDrivers = Array.from(connectedDrivers.values()).filter(
    (d) => d.isOnline
  ).length
  const totalDrivers = connectedDrivers.size
  const totalPassengers = connectedPassengers.size
  const pending = pendingRides.size
  const active = activeRides.size
  const zones = Array.from(zoneDrivers.entries()).map(
    ([zone, drivers]) => `${zone}(${drivers.size})`
  )

  // Zone passenger subscription stats
  const totalSubscribedPassengers = new Set<string>()
  const zoneSubStats = Array.from(zonePassengers.entries()).map(
    ([zone, socketIds]) => {
      for (const sid of socketIds) {
        totalSubscribedPassengers.add(sid)
      }
      return `${zone}[${socketIds.size}]`
    }
  )

  logInfo(
    'stats',
    `Drivers: ${onlineDrivers}/${totalDrivers} online | Passengers: ${totalPassengers} | Pending: ${pending} | Active: ${active} | Zones: [${zones.join(', ')}] | Subscribed Passengers: ${totalSubscribedPassengers.size} | Zone Subscriptions: [${zoneSubStats.join(', ')}]`
  )
}

// ─── ENHANCEMENT 1: Rate Limiter Processing ─────────────────────────────────

/**
 * Process a rate-limited location update.
 * Max 1 location update per second per driver.
 * If the driver sends updates too fast, the latest one is buffered
 * and emitted on the next allowed interval via a 1-second setTimeout.
 *
 * The actual processing function is the original handleDriverLocation logic,
 * extracted so it can be called either immediately or from the buffer timer.
 */
function processDriverLocationUpdate(
  socket: Socket,
  data: { driverId: string; lat: number; lng: number }
): void {
  const { driverId, lat, lng } = data

  const driver = connectedDrivers.get(socket.id)
  if (!driver) {
    logWarn('driver:location', `Unknown driver socket ${socket.id} sent location update`)
    return
  }

  // Compute heading from previous position to new position
  const prevLat = driver.lat
  const prevLng = driver.lng
  const heading = calculateBearing(prevLat, prevLng, lat, lng)

  // Update driver's position
  driver.lat = lat
  driver.lng = lng
  driver.heading = heading
  driver.lastLocationUpdate = Date.now()

  // ─── Persistence: mark this driver's location for debounced DB write
  pendingLocationPersist.set(driverId, { lat, lng, heading })

  // If the driver has an active ride, forward location to the passenger
  if (driver.currentRideId) {
    const ride = activeRides.get(driver.currentRideId)
    if (ride) {
      ride.driverLat = lat
      ride.driverLng = lng

      // Compute distance remaining and ETA
      let distanceRemaining = 0
      let etaSeconds = 0

      if (ride.status === 'accepted') {
        // Driver heading to pickup
        distanceRemaining = haversineDistance(
          lat,
          lng,
          ride.pickupLat,
          ride.pickupLng
        )
      } else if (ride.status === 'in_progress') {
        // Driver heading to dropoff
        distanceRemaining = haversineDistance(
          lat,
          lng,
          ride.dropoffLat,
          ride.dropoffLng
        )
      }

      // ETA based on average 30 km/h speed in Conakry
      etaSeconds = Math.round((distanceRemaining / 30) * 3600)

      // Emit ride:track to the passenger so they can see real-time location
      io.to(ride.passengerSocketId).emit('ride:track', {
        rideId: ride.rideId,
        driverId: ride.driverId,
        lat,
        lng,
        heading,
        distanceRemaining: Math.round(distanceRemaining * 1000) / 1000,
        etaSeconds,
        timestamp: Date.now(),
      })

      // ENHANCEMENT 2: Check if driver is "arriving" at pickup (within 200m)
      checkArrivingGeofence(ride, driver)
    }
  }
}

// ─── ENHANCEMENT 2: Arriving Geofence ───────────────────────────────────────

/**
 * Check if a driver is within 200 meters of the pickup location during "accepted" status.
 * If so, emit "arriving" status to both passenger and driver.
 * This notification is sent only once per ride (tracked by arrivingNotifiedRides set).
 */
function checkArrivingGeofence(ride: RideData, driver: DriverInfo): void {
  // Only check during "accepted" status (driver heading to pickup)
  if (ride.status !== 'accepted') return

  // Don't emit if already notified for this ride
  if (arrivingNotifiedRides.has(ride.rideId)) return

  const distanceToPickup = haversineDistance(
    driver.lat,
    driver.lng,
    ride.pickupLat,
    ride.pickupLng
  )

  // 200 meters = 0.2 km
  const ARRIVING_GEOFENCE_RADIUS_KM = 0.2

  if (distanceToPickup <= ARRIVING_GEOFENCE_RADIUS_KM) {
    // Mark as notified so it fires only once
    arrivingNotifiedRides.add(ride.rideId)

    // Emit "arriving" status to both passenger and driver
    const arrivingPayload = {
      rideId: ride.rideId,
      status: 'arriving',
      driverId: ride.driverId,
      passengerId: ride.passengerId,
      distanceToPickup: Math.round(distanceToPickup * 1000), // meters
      message: 'Your driver is arriving!',
      timestamp: Date.now(),
    }

    io.to(ride.passengerSocketId).emit('ride:status-update', arrivingPayload)
    io.to(ride.driverSocketId).emit('ride:status-update', arrivingPayload)

    // Also emit ride:eta with very short ETA
    const etaSeconds = Math.round((distanceToPickup / 30) * 3600) // ~24s at 0.2km
    io.to(ride.passengerSocketId).emit('ride:eta', {
      rideId: ride.rideId,
      driverId: ride.driverId,
      status: 'arriving',
      distanceRemaining: Math.round(distanceToPickup * 1000) / 1000,
      etaSeconds,
      etaMinutes: Math.max(1, Math.ceil(etaSeconds / 60)),
      driverLat: driver.lat,
      driverLng: driver.lng,
      heading: driver.heading,
      timestamp: Date.now(),
    })

    logInfo(
      'ride:arriving',
      `Driver ${ride.driverId} is arriving at pickup for ride ${ride.rideId} (${Math.round(distanceToPickup * 1000)}m away)`
    )
  }
}

// ─── ENHANCEMENT 3: Driver Reconnect Recovery ───────────────────────────────

/**
 * When a driver reconnects (driver:join with an existing ride in driverIdToCurrentRide),
 * restore their active ride state and emit `ride:restored` with the ride data.
 * This handles the case where a driver loses connection during an active ride
 * and reconnects with a new socket.
 */
function restoreDriverRide(socket: Socket, driverId: string): void {
  const rideId = driverIdToCurrentRide.get(driverId)
  if (!rideId) return

  const ride = activeRides.get(rideId)
  if (!ride) {
    // Stale entry, clean up
    driverIdToCurrentRide.delete(driverId)
    return
  }

  // Update the ride's driver socket reference to the new socket
  ride.driverSocketId = socket.id

  // Update the driver's state
  const driver = connectedDrivers.get(socket.id)
  if (driver) {
    driver.currentRideId = rideId
  }

  // Emit ride:restored to the driver with full ride data
  socket.emit('ride:restored', {
    rideId: ride.rideId,
    passengerId: ride.passengerId,
    status: ride.status,
    pickupLat: ride.pickupLat,
    pickupLng: ride.pickupLng,
    pickupZone: ride.pickupZone,
    dropoffLat: ride.dropoffLat,
    dropoffLng: ride.dropoffLng,
    dropoffZone: ride.dropoffZone,
    startedAt: ride.startedAt,
    message: `Active ride restored (status: ${ride.status})`,
  })

  logInfo(
    'ride:restored',
    `Driver ${driverId} reconnected and restored active ride ${rideId} (status: ${ride.status})`
  )
}

// ─── ENHANCEMENT 4: Passenger Reconnect Recovery ────────────────────────────

/**
 * When a passenger reconnects (passenger:join with an existing ride in passengerIdToCurrentRide),
 * restore their ride state and emit `ride:restored` with ride data + current driver location.
 */
function restorePassengerRide(socket: Socket, passengerId: string): void {
  const rideId = passengerIdToCurrentRide.get(passengerId)
  if (!rideId) return

  const ride = activeRides.get(rideId)
  if (!ride) {
    // Stale entry, clean up
    passengerIdToCurrentRide.delete(passengerId)
    return
  }

  // Update the ride's passenger socket reference to the new socket
  ride.passengerSocketId = socket.id

  // Update the passenger's state
  const passenger = connectedPassengers.get(socket.id)
  if (passenger) {
    passenger.currentRideId = rideId
  }

  // Get current driver location for the restored payload
  const driver = connectedDrivers.get(ride.driverSocketId)
  const driverLat = driver ? driver.lat : ride.driverLat
  const driverLng = driver ? driver.lng : ride.driverLng

  // Emit ride:restored to the passenger
  socket.emit('ride:restored', {
    rideId: ride.rideId,
    driverId: ride.driverId,
    status: ride.status,
    pickupLat: ride.pickupLat,
    pickupLng: ride.pickupLng,
    pickupZone: ride.pickupZone,
    dropoffLat: ride.dropoffLat,
    dropoffLng: ride.dropoffLng,
    dropoffZone: ride.dropoffZone,
    startedAt: ride.startedAt,
    driverLat,
    driverLng,
    message: `Active ride restored (status: ${ride.status})`,
  })

  logInfo(
    'ride:restored',
    `Passenger ${passengerId} reconnected and restored active ride ${rideId} (status: ${ride.status})`
  )
}

// ─── ENHANCEMENT 5: Stale Driver Cleanup ────────────────────────────────────

/**
 * Every 60 seconds, check all connected drivers for stale location updates.
 * - 60 seconds without update: log a warning
 * - 120 seconds without update: emit `driver:stale` to the driver and log
 * Does NOT disconnect the driver (they may have poor signal).
 */
function staleDriverCleanup(): void {
  const now = Date.now()

  for (const [socketId, driver] of connectedDrivers) {
    if (!driver.isOnline) continue

    const elapsed = now - driver.lastLocationUpdate

    if (elapsed >= 120000 && elapsed < 180000) {
      // 120 seconds without location update — emit stale notification
      // Only emit once at the 120s mark (guard with elapsed < 180s to avoid repeated logs)
      io.to(socketId).emit('driver:stale', {
        driverId: driver.driverId,
        elapsedSeconds: Math.round(elapsed / 1000),
        message: 'Your location has not been updated recently. Please check your GPS.',
        timestamp: now,
      })
      logWarn(
        'driver:stale',
        `Driver ${driver.driverId} has not sent location in ${Math.round(elapsed / 1000)}s — stale notification sent`
      )
    } else if (elapsed >= 60000 && elapsed < 120000) {
      // 60 seconds without location update — warning only
      logWarn(
        'driver:stale',
        `Driver ${driver.driverId} has not sent location in ${Math.round(elapsed / 1000)}s — marked as stale`
      )
    }
  }
}

// ─── ENHANCEMENT 7: Admin HTTP Monitoring Endpoint ─────────────────────────

/**
 * Handle HTTP GET /api/stats requests.
 * Returns JSON with comprehensive service stats.
 * Uses the raw httpServer request event (no Express needed).
 */
function handleHttpStats(req: IncomingMessage, res: ServerResponse): void {
  if (req.url !== '/api/stats' || req.method !== 'GET') {
    // Not our endpoint, ignore (let Socket.IO handle other paths)
    res.writeHead(404, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ error: 'Not found' }))
    return
  }

  const uptimeSeconds = Math.round((Date.now() - SERVER_START_TIME) / 1000)

  // Build driver stats
  const driverList = Array.from(connectedDrivers.values()).map((d) => ({
    driverId: d.driverId,
    isOnline: d.isOnline,
    zone: d.zone,
    lastLocationUpdate: d.lastLocationUpdate,
    hasActiveRide: !!d.currentRideId,
  }))

  // Build passenger stats
  const passengerList = Array.from(connectedPassengers.values()).map((p) => ({
    passengerId: p.passengerId,
    hasActiveRide: !!p.currentRideId,
  }))

  // Build active rides list
  const activeRidesList = Array.from(activeRides.values()).map((r) => ({
    rideId: r.rideId,
    driverId: r.driverId,
    passengerId: r.passengerId,
    status: r.status,
    pickupZone: r.pickupZone,
    dropoffZone: r.dropoffZone,
    startedAt: r.startedAt,
  }))

  // Build zone → driver count map
  const zonesMap: Record<string, number> = {}
  for (const [zone, socketIds] of zoneDrivers) {
    zonesMap[zone] = socketIds.size
  }

  const stats = {
    timestamp: Date.now(),
    uptime: uptimeSeconds,
    connectedDrivers: {
      count: connectedDrivers.size,
      list: driverList,
    },
    connectedPassengers: {
      count: connectedPassengers.size,
      list: passengerList,
    },
    activeRides: {
      count: activeRides.size,
      list: activeRidesList,
    },
    pendingRides: {
      count: pendingRides.size,
    },
    zones: zonesMap,
    isShuttingDown,
  }

  res.writeHead(200, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET',
  })
  res.end(JSON.stringify(stats, null, 2))
}

/**
 * Attach HTTP request handler to intercept /api/stats before Socket.IO.
 * Only responds to /api/stats; all other requests fall through to Socket.IO.
 */
httpServer.on('request', (req: IncomingMessage, res: ServerResponse) => {
  if (req.url === '/api/stats' && req.method === 'GET') {
    handleHttpStats(req, res)
  }
  // All other requests are handled by Socket.IO's upgrade mechanism
})

// ─── Driver Event Handlers ───────────────────────────────────────────────────

/**
 * Handle driver joining the tracking service.
 * Registers the driver in the zone and makes them available for ride matching.
 *
 * Event: driver:join
 * Payload: { driverId, zone, lat, lng, name?, vehicleType?, vehiclePlate?, rating? }
 *
 * ENHANCEMENT 3: On join, checks if this driver has an active ride (from a previous
 * connection) and restores it via emit('ride:restored').
 */
function handleDriverJoin(socket: Socket, data: any): void {
  const auth: AuthPayload = socket.data.auth
  const { zone, lat, lng, name, vehicleType, vehiclePlate, rating } = data

  // ── Role validation: only drivers can join as drivers ──────────────────
  if (auth.role !== 'driver') {
    socket.emit('error', {
      message: `Only users with role "driver" can join as a driver. Your role is "${auth.role}".`,
    })
    logWarn('driver:join', `Socket ${socket.id} rejected driver:join — role "${auth.role}" is not "driver"`)
    return
  }

  if (!zone || lat === undefined || lng === undefined) {
    socket.emit('error', {
      message: 'Missing required fields: zone, lat, lng',
    })
    return
  }

  // Use authenticated userId instead of trusting client-provided driverId
  const driverId = auth.userId
  const driverName = name || auth.name || `Driver-${driverId.substring(0, 6)}`

  const driverInfo: DriverInfo = {
    socketId: socket.id,
    driverId,
    name: driverName,
    zone,
    lat,
    lng,
    isOnline: true,
    currentRideId: null,
    vehicleType: vehicleType || 'standard',
    vehiclePlate: vehiclePlate || 'Unknown',
    rating: rating || 5.0,
    heading: 0,
    lastLocationUpdate: Date.now(),
  }

  connectedDrivers.set(socket.id, driverInfo)
  driverIdToSocket.set(driverId, socket.id)
  addDriverToZone(socket.id, zone)

  // ─── Persistence: use recovered driver location if available
  const recoveredLoc = recoveredDriverLocations.get(driverId)
  if (recoveredLoc) {
    driverInfo.lat = recoveredLoc.lat
    driverInfo.lng = recoveredLoc.lng
    driverInfo.heading = recoveredLoc.heading
    recoveredDriverLocations.delete(driverId)
    logInfo('driver:join', `Driver ${driverId} using recovered location (${recoveredLoc.lat}, ${recoveredLoc.lng})`)
  }

  // ENHANCEMENT 3: Check if this driver has an active ride to restore
  const existingRideId = driverIdToCurrentRide.get(driverId)
  if (existingRideId) {
    driverInfo.currentRideId = existingRideId
    // Restore the ride with updated socket reference
    restoreDriverRide(socket, driverId)
  }

  socket.emit('driver:joined', {
    success: true,
    driverId,
    zone,
    message: `Connected to MOVA tracking in zone: ${zone}`,
    // Include ride restoration info if applicable
    hasActiveRide: !!existingRideId,
  })

  logInfo(
    'driver:join',
    `Driver ${driverId} joined in zone "${zone}" at (${lat}, ${lng})${existingRideId ? ` [ride restored: ${existingRideId}]` : ''}`
  )
}

/**
 * Handle driver location updates.
 * Updates the driver's position in memory, computes heading from previous position,
 * and during active rides, forwards the location + ETA to the passenger.
 *
 * Event: driver:location
 * Payload: { driverId, lat, lng }
 *
 * ENHANCEMENT 1: Rate-limited to max 1 update per second per driver.
 * If updates come faster, the latest is buffered and processed after 1s.
 *
 * ENHANCEMENT 2: During active rides in "accepted" status, checks if driver
 * is within 200m of pickup and emits "arriving" notification (once per ride).
 */
function handleDriverLocation(socket: Socket, data: any): void {
  const { driverId, lat, lng } = data

  if (!driverId || lat === undefined || lng === undefined) {
    socket.emit('error', {
      message: 'Missing required fields: driverId, lat, lng',
    })
    return
  }

  const driver = connectedDrivers.get(socket.id)
  if (!driver) {
    logWarn('driver:location', `Unknown driver socket ${socket.id} sent location update`)
    return
  }

  // ENHANCEMENT 1: Per-driver rate limiting (max 1 update per second)
  const now = Date.now()
  const entry = locationRateLimiter.get(driverId)

  if (!entry || !entry.lastUpdate || now - entry.lastUpdate >= 1000) {
    // Enough time has passed — process immediately
    if (entry) {
      // If there was a pending buffered update, discard it (we have fresher data)
      entry.pendingUpdate = null
    }
    locationRateLimiter.set(driverId, {
      lastUpdate: now,
      pendingUpdate: null,
    })
    processDriverLocationUpdate(socket, { driverId, lat, lng })
  } else {
    // Too soon — buffer the latest update, schedule it for after 1s
    entry.pendingUpdate = { driverId, lat, lng }
    // Only set a timer if one isn't already pending
    if (!entry.pendingUpdate) {
      // This shouldn't happen since we just set it, but TypeScript safety
    }
    // Schedule the buffered update
    const timeUntilAllowed = 1000 - (now - entry.lastUpdate)
    setTimeout(() => {
      const currentEntry = locationRateLimiter.get(driverId)
      if (currentEntry && currentEntry.pendingUpdate) {
        const pending = currentEntry.pendingUpdate
        currentEntry.pendingUpdate = null
        currentEntry.lastUpdate = Date.now()
        processDriverLocationUpdate(socket, pending)
      }
    }, timeUntilAllowed)
  }
}

/**
 * Handle driver going online (available for rides).
 *
 * Event: driver:go-online
 * Payload: { driverId }
 */
function handleDriverGoOnline(socket: Socket, data: any): void {
  const { driverId } = data
  const driver = connectedDrivers.get(socket.id)

  if (!driver) {
    socket.emit('error', { message: 'Driver not registered' })
    return
  }

  driver.isOnline = true
  socket.emit('driver:status-changed', {
    isOnline: true,
    message: 'You are now online and visible to passengers',
  })

  logInfo('driver:go-online', `Driver ${driverId} is now online`)
}

/**
 * Handle driver going offline (not available for rides).
 * If the driver has an active ride, they remain connected but won't receive new requests.
 *
 * Event: driver:go-offline
 * Payload: { driverId }
 */
function handleDriverGoOffline(socket: Socket, data: any): void {
  const { driverId } = data
  const driver = connectedDrivers.get(socket.id)

  if (!driver) {
    socket.emit('error', { message: 'Driver not registered' })
    return
  }

  driver.isOnline = false
  socket.emit('driver:status-changed', {
    isOnline: false,
    message: 'You are now offline',
  })

  logInfo('driver:go-offline', `Driver ${driverId} is now offline`)
}

// ─── Passenger Event Handlers ────────────────────────────────────────────────

/**
 * Handle passenger joining the tracking service.
 *
 * Event: passenger:join
 * Payload: { passengerId, name? }
 *
 * ENHANCEMENT 4: On join, checks if this passenger has an active ride (from a
 * previous connection) and restores it via emit('ride:restored') with ride data
 * + current driver location.
 */
function handlePassengerJoin(socket: Socket, data: any): void {
  const auth: AuthPayload = socket.data.auth
  const { name } = data

  // ── Role validation: only passengers can join as passengers ────────────
  if (auth.role !== 'passenger') {
    socket.emit('error', {
      message: `Only users with role "passenger" can join as a passenger. Your role is "${auth.role}".`,
    })
    logWarn('passenger:join', `Socket ${socket.id} rejected passenger:join — role "${auth.role}" is not "passenger"`)
    return
  }

  // Use authenticated userId instead of trusting client-provided passengerId
  const passengerId = auth.userId
  const passengerName = name || auth.name || `Passenger-${passengerId.substring(0, 6)}`

  const passengerInfo: PassengerInfo = {
    socketId: socket.id,
    passengerId,
    name: passengerName,
    currentRideId: null,
  }

  connectedPassengers.set(socket.id, passengerInfo)
  passengerIdToSocket.set(passengerId, socket.id)

  // ENHANCEMENT 4: Check if this passenger has an active ride to restore
  const existingRideId = passengerIdToCurrentRide.get(passengerId)
  if (existingRideId) {
    passengerInfo.currentRideId = existingRideId
    // Restore the ride with updated socket reference
    restorePassengerRide(socket, passengerId)
  }

  socket.emit('passenger:joined', {
    success: true,
    passengerId,
    message: 'Connected to MOVA tracking service',
    hasActiveRide: !!existingRideId,
  })

  logInfo(
    'passenger:join',
    `Passenger ${passengerId} connected${existingRideId ? ` [ride restored: ${existingRideId}]` : ''}`
  )
}

/**
 * Handle a passenger requesting a ride.
 * Creates a pending ride and broadcasts it to all available drivers in the pickup zone.
 *
 * Event: passenger:request-ride
 * Payload: { passengerId, pickupLat, pickupLng, pickupZone, dropoffLat, dropoffLng, dropoffZone }
 *
 * Flow:
 * 1. Validate payload
 * 2. Create RideRequest with unique ID
 * 3. Store in pendingRides map
 * 4. Broadcast ride:available to all online drivers in the pickup zone
 * 5. Start a timeout (60s) — if no driver accepts, notify passenger
 */
function handlePassengerRequestRide(socket: Socket, data: any): void {
  const {
    passengerId,
    pickupLat,
    pickupLng,
    pickupZone,
    dropoffLat,
    dropoffLng,
    dropoffZone,
  } = data

  if (
    !passengerId ||
    pickupLat === undefined ||
    pickupLng === undefined ||
    !pickupZone ||
    dropoffLat === undefined ||
    dropoffLng === undefined ||
    !dropoffZone
  ) {
    socket.emit('error', {
      message:
        'Missing required fields: passengerId, pickupLat, pickupLng, pickupZone, dropoffLat, dropoffLng, dropoffZone',
    })
    return
  }

  // Check if passenger already has a pending or active ride
  const passenger = connectedPassengers.get(socket.id)
  if (passenger?.currentRideId) {
    socket.emit('error', {
      message: 'You already have an active or pending ride',
    })
    return
  }

  const rideId = generateRideId()

  const rideRequest: RideRequest = {
    rideId,
    passengerId,
    passengerSocketId: socket.id,
    pickupLat,
    pickupLng,
    pickupZone,
    dropoffLat,
    dropoffLng,
    dropoffZone,
    requestedAt: Date.now(),
    status: 'pending',
  }

  pendingRides.set(rideId, rideRequest)

  // Update passenger's current ride
  if (passenger) {
    passenger.currentRideId = rideId
  }
  // Track in passengerIdToCurrentRide for reconnect recovery
  passengerIdToCurrentRide.set(passengerId, rideId)

  // Notify passenger that the request is being processed
  socket.emit('ride:requested', {
    rideId,
    message: 'Searching for nearby drivers...',
    pickupZone,
    estimatedWait: '2-5 min',
  })

  // Broadcast to all available drivers in the pickup zone
  broadcastRideToZoneDrivers(rideRequest)

  // Set a timeout — if no driver accepts within 60 seconds, notify passenger
  setTimeout(() => {
    const pending = pendingRides.get(rideId)
    if (pending && pending.status === 'pending') {
      // Remove from pending
      removePendingRide(rideId)
      // Free the passenger
      const p = connectedPassengers.get(pending.passengerSocketId)
      if (p) p.currentRideId = null
      // Clean up reconnect map
      passengerIdToCurrentRide.delete(pending.passengerId)

      io.to(pending.passengerSocketId).emit('ride:no-drivers', {
        rideId,
        message: 'No drivers available. Please try again.',
      })

      logInfo('ride:timeout', `Ride ${rideId} expired — no driver accepted`)
    }
  }, 60000)

  logInfo(
    'passenger:request-ride',
    `Passenger ${passengerId} requested ride ${rideId} from "${pickupZone}" to "${dropoffZone}"`
  )
}

/**
 * Handle passenger cancelling a ride.
 * Works for both pending (not yet accepted) and active rides.
 *
 * Event: passenger:cancel-ride
 * Payload: { rideId }
 */
function handlePassengerCancelRide(socket: Socket, data: any): void {
  const { rideId } = data

  if (!rideId) {
    socket.emit('error', { message: 'Missing required field: rideId' })
    return
  }

  // Check if it's a pending ride
  const pendingRide = pendingRides.get(rideId)
  if (pendingRide) {
    pendingRide.status = 'cancelled'
    removePendingRide(rideId)

    // Free the passenger
    const passenger = connectedPassengers.get(pendingRide.passengerSocketId)
    if (passenger) passenger.currentRideId = null
    // Clean up reconnect map
    passengerIdToCurrentRide.delete(pendingRide.passengerId)

    // Notify passenger
    io.to(pendingRide.passengerSocketId).emit('ride:cancelled', {
      rideId,
      message: 'Ride request cancelled',
    })

    logInfo('passenger:cancel-ride', `Pending ride ${rideId} cancelled`)
    return
  }

  // Check if it's an active ride
  const activeRide = activeRides.get(rideId)
  if (activeRide) {
    const driverSocketId = activeRide.driverSocketId
    const passengerSocketId = activeRide.passengerSocketId

    // Notify driver
    io.to(driverSocketId).emit('ride:cancelled', {
      rideId,
      cancelledBy: 'passenger',
      message: 'Passenger cancelled the ride',
    })

    // Notify passenger
    io.to(passengerSocketId).emit('ride:cancelled', {
      rideId,
      message: 'Ride cancelled',
    })

    // ─── Persistence: mark ride as cancelled in DB (fire-and-forget)
    persistRideStatus(rideId, 'cancelled')

    // Clean up
    removeActiveRide(rideId)

    logInfo('passenger:cancel-ride', `Active ride ${rideId} cancelled`)
    return
  }

  socket.emit('error', { message: `Ride ${rideId} not found` })
}

/**
 * Handle passenger subscribing to a zone for real-time driver position updates.
 *
 * Event: passenger:subscribe-zone
 * Payload: { passengerId, zone, lat?, lng? }
 *
 * The passenger will receive `driver:positions` broadcasts every 3 seconds
 * with all driver positions in the subscribed zone.
 */
function handlePassengerSubscribeZone(socket: Socket, data: any): void {
  const { passengerId, zone, lat, lng } = data

  if (!passengerId || !zone) {
    socket.emit('error', {
      message: 'Missing required fields: passengerId, zone',
    })
    return
  }

  // Add to zonePassengers (zone → socketId)
  if (!zonePassengers.has(zone)) {
    zonePassengers.set(zone, new Set())
  }
  zonePassengers.get(zone)!.add(socket.id)

  // Add to reverse lookup (socketId → zone) for cleanup on disconnect
  if (!passengerZoneSubscriptions.has(socket.id)) {
    passengerZoneSubscriptions.set(socket.id, new Set())
  }
  passengerZoneSubscriptions.get(socket.id)!.add(zone)

  // Immediately send current driver positions for the zone
  const driversInZone = zoneDrivers.get(zone)
  const driverPositions: Array<{
    driverId: string
    name?: string
    lat: number
    lng: number
    heading: number
    vehicleType?: string
    rating?: number
    isOnline: boolean
  }> = []

  if (driversInZone) {
    for (const driverSocketId of driversInZone) {
      const driver = connectedDrivers.get(driverSocketId)
      if (!driver) continue
      driverPositions.push({
        driverId: driver.driverId,
        name: driver.name,
        lat: driver.lat,
        lng: driver.lng,
        heading: driver.heading,
        vehicleType: driver.vehicleType,
        rating: driver.rating,
        isOnline: driver.isOnline,
      })
    }
  }

  socket.emit('driver:positions', {
    zone,
    drivers: driverPositions,
    timestamp: Date.now(),
  })

  logInfo(
    'passenger:subscribe-zone',
    `Passenger ${passengerId} subscribed to zone "${zone}" (lat: ${lat}, lng: ${lng})`
  )
}

/**
 * Handle passenger unsubscribing from a zone.
 *
 * Event: passenger:unsubscribe-zone
 * Payload: { passengerId, zone }
 */
function handlePassengerUnsubscribeZone(socket: Socket, data: any): void {
  const { passengerId, zone } = data

  if (!passengerId || !zone) {
    socket.emit('error', {
      message: 'Missing required fields: passengerId, zone',
    })
    return
  }

  // Remove from zonePassengers
  const zoneSet = zonePassengers.get(zone)
  if (zoneSet) {
    zoneSet.delete(socket.id)
    if (zoneSet.size === 0) {
      zonePassengers.delete(zone)
    }
  }

  // Remove from reverse lookup
  const subscribedZones = passengerZoneSubscriptions.get(socket.id)
  if (subscribedZones) {
    subscribedZones.delete(zone)
    if (subscribedZones.size === 0) {
      passengerZoneSubscriptions.delete(socket.id)
    }
  }

  logInfo(
    'passenger:unsubscribe-zone',
    `Passenger ${passengerId} unsubscribed from zone "${zone}"`
  )
}

// ─── Ride Event Handlers ─────────────────────────────────────────────────────

/**
 * Handle driver accepting a ride.
 * Moves the ride from pending to active and notifies the passenger.
 *
 * Event: ride:accept
 * Payload: { rideId, driverId }
 *
 * Flow:
 * 1. Validate the pending ride exists
 * 2. Remove from pending, create active ride
 * 3. Update driver and passenger state
 * 4. Notify passenger with driver info (ride:assigned)
 * 5. Notify driver of acceptance (ride:accepted)
 * 6. Broadcast status update
 *
 * ENHANCEMENT 3/4: Updates driverIdToCurrentRide and passengerIdToCurrentRide maps.
 */
function handleRideAccept(socket: Socket, data: any): void {
  const { rideId, driverId } = data

  if (!rideId || !driverId) {
    socket.emit('error', {
      message: 'Missing required fields: rideId, driverId',
    })
    return
  }

  const driver = connectedDrivers.get(socket.id)
  if (!driver) {
    socket.emit('error', { message: 'Driver not registered' })
    return
  }

  // Check if driver already has an active ride
  if (driver.currentRideId) {
    socket.emit('error', { message: 'You already have an active ride' })
    return
  }

  const pendingRide = pendingRides.get(rideId)
  if (!pendingRide) {
    socket.emit('error', {
      message: 'Ride not found or already accepted',
    })
    return
  }

  if (pendingRide.status !== 'pending') {
    socket.emit('error', { message: 'Ride is no longer available' })
    return
  }

  // Create the active ride
  const rideData: RideData = {
    rideId: pendingRide.rideId,
    passengerId: pendingRide.passengerId,
    passengerSocketId: pendingRide.passengerSocketId,
    driverId,
    driverSocketId: socket.id,
    pickupLat: pendingRide.pickupLat,
    pickupLng: pendingRide.pickupLng,
    pickupZone: pendingRide.pickupZone,
    dropoffLat: pendingRide.dropoffLat,
    dropoffLng: pendingRide.dropoffLng,
    dropoffZone: pendingRide.dropoffZone,
    status: 'accepted',
    startedAt: null,
    completedAt: null,
    fare: null,
    driverLat: driver.lat,
    driverLng: driver.lng,
  }

  // Transition: pending → active
  removePendingRide(rideId)
  activeRides.set(rideId, rideData)

  // Update driver state
  driver.currentRideId = rideId

  // Update passenger state
  const passenger = connectedPassengers.get(pendingRide.passengerSocketId)
  if (passenger) {
    passenger.currentRideId = rideId
  }

  // ENHANCEMENT 3/4: Update quick-lookup maps for reconnect recovery
  driverIdToCurrentRide.set(driverId, rideId)
  passengerIdToCurrentRide.set(pendingRide.passengerId, rideId)

  // ─── Persistence: save accepted ride to DB (fire-and-forget)
  persistRideAccepted({
    rideId: pendingRide.rideId,
    passengerId: pendingRide.passengerId,
    driverId,
    pickupLat: pendingRide.pickupLat,
    pickupLng: pendingRide.pickupLng,
    pickupZone: pendingRide.pickupZone,
    dropoffLat: pendingRide.dropoffLat,
    dropoffLng: pendingRide.dropoffLng,
    dropoffZone: pendingRide.dropoffZone,
  })

  // Notify the passenger that a driver has been assigned
  io.to(pendingRide.passengerSocketId).emit('ride:assigned', {
    rideId,
    driverId,
    driverName: driver.name,
    driverLat: driver.lat,
    driverLng: driver.lng,
    vehicleType: driver.vehicleType,
    vehiclePlate: driver.vehiclePlate,
    driverRating: driver.rating,
    etaMinutes: Math.round(
      haversineDistance(driver.lat, driver.lng, pendingRide.pickupLat, pendingRide.pickupLng) / 30
    ), // rough estimate: 30 km/h average speed
    message: `${driver.name} is on the way!`,
  })

  // Confirm to driver
  socket.emit('ride:accepted', {
    rideId,
    passengerId: pendingRide.passengerId,
    pickupLat: pendingRide.pickupLat,
    pickupLng: pendingRide.pickupLng,
    pickupZone: pendingRide.pickupZone,
    dropoffLat: pendingRide.dropoffLat,
    dropoffLng: pendingRide.dropoffLng,
    dropoffZone: pendingRide.dropoffZone,
    message: 'Ride accepted! Head to pickup location.',
  })

  logInfo(
    'ride:accept',
    `Driver ${driverId} accepted ride ${rideId} for passenger ${pendingRide.passengerId}`
  )
}

/**
 * Handle ride start (driver arrives at pickup and begins trip).
 *
 * Event: ride:start
 * Payload: { rideId }
 */
function handleRideStart(socket: Socket, data: any): void {
  const { rideId } = data

  if (!rideId) {
    socket.emit('error', { message: 'Missing required field: rideId' })
    return
  }

  const ride = activeRides.get(rideId)
  if (!ride) {
    socket.emit('error', { message: 'Active ride not found' })
    return
  }

  if (ride.driverSocketId !== socket.id) {
    socket.emit('error', { message: 'You are not the driver for this ride' })
    return
  }

  ride.status = 'in_progress'
  ride.startedAt = Date.now()

  // Notify both passenger and driver
  const payload = {
    rideId,
    status: 'in_progress',
    startedAt: ride.startedAt,
    message: 'Ride has started!',
  }

  io.to(ride.passengerSocketId).emit('ride:status-update', payload)
  io.to(ride.driverSocketId).emit('ride:status-update', payload)

  // ─── Persistence: update ride status to in_progress (fire-and-forget)
  persistRideStatus(rideId, 'in_progress', { startedAt: ride.startedAt })

  logInfo(
    'ride:start',
    `Ride ${rideId} started (driver: ${ride.driverId}, passenger: ${ride.passengerId})`
  )
}

/**
 * Handle ride completion.
 * Calculates final info, cleans up state, and notifies both parties.
 *
 * Event: ride:complete
 * Payload: { rideId, fare }
 */
function handleRideComplete(socket: Socket, data: any): void {
  const { rideId, fare } = data

  if (!rideId) {
    socket.emit('error', { message: 'Missing required field: rideId' })
    return
  }

  const ride = activeRides.get(rideId)
  if (!ride) {
    socket.emit('error', { message: 'Active ride not found' })
    return
  }

  if (ride.driverSocketId !== socket.id) {
    socket.emit('error', { message: 'You are not the driver for this ride' })
    return
  }

  ride.status = 'completed'
  ride.completedAt = Date.now()
  ride.fare = fare || 0

  const rideDuration = ride.startedAt
    ? Math.round((ride.completedAt - ride.startedAt) / 60000) // minutes
    : 0
  const rideDistance = haversineDistance(
    ride.pickupLat,
    ride.pickupLng,
    ride.dropoffLat,
    ride.dropoffLng
  )

  // ─── Persistence: update ride status to completed (fire-and-forget)
  persistRideStatus(rideId, 'completed', {
    completedAt: ride.completedAt,
    fare: ride.fare,
    actualDistance: rideDistance,
    actualDuration: rideDuration,
  })

  // Notify passenger
  io.to(ride.passengerSocketId).emit('ride:completed', {
    rideId,
    status: 'completed',
    fare: ride.fare,
    duration: rideDuration,
    distance: Math.round(rideDistance * 10) / 10,
    dropoffLat: ride.dropoffLat,
    dropoffLng: ride.dropoffLng,
    completedAt: ride.completedAt,
    message: 'Ride completed! Thank you for riding with MOVA.',
  })

  // Confirm to driver
  socket.emit('ride:completed', {
    rideId,
    status: 'completed',
    fare: ride.fare,
    duration: rideDuration,
    distance: Math.round(rideDistance * 10) / 10,
    message: 'Ride completed! Earnings will be available shortly.',
  })

  // Broadcast status update
  const statusPayload = {
    rideId,
    status: 'completed',
    fare: ride.fare,
    completedAt: ride.completedAt,
  }
  io.to(ride.passengerSocketId).emit('ride:status-update', statusPayload)
  io.to(ride.driverSocketId).emit('ride:status-update', statusPayload)

  // Clean up (also cleans up driverIdToCurrentRide, passengerIdToCurrentRide, arrivingNotifiedRides)
  removeActiveRide(rideId)

  logInfo(
    'ride:complete',
    `Ride ${rideId} completed | Fare: ${ride.fare} GNF | Duration: ${rideDuration}min | Distance: ${rideDistance.toFixed(1)}km`
  )
}

// ─── Nearby Drivers Query ────────────────────────────────────────────────────

/**
 * Send a list of nearby drivers to a passenger.
 * Useful for showing available drivers on a map before requesting a ride.
 *
 * Triggered by: passenger requesting nearby drivers
 * Emits: driver:nearby to the requesting passenger
 */
function handleGetNearbyDrivers(socket: Socket, data: any): void {
  const { zone, lat, lng } = data

  const passenger = connectedPassengers.get(socket.id)
  if (!passenger) {
    socket.emit('error', { message: 'Passenger not registered' })
    return
  }

  const drivers = getNearbyDrivers(zone || 'Kaloum', lat, lng, 5)
  socket.emit('driver:nearby', {
    drivers,
    count: drivers.length,
    zone: zone || 'Kaloum',
  })

  logInfo(
    'driver:nearby',
    `Sent ${drivers.length} nearby drivers to passenger ${passenger.passengerId} in zone "${zone || 'Kaloum'}"`
  )
}

// ─── Periodic Driver Position Broadcast ──────────────────────────────────────

/**
 * Every 3 seconds, broadcast driver positions to all zone-subscribed passengers.
 * Also computes ETA for active rides and emits ride:eta to relevant passengers.
 */
const positionBroadcastInterval = setInterval(() => {
  const now = Date.now()

  for (const [zone, subscribedSocketIds] of zonePassengers) {
    if (subscribedSocketIds.size === 0) continue

    // Collect all driver positions in this zone
    const driversInZone = zoneDrivers.get(zone)
    const driverPositions: Array<{
      driverId: string
      name?: string
      lat: number
      lng: number
      heading: number
      vehicleType?: string
      rating?: number
      isOnline: boolean
    }> = []

    if (driversInZone) {
      for (const driverSocketId of driversInZone) {
        const driver = connectedDrivers.get(driverSocketId)
        if (!driver) continue
        // Only include drivers that have sent a recent location update (within 30s)
        if (now - driver.lastLocationUpdate > 30000) continue
        driverPositions.push({
          driverId: driver.driverId,
          name: driver.name,
          lat: driver.lat,
          lng: driver.lng,
          heading: driver.heading,
          vehicleType: driver.vehicleType,
          rating: driver.rating,
          isOnline: driver.isOnline,
        })
      }
    }

    // Emit driver:positions to each subscribed passenger in this zone
    const positionsPayload = {
      zone,
      drivers: driverPositions,
      timestamp: now,
    }

    for (const socketId of subscribedSocketIds) {
      io.to(socketId).emit('driver:positions', positionsPayload)
    }
  }

  // For active rides, compute and emit ETA to the passenger
  for (const [rideId, ride] of activeRides) {
    if (ride.status !== 'accepted' && ride.status !== 'in_progress') continue

    const driver = connectedDrivers.get(ride.driverSocketId)
    if (!driver) continue

    // Skip if driver hasn't sent a location recently
    if (now - driver.lastLocationUpdate > 30000) continue

    let distanceRemaining = 0
    let etaSeconds = 0

    if (ride.status === 'accepted') {
      // ETA from driver to pickup
      distanceRemaining = haversineDistance(
        driver.lat,
        driver.lng,
        ride.pickupLat,
        ride.pickupLng
      )
    } else if (ride.status === 'in_progress') {
      // ETA from driver to dropoff
      distanceRemaining = haversineDistance(
        driver.lat,
        driver.lng,
        ride.dropoffLat,
        ride.dropoffLng
      )
    }

    // Average 30 km/h in Conakry
    etaSeconds = Math.round((distanceRemaining / 30) * 3600)

    io.to(ride.passengerSocketId).emit('ride:eta', {
      rideId,
      driverId: ride.driverId,
      status: ride.status,
      distanceRemaining: Math.round(distanceRemaining * 1000) / 1000,
      etaSeconds,
      etaMinutes: Math.ceil(etaSeconds / 60),
      driverLat: driver.lat,
      driverLng: driver.lng,
      heading: driver.heading,
      timestamp: now,
    })
  }
}, 3000)

// ─── Socket.IO Authentication Middleware ─────────────────────────────────────
// All socket connections must provide a valid JWT token (or be in DEMO_MODE).
// The auth payload is stored on socket.data.auth and used by event handlers.

io.use(async (socket, next) => {
  const token = socket.handshake.auth?.token as string | undefined
  const claimedRole = socket.handshake.auth?.role as string | undefined

  // ── DEMO_MODE bypass: allow unauthenticated connections ────────────────
  if (!token && isDemoMode()) {
    const demoPayload = createDemoAuthPayload(socket.id, claimedRole || 'passenger')
    socket.data.auth = demoPayload
    logInfo(
      'auth',
      `DEMO_MODE: socket ${socket.id} authenticated as ${demoPayload.role} (${demoPayload.userId})`
    )
    return next()
  }

  // ── Require JWT token ─────────────────────────────────────────────────
  if (!token) {
    logWarn('auth', `Socket ${socket.id} rejected: no token provided`)
    return next(new Error('Authentication required. Provide a valid JWT token in handshake auth.'))
  }

  // ── Verify the JWT token ──────────────────────────────────────────────
  const payload = await verifySocketToken(token)
  if (!payload) {
    logWarn('auth', `Socket ${socket.id} rejected: invalid or expired token`)
    return next(new Error('Invalid or expired token. Please re-authenticate.'))
  }

  // ── Validate claimed role matches token role (if provided) ────────────
  if (claimedRole && payload.role !== claimedRole) {
    logWarn(
      'auth',
      `Socket ${socket.id} rejected: claimed role "${claimedRole}" does not match token role "${payload.role}"`
    )
    return next(new Error(
      `Role mismatch: you claimed "${claimedRole}" but your token has role "${payload.role}".`
    ))
  }

  // ── Store auth payload on socket for event handlers to use ────────────
  socket.data.auth = payload

  logInfo(
    'auth',
    `Socket ${socket.id} authenticated: userId=${payload.userId}, role=${payload.role}`
  )
  next()
})

// ─── Connection & Disconnection ──────────────────────────────────────────────

io.on('connection', (socket: Socket) => {
  const auth: AuthPayload = socket.data.auth
  logInfo('connect', `Socket connected: ${socket.id} (user=${auth.userId}, role=${auth.role})`)

  // ── Driver Events ──────────────────────────────────────────────────────

  /**
   * driver:join — Driver registers with the tracking service.
   * Must be the first event a driver sends after connecting.
   */
  socket.on('driver:join', (data: any) => {
    handleDriverJoin(socket, data)
  })

  /**
   * driver:location — Periodic location updates from the driver.
   * During active rides, this is forwarded to the passenger as ride:track.
   * Rate-limited to max 1 update per second per driver.
   */
  socket.on('driver:location', (data: any) => {
    handleDriverLocation(socket, data)
  })

  /**
   * driver:go-online — Driver toggles to online/available state.
   */
  socket.on('driver:go-online', (data: any) => {
    handleDriverGoOnline(socket, data)
  })

  /**
   * driver:go-offline — Driver toggles to offline/unavailable state.
   */
  socket.on('driver:go-offline', (data: any) => {
    handleDriverGoOffline(socket, data)
  })

  // ── Passenger Events ───────────────────────────────────────────────────

  /**
   * passenger:join — Passenger registers with the tracking service.
   */
  socket.on('passenger:join', (data: any) => {
    handlePassengerJoin(socket, data)
  })

  /**
   * passenger:request-ride — Passenger creates a new ride request.
   * Broadcasts to all available drivers in the pickup zone.
   */
  socket.on('passenger:request-ride', (data: any) => {
    handlePassengerRequestRide(socket, data)
  })

  /**
   * passenger:cancel-ride — Passenger cancels a pending or active ride.
   */
  socket.on('passenger:cancel-ride', (data: any) => {
    handlePassengerCancelRide(socket, data)
  })

  /**
   * passenger:subscribe-zone — Passenger subscribes to receive real-time
   * driver position updates for a specific zone.
   */
  socket.on('passenger:subscribe-zone', (data: any) => {
    handlePassengerSubscribeZone(socket, data)
  })

  /**
   * passenger:unsubscribe-zone — Passenger unsubscribes from zone updates.
   */
  socket.on('passenger:unsubscribe-zone', (data: any) => {
    handlePassengerUnsubscribeZone(socket, data)
  })

  // ── Ride Events ────────────────────────────────────────────────────────

  /**
   * ride:accept — Driver accepts a pending ride request.
   */
  socket.on('ride:accept', (data: any) => {
    handleRideAccept(socket, data)
  })

  /**
   * ride:start — Driver starts the ride (arrived at pickup).
   */
  socket.on('ride:start', (data: any) => {
    handleRideStart(socket, data)
  })

  /**
   * ride:complete — Driver completes the ride.
   */
  socket.on('ride:complete', (data: any) => {
    handleRideComplete(socket, data)
  })

  // ── Utility Events ─────────────────────────────────────────────────────

  /**
   * get:nearby-drivers — Passenger requests list of nearby available drivers.
   */
  socket.on('get:nearby-drivers', (data: any) => {
    handleGetNearbyDrivers(socket, data)
  })

  /**
   * ping — Simple ping/pong for connection health check.
   */
  socket.on('ping', () => {
    socket.emit('pong', { timestamp: Date.now() })
  })

  // ── Disconnection ──────────────────────────────────────────────────────

  /**
   * Handle socket disconnection.
   * Cleans up all state associated with the disconnected socket.
   * NOTE: Does NOT remove the driver's ride from activeRides or clear
   * driverIdToCurrentRide — this enables reconnect recovery (Enhancements 3/4).
   */
  socket.on('disconnect', (reason: string) => {
    const driver = connectedDrivers.get(socket.id)
    const passenger = connectedPassengers.get(socket.id)

    if (driver) {
      // Remove from zone
      removeDriverFromZone(socket.id, driver.zone)
      // Remove from driver ID index
      driverIdToSocket.delete(driver.driverId)
      // Remove from connected drivers
      connectedDrivers.delete(socket.id)
      // Clean up rate limiter entry
      locationRateLimiter.delete(driver.driverId)

      // If driver had an active ride, notify the passenger
      // But do NOT clean up the active ride — allow reconnect recovery
      if (driver.currentRideId) {
        const ride = activeRides.get(driver.currentRideId)
        if (ride) {
          io.to(ride.passengerSocketId).emit('ride:status-update', {
            rideId: ride.rideId,
            status: 'driver_disconnected',
            message: 'Driver lost connection. Please wait or request a new ride.',
          })
        }
      }

      logInfo('disconnect', `Driver ${driver.driverId} disconnected (${reason})`)
    }

    if (passenger) {
      // Remove from passenger ID index
      passengerIdToSocket.delete(passenger.passengerId)
      // Remove from connected passengers
      connectedPassengers.delete(socket.id)

      // Clean up zone subscriptions for this passenger
      const subscribedZones = passengerZoneSubscriptions.get(socket.id)
      if (subscribedZones) {
        for (const zone of subscribedZones) {
          const zoneSet = zonePassengers.get(zone)
          if (zoneSet) {
            zoneSet.delete(socket.id)
            if (zoneSet.size === 0) {
              zonePassengers.delete(zone)
            }
          }
        }
        passengerZoneSubscriptions.delete(socket.id)
      }

      // If passenger had a pending ride, remove it
      if (passenger.currentRideId) {
        const pending = pendingRides.get(passenger.currentRideId)
        if (pending) {
          removePendingRide(passenger.currentRideId)
          passengerIdToCurrentRide.delete(passenger.passengerId)
        }
      }

      logInfo('disconnect', `Passenger ${passenger.passengerId} disconnected (${reason})`)
    }

    if (!driver && !passenger) {
      logInfo('disconnect', `Unknown socket ${socket.id} disconnected (${reason})`)
    }
  })

  socket.on('error', (error: Error) => {
    logError('socket:error', `Socket ${socket.id} error: ${error.message}`)
  })
})

// ─── Server Startup ──────────────────────────────────────────────────────────

const PORT = 3004

httpServer.listen(PORT, async () => {
  console.log('╔══════════════════════════════════════════════╗')
  console.log('║   MOVA Real-Time Tracking Service (v2)       ║')
  console.log(`║   Running on port ${PORT}                       ║`)
  console.log('║   Path: / (Caddy proxy)                     ║')
  console.log('║   Admin: GET /api/stats                      ║')
  console.log('╚══════════════════════════════════════════════╝')
  logInfo('startup', `MOVA Tracking Service v2 started on port ${PORT}`)

  // ─── Persistence: Crash Recovery ──────────────────────────────────────────
  if (isPersistenceAvailable()) {
    logInfo('startup', 'Database persistence enabled — loading crash recovery data...')

    // Load active rides from DB and restore in-memory state
    try {
      const recoveredRides = await loadActiveRides()
      for (const r of recoveredRides) {
        // Only restore rides that were in accepted or in_progress state
        // passengerSocketId and driverSocketId will be empty (no connected clients yet)
        // but the driverIdToCurrentRide and passengerIdToCurrentRide maps are populated
        // so that when drivers/passengers reconnect, their rides are restored
        activeRides.set(r.rideId, {
          rideId: r.rideId,
          passengerId: r.passengerId,
          passengerSocketId: '', // no connected passenger yet
          driverId: r.driverId,
          driverSocketId: '',   // no connected driver yet
          pickupLat: r.pickupLat,
          pickupLng: r.pickupLng,
          pickupZone: r.pickupZone,
          dropoffLat: r.dropoffLat,
          dropoffLng: r.dropoffLng,
          dropoffZone: r.dropoffZone,
          status: r.status as 'accepted' | 'in_progress' | 'completed',
          startedAt: r.startedAt,
          completedAt: r.completedAt,
          fare: r.fare,
          driverLat: 0,
          driverLng: 0,
        })
        driverIdToCurrentRide.set(r.driverId, r.rideId)
        passengerIdToCurrentRide.set(r.passengerId, r.rideId)
      }
      if (recoveredRides.length > 0) {
        logInfo('startup', `Restored ${recoveredRides.length} active ride(s) from database — drivers/passengers can reconnect`)
      }
    } catch (err: any) {
      logError('startup', `Crash recovery for rides failed: ${err.message}`)
    }

    // Load driver last-known locations from DB
    try {
      const recoveredLocations = await loadDriverLocations()
      for (const loc of recoveredLocations) {
        // Store in a recovery map so that when drivers reconnect,
        // we can set their initial position from the DB
        recoveredDriverLocations.set(loc.driverId, loc)
      }
      if (recoveredLocations.length > 0) {
        logInfo('startup', `Recovered ${recoveredLocations.length} driver location(s) from database`)
      }
    } catch (err: any) {
      logError('startup', `Crash recovery for driver locations failed: ${err.message}`)
    }
  } else {
    logWarn('startup', 'Database persistence DISABLED — running in memory-only mode (set DATABASE_URL to enable)')
  }
})

/**
 * Recovery map for driver last-known locations loaded from DB on startup.
 * Populated during crash recovery. Used when a driver reconnects to set
 * their initial position before any location updates arrive.
 * Key: driverId, Value: { lat, lng, heading }
 */
const recoveredDriverLocations = new Map<string, PersistedDriverLocation>()

// Log stats every 30 seconds
setInterval(logStats, 30000)

// ENHANCEMENT 5: Stale driver cleanup every 60 seconds
setInterval(staleDriverCleanup, 60000)

// ─── Persistence: Debounced Driver Location Flush ────────────────────────────
// Every 10 seconds, flush all pending driver locations to the database.
// This avoids writing to DB on every location update (which can be 1/sec/driver).
setInterval(() => {
  if (!isPersistenceAvailable() || pendingLocationPersist.size === 0) return

  const now = Date.now()
  const entriesToFlush: Array<{ driverId: string; lat: number; lng: number; heading: number }> = []

  for (const [driverId, loc] of pendingLocationPersist) {
    const lastPersist = driverLocationPersistTimestamps.get(driverId) ?? 0
    if (now - lastPersist >= DRIVER_LOCATION_PERSIST_INTERVAL_MS) {
      entriesToFlush.push({ driverId, ...loc })
      driverLocationPersistTimestamps.set(driverId, now)
    }
  }

  // Clear the pending map for flushed drivers
  for (const { driverId } of entriesToFlush) {
    pendingLocationPersist.delete(driverId)
  }

  // Fire-and-forget: persist each driver location
  for (const entry of entriesToFlush) {
    persistDriverLocation(entry.driverId, entry.lat, entry.lng, entry.heading)
  }
}, 5000) // Check every 5s, but only flush if 10s has elapsed per driver

// ─── ENHANCEMENT 6: Enhanced Graceful Shutdown ──────────────────────────────

function gracefulShutdown(signal: string): void {
  if (isShuttingDown) {
    // Already shutting down, ignore duplicate signal
    return
  }

  // Set the shutdown flag to prevent new connections/operations
  isShuttingDown = true

  logInfo('shutdown', `Received ${signal}, initiating graceful shutdown...`)

  // Notify all connected clients with service:shutdown event
  io.emit('service:shutdown', {
    message: 'Tracking service is shutting down for maintenance. Please reconnect in a moment.',
    timestamp: Date.now(),
  })

  // Clean up intervals
  clearInterval(positionBroadcastInterval)

  // Wait 2 seconds for clients to receive the shutdown message
  setTimeout(async () => {
    logInfo('shutdown', 'Closing HTTP server...')

    // ─── Persistence: disconnect Prisma on shutdown
    await disconnectPersistence()

    httpServer.close(() => {
      logInfo('shutdown', 'Tracking service closed successfully')
      process.exit(0)
    })

    // Force exit after 5 seconds total (2s wait + 3s for cleanup)
    setTimeout(() => {
      logWarn('shutdown', 'Forcing exit after timeout')
      process.exit(1)
    }, 3000)
  }, 2000)
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'))
process.on('SIGINT', () => gracefulShutdown('SIGINT'))

// Unhandled error handler
process.on('uncaughtException', (error: Error) => {
  logError('uncaught', `Uncaught exception: ${error.message}`)
  gracefulShutdown('UNCAUGHT_EXCEPTION')
})

process.on('unhandledRejection', (reason: any) => {
  logError('unhandled', `Unhandled rejection: ${String(reason)}`)
})
