import { db } from '@/lib/db';
import { haversineDistance } from './zone-distances';

// Configuration
const DISPATCH_CONFIG = {
  maxSearchRadius: 15, // km
  maxCandidates: 10,
  driverTimeout: 30000, // 30s to accept
  courierTimeout: 45000, // 45s for deliveries
  minRating: 3.5,
  preferSameZone: true,
  sameZoneBonus: 0.3, // 30% distance reduction for same-zone drivers
};

interface MatchCandidate {
  id: string;
  name: string;
  phone: string;
  rating: number;
  totalTrips: number;
  lat: number;
  lng: number;
  zone: string;
  distance: number; // in km
  score: number; // composite matching score
  vehicleType?: string;
}

interface DispatchResult {
  success: boolean;
  candidate?: MatchCandidate;
  candidatesCount: number;
  searchedRadius: number;
  reason?: string;
}

/**
 * Score a driver/courier candidate based on multiple factors.
 * Higher score = better match.
 *
 * Factors:
 * - Distance (closer = better, exponential decay)
 * - Rating (higher = better)
 * - Activity (more trips = more reliable)
 * - Same zone (bonus)
 * - Online duration (longer = more dedicated)
 */
function scoreCandidate(
  candidate: { rating: number; totalTrips: number; distance: number; sameZone: boolean },
): number {
  const distanceScore = Math.exp(-candidate.distance / 5) * 100; // exponential decay
  const ratingScore = candidate.rating * 20; // max 100 for 5-star
  const activityScore = Math.min(candidate.totalTrips, 100); // cap at 100
  const zoneBonus = candidate.sameZone ? 30 : 0;

  return distanceScore * 0.5 + ratingScore * 0.3 + activityScore * 0.1 + zoneBonus;
}

/**
 * Find the best driver for a ride request.
 * Uses proximity + quality scoring.
 */
export async function findBestDriver(params: {
  pickupLat: number;
  pickupLng: number;
  pickupZone: string;
  vehicleType?: string;
}): Promise<DispatchResult> {
  const { pickupLat, pickupLng, pickupZone, vehicleType } = params;

  // Find all online drivers with valid location
  const onlineDrivers = await db.user.findMany({
    where: {
      role: 'driver',
      isOnline: true,
      isActive: true,
      currentLat: { not: null },
      currentLng: { not: null },
      rating: { gte: DISPATCH_CONFIG.minRating },
    },
    select: {
      id: true,
      name: true,
      phone: true,
      rating: true,
      totalRides: true,
      currentLat: true,
      currentLng: true,
      zone: true,
      vehicles: {
        where: vehicleType ? { type: vehicleType as any, isActive: true } : { isActive: true },
        select: { type: true },
        take: 1,
      },
    },
    take: 50,
  });

  if (onlineDrivers.length === 0) {
    return { success: false, candidatesCount: 0, searchedRadius: DISPATCH_CONFIG.maxSearchRadius, reason: 'Aucun chauffeur disponible' };
  }

  // Calculate distance and score for each driver
  const candidates: MatchCandidate[] = onlineDrivers
    .filter(d => d.currentLat !== null && d.currentLng !== null)
    .map(driver => {
      const distance = haversineDistance(pickupLat, pickupLng, driver.currentLat!, driver.currentLng!);
      const sameZone = driver.zone === pickupZone;
      return {
        id: driver.id,
        name: driver.name,
        phone: driver.phone,
        rating: driver.rating,
        totalTrips: driver.totalRides,
        lat: driver.currentLat!,
        lng: driver.currentLng!,
        zone: driver.zone || '',
        distance: Math.round(distance * 10) / 10,
        score: scoreCandidate({ rating: driver.rating, totalTrips: driver.totalRides, distance, sameZone }),
        vehicleType: (driver as any).vehicles?.[0]?.type as string | undefined,
      };
    })
    .filter(c => c.distance <= DISPATCH_CONFIG.maxSearchRadius)
    .sort((a, b) => b.score - a.score)
    .slice(0, DISPATCH_CONFIG.maxCandidates);

  if (candidates.length === 0) {
    return { success: false, candidatesCount: onlineDrivers.length, searchedRadius: DISPATCH_CONFIG.maxSearchRadius, reason: 'Aucun chauffeur dans la zone' };
  }

  return {
    success: true,
    candidate: candidates[0],
    candidatesCount: candidates.length,
    searchedRadius: candidates[0].distance,
  };
}

