/**
 * MOVA Tracking Service — Database Persistence Layer
 * ===================================================
 * Provides crash-recovery persistence for the tracking service by saving
 * active ride state and driver locations to PostgreSQL via Prisma.
 *
 * Design Principles:
 * ──────────────────
 * - Fire-and-forget in the hot path (don't block Socket.IO event handling)
 * - Blocking only at startup for recovery (loadActiveRides / loadDriverLocations)
 * - Graceful degradation: if DATABASE_URL is missing or DB is unreachable,
 *   the service continues to work in memory-only mode
 * - Every function wraps DB calls in try/catch with structured logging
 * - Debounced driver location persistence (every 10s per driver, not per update)
 */

import { PrismaClient } from '@prisma/client'

// ─── Structured Logger (matches index.ts) ────────────────────────────────────

type LogLevel = 'INFO' | 'WARN' | 'ERROR'

function log(level: LogLevel, event: string, message: string): void {
  const timestamp = new Date().toISOString()
  console.log(`[${timestamp}] [${level}] [${event}] ${message}`)
}

// ─── Configuration ───────────────────────────────────────────────────────────

const DATABASE_URL = process.env.DATABASE_URL

const DB_POOL_SIZE = parseInt(process.env.DB_POOL_SIZE ?? '10', 10) || 10
const DB_POOL_TIMEOUT = parseInt(process.env.DB_POOL_TIMEOUT ?? '30', 10) || 30

/** Whether the persistence layer is available (DB configured & reachable) */
let persistenceAvailable = !!DATABASE_URL

// ─── Prisma Client (lazy init) ──────────────────────────────────────────────

let _prisma: PrismaClient | null = null

/**
 * Lazily create the Prisma client on first use.
 * Reuses the same instance across all calls (singleton pattern).
 * Returns null if DATABASE_URL is not set — callers should handle gracefully.
 */
function getPrisma(): PrismaClient | null {
  if (!DATABASE_URL) {
    return null
  }

  if (!_prisma) {
    try {
      _prisma = new PrismaClient({
        log: [],
        datasources: {
          db: {
            url: DATABASE_URL,
          },
        },
        // Connection pool settings (mirrors main app's db.ts)
        ...(process.env.NODE_ENV === 'production' && {
          datasourceUrl: (() => {
            const separator = DATABASE_URL.includes('?') ? '&' : '?'
            return `${DATABASE_URL}${separator}connection_limit=${DB_POOL_SIZE}&pool_timeout=${DB_POOL_TIMEOUT}`
          })(),
        }),
      })

      log('INFO', 'persistence:init', 'Prisma client initialized successfully')
    } catch (error: any) {
      log('ERROR', 'persistence:init', `Failed to initialize Prisma client: ${error.message}`)
      persistenceAvailable = false
      return null
    }
  }

  return _prisma
}

// ─── Public API ──────────────────────────────────────────────────────────────

export interface PersistedRide {
  rideId: string
  passengerId: string
  driverId: string
  status: string
  pickupLat: number
  pickupLng: number
  pickupZone: string
  dropoffLat: number
  dropoffLng: number
  dropoffZone: string
  startedAt: number | null
  completedAt: number | null
  fare: number | null
}

export interface PersistedDriverLocation {
  driverId: string
  lat: number
  lng: number
  heading: number
}

/**
 * Check whether the persistence layer is available.
 * Useful for startup logging and admin stats.
 */
export function isPersistenceAvailable(): boolean {
  return persistenceAvailable
}

/**
 * Save a newly accepted ride to the database.
 *
 * Called on `ride:accept` — creates the Ride record with status "accepted"
 * and the driverId. The passengerId, pickup/dropoff coordinates, and zones
 * are also persisted so that crash recovery can fully reconstruct the ride.
 *
 * Fire-and-forget: errors are logged but never thrown.
 */
export async function persistRideAccepted(rideData: {
  rideId: string
  passengerId: string
  driverId: string
  pickupLat: number
  pickupLng: number
  pickupZone: string
  dropoffLat: number
  dropoffLng: number
  dropoffZone: string
}): Promise<void> {
  const prisma = getPrisma()
  if (!prisma) return

  try {
    await prisma.ride.upsert({
      where: { id: rideData.rideId },
      create: {
        id: rideData.rideId,
        passengerId: rideData.passengerId,
        driverId: rideData.driverId,
        status: 'accepted',
        pickupAddress: '',
        pickupLat: rideData.pickupLat,
        pickupLng: rideData.pickupLng,
        pickupZone: rideData.pickupZone,
        dropoffAddress: '',
        dropoffLat: rideData.dropoffLat,
        dropoffLng: rideData.dropoffLng,
        dropoffZone: rideData.dropoffZone,
        estimatedFare: 0,
      },
      update: {
        driverId: rideData.driverId,
        status: 'accepted',
      },
    })

    log('INFO', 'persistence:ride-accepted', `Ride ${rideData.rideId} persisted (driver: ${rideData.driverId})`)
  } catch (error: any) {
    log('ERROR', 'persistence:ride-accepted', `Failed to persist ride ${rideData.rideId}: ${error.message}`)
  }
}

/**
 * Update ride status in the database.
 *
 * Called on:
 * - `ride:start`  → status "in_progress", startedAt set
 * - `ride:complete` → status "completed", completedAt + fare + distance + duration set
 * - `passenger:cancel-ride` → status "cancelled"
 *
 * Fire-and-forget: errors are logged but never thrown.
 */