/**
 * Find the best courier for a delivery request.
 * Similar to findBestDriver but looks for livreur role.
 */
export async function findBestCourier(params: {
  pickupLat: number;
  pickupLng: number;
  pickupZone: string;
}): Promise<DispatchResult> {
  const { pickupLat, pickupLng, pickupZone } = params;

  const onlineCouriers = await db.user.findMany({
    where: {
      role: 'livreur',
      isOnline: true,
      isActive: true,
      currentLat: { not: null },
      currentLng: { not: null },
      rating: { gte: DISPATCH_CONFIG.minRating },
    },
    select: {
      id: true,
      name: true,
      phone: true,
      rating: true,
      totalRides: true,
      currentLat: true,
      currentLng: true,
      zone: true,
    },
    take: 50,
  });

  if (onlineCouriers.length === 0) {
    // Fallback: also check drivers who can do deliveries
    const fallbackDrivers = await db.user.findMany({
      where: {
        role: 'driver',
        isOnline: true,
        isActive: true,
        currentLat: { not: null },
        currentLng: { not: null },
        rating: { gte: 3.0 },
      },
      select: {
        id: true,
        name: true,
        phone: true,
        rating: true,
        totalRides: true,
        currentLat: true,
        currentLng: true,
        zone: true,
      },
      take: 30,
    });

    const allCouriers = [...onlineCouriers, ...fallbackDrivers];
    return matchAndScore(allCouriers, pickupLat, pickupLng, pickupZone);
  }

  return matchAndScore(onlineCouriers, pickupLat, pickupLng, pickupZone);
}

function matchAndScore(
  couriers: any[],
  pickupLat: number,
  pickupLng: number,
  pickupZone: string,
): DispatchResult {
  const candidates: MatchCandidate[] = couriers
    .filter(c => c.currentLat !== null && c.currentLng !== null)
    .map(courier => {
      const distance = haversineDistance(pickupLat, pickupLng, courier.currentLat!, courier.currentLng!);
      const sameZone = courier.zone === pickupZone;
      return {
        id: courier.id,
        name: courier.name,
        phone: courier.phone,
        rating: courier.rating,
        totalTrips: courier.totalRides,
        lat: courier.currentLat!,
        lng: courier.currentLng!,
        zone: courier.zone || '',
        distance: Math.round(distance * 10) / 10,
        score: scoreCandidate({ rating: courier.rating, totalTrips: courier.totalRides, distance, sameZone }),
      };
    })
    .filter(c => c.distance <= DISPATCH_CONFIG.maxSearchRadius)
    .sort((a, b) => b.score - a.score)
    .slice(0, DISPATCH_CONFIG.maxCandidates);

  if (candidates.length === 0) {
    return { success: false, candidatesCount: couriers.length, searchedRadius: DISPATCH_CONFIG.maxSearchRadius, reason: 'Aucun coursier dans la zone' };
  }

  return { success: true, candidate: candidates[0], candidatesCount: candidates.length, searchedRadius: candidates[0].distance };
}

/**
 * Auto-assign a driver to a ride.
 * Updates the ride status and notifies via Socket.IO (if available).
 */