export async function persistRideStatus(
  rideId: string,
  status: string,
  extra?: {
    startedAt?: number
    completedAt?: number
    fare?: number
    actualDistance?: number
    actualDuration?: number
  }
): Promise<void> {
  const prisma = getPrisma()
  if (!prisma) return

  try {
    const data: Record<string, any> = { status }

    if (extra?.startedAt) {
      data.startedAt = new Date(extra.startedAt)
    }
    if (extra?.completedAt) {
      data.completedAt = new Date(extra.completedAt)
    }
    if (extra?.fare !== undefined) {
      data.actualFare = extra.fare
    }
    if (extra?.actualDistance !== undefined) {
      data.distance = extra.actualDistance
    }
    if (extra?.actualDuration !== undefined) {
      data.duration = extra.actualDuration
    }

    await prisma.ride.update({
      where: { id: rideId },
      data,
    })

    log('INFO', 'persistence:ride-status', `Ride ${rideId} status → "${status}" persisted`)
  } catch (error: any) {
    log('ERROR', 'persistence:ride-status', `Failed to update ride ${rideId} status: ${error.message}`)
  }
}

/**
 * Persist a driver's last known location to the database.
 * Updates the User record's currentLat, currentLng, and zone fields.
 *
 * IMPORTANT: This should be called from a debounced interval (every 10s),
 * NOT on every driver:location event, to avoid flooding the DB.
 *
 * Fire-and-forget: errors are logged but never thrown.
 */
export async function persistDriverLocation(
  driverId: string,
  lat: number,
  lng: number,
  heading: number
): Promise<void> {
  const prisma = getPrisma()
  if (!prisma) return

  try {
    await prisma.user.update({
      where: { id: driverId },
      data: {
        currentLat: lat,
        currentLng: lng,
        isOnline: true,
      },
    })

    log('INFO', 'persistence:driver-location', `Driver ${driverId} location persisted (${lat}, ${lng}, heading: ${heading}°)`)
  } catch (error: any) {
    log('ERROR', 'persistence:driver-location', `Failed to persist driver ${driverId} location: ${error.message}`)
  }
}

/**
 * Load all active rides from the database on server startup.
 * Used for crash recovery — restores in-memory state for accepted / in_progress rides.
 *
 * This is the ONLY function that should be awaited at startup.
 * Returns an empty array if the DB is unavailable.
 */
export async function loadActiveRides(): Promise<PersistedRide[]> {
  const prisma = getPrisma()
  if (!prisma) {
    log('WARN', 'persistence:load-rides', 'DB unavailable — skipping active rides recovery')
    return []
  }

  try {
    const rides = await prisma.ride.findMany({
      where: {
        status: {
          in: ['accepted', 'in_progress'],
        },
      },
      select: {
        id: true,
        passengerId: true,
        driverId: true,
        status: true,
        pickupLat: true,
        pickupLng: true,
        pickupZone: true,
        dropoffLat: true,
        dropoffLng: true,
        dropoffZone: true,
        startedAt: true,
        completedAt: true,
        actualFare: true,
      },
    })

    const result: PersistedRide[] = rides.map((r) => ({
      rideId: r.id,
      passengerId: r.passengerId,
      driverId: r.driverId ?? '',
      status: r.status,
      pickupLat: r.pickupLat,
      pickupLng: r.pickupLng,
      pickupZone: r.pickupZone,
      dropoffLat: r.dropoffLat,
      dropoffLng: r.dropoffLng,
      dropoffZone: r.dropoffZone,
      startedAt: r.startedAt ? r.startedAt.getTime() : null,
      completedAt: r.completedAt ? r.completedAt.getTime() : null,
      fare: r.actualFare ? parseFloat(r.actualFare.toString()) : null,
    }))

    log('INFO', 'persistence:load-rides', `Recovered ${result.length} active ride(s) from database`)
    return result
  } catch (error: any) {
    log('ERROR', 'persistence:load-rides', `Failed to load active rides: ${error.message}`)
    persistenceAvailable = false
    return []
  }
}

/**
 * Load the last known locations of drivers who are marked online.
 * Used for crash recovery — helps reconstruct driver positions after restart.
 *
 * This is the ONLY function that should be awaited at startup.
 * Returns an empty array if the DB is unavailable.
 */
export async function loadDriverLocations(): Promise<PersistedDriverLocation[]> {
  const prisma = getPrisma()
  if (!prisma) {
    log('WARN', 'persistence:load-drivers', 'DB unavailable — skipping driver location recovery')
    return []
  }

  try {
    const drivers = await prisma.user.findMany({
      where: {
        role: 'driver',
        isOnline: true,
        currentLat: { not: null },
        currentLng: { not: null },
      },
      select: {
        id: true,
        currentLat: true,
        currentLng: true,
        zone: true,
      },
    })

    const result: PersistedDriverLocation[] = drivers
      .filter((d) => d.currentLat !== null && d.currentLng !== null)
      .map((d) => ({
        driverId: d.id,
        lat: d.currentLat!,
        lng: d.currentLng!,
        heading: 0, // heading is not stored in DB, default to 0
      }))

    log('INFO', 'persistence:load-drivers', `Recovered ${result.length} driver location(s) from database`)
    return result
  } catch (error: any) {
    log('ERROR', 'persistence:load-drivers', `Failed to load driver locations: ${error.message}`)
    persistenceAvailable = false
    return []
  }
}

/**
 * Disconnect the Prisma client gracefully.
 * Called during graceful shutdown.
 */
export async function disconnectPersistence(): Promise<void> {
  if (_prisma) {
    try {
      await _prisma.$disconnect()
      log('INFO', 'persistence:disconnect', 'Prisma client disconnected')
    } catch (error: any) {
      log('ERROR', 'persistence:disconnect', `Error disconnecting Prisma: ${error.message}`)
    }
    _prisma = null
  }
}