export async function assignDriverToRide(rideId: string, driverId: string): Promise<boolean> {
  try {
    const ride = await db.ride.update({
      where: { id: rideId, status: 'driver_searching' },
      data: {
        driverId,
        status: 'driver_assigned',
      },
      include: {
        passenger: { select: { id: true, name: true, phone: true, currentLat: true, currentLng: true } },
        driver: { select: { id: true, name: true, phone: true, currentLat: true, currentLng: true, vehicles: { take: 1 } } },
      },
    });

    if (!ride) return false;

    // Create notification for passenger
    await db.appNotification.create({
      data: {
        userId: ride.passengerId,
        type: 'ride',
        title: 'Chauffeur trouvé !',
        message: `${ride.driver?.name || 'Un chauffeur'} arrive. Temps estimé: ~${Math.ceil(ride.driver ? haversineDistance(ride.pickupLat, ride.pickupLng, ride.driver.currentLat || 0, ride.driver.currentLng || 0) / 30 : 5)} min.`,
      },
    });

    // Create notification for driver
    await db.appNotification.create({
      data: {
        userId: driverId,
        type: 'ride',
        title: 'Nouvelle course disponible',
        message: `Course de ${ride.pickupAddress} vers ${ride.dropoffAddress}. Prix estimé: ${ride.estimatedFare} GNF`,
      },
    });

    return true;
  } catch {
    return false;
  }
}

/**
 * Auto-assign a courier to a delivery.
 */
export async function assignCourierToDelivery(deliveryId: string, courierId: string): Promise<boolean> {
  try {
    const delivery = await db.delivery.update({
      where: { id: deliveryId, status: 'courier_searching' },
      data: {
        courierId,
        status: 'courier_assigned',
      },
    });

    if (!delivery) return false;

    // Notify sender
    await db.appNotification.create({
      data: {
        userId: delivery.senderId,
        type: 'delivery',
        title: 'Coursier assigné !',
        message: `Un coursier a été trouvé pour votre livraison. Préparez votre colis.`,
      },
    });

    // Notify courier
    await db.appNotification.create({
      data: {
        userId: courierId,
        type: 'delivery',
        title: 'Nouvelle livraison',
        message: `Retrait: ${delivery.pickupAddress}. Livraison: ${delivery.deliveryAddress}`,
      },
    });

    return true;
  } catch {
    return false;
  }
}

/**
 * Get real-time supply/demand stats for a zone.
 * Returns counts of online drivers and pending requests.
 */
export async function getZoneDispatchStats(zone: string) {
  const [onlineDrivers, pendingRides, pendingDeliveries] = await Promise.all([
    db.user.count({
      where: { role: 'driver', isOnline: true, isActive: true, zone },
    }),
    db.ride.count({
      where: { status: { in: ['driver_searching', 'quote_requested'] }, pickupZone: zone },
    }),
    db.delivery.count({
      where: { status: { in: ['delivery_requested', 'courier_searching'] }, pickupZone: zone },
    }),
  ]);

  return {
    zone,
    onlineDrivers,
    pendingRides,
    pendingDeliveries,
    totalDemand: pendingRides + pendingDeliveries,
    supplyDemandRatio: onlineDrivers > 0 ? Math.round(((onlineDrivers) / Math.max(pendingRides + pendingDeliveries, 1)) * 100) / 100 : 0,
  };
}

/**
 * Estimate wait time for a zone based on supply/demand.
 */
export async function estimateWaitTime(zone: string, type: 'ride' | 'delivery' = 'ride'): Promise<number> {
  const stats = await getZoneDispatchStats(zone);

  if (stats.onlineDrivers === 0) return 999; // No supply

  const demand = type === 'ride' ? stats.pendingRides : stats.pendingDeliveries;
  const avgServiceTime = type === 'ride' ? 8 : 12; // minutes per job

  if (stats.supplyDemandRatio >= 1) {
    return avgServiceTime; // Good supply
  }

  // When demand exceeds supply, wait increases
  return Math.round(avgServiceTime / stats.supplyDemandRatio);
}
