import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

// ─── Moto-Taxi Pricing ──────────────────────────────────────────────────
// Moto is ~60% cheaper than standard car rides

const MOTO_PRICING = {
  base: 1500,    // GNF
  perKm: 500,    // GNF per km
};

// Approximate distance matrix between Conakry zones (in km)
const ZONE_DISTANCES: Record<string, Record<string, number>> = {
  Kaloum: { Kaloum: 3, Dixinn: 5, Matam: 7, Ratoma: 10, Matoto: 18 },
  Dixinn: { Kaloum: 5, Dixinn: 3, Matam: 5, Ratoma: 8, Matoto: 15 },
  Matam: { Kaloum: 7, Dixinn: 5, Matam: 3, Ratoma: 6, Matoto: 12 },
  Ratoma: { Kaloum: 10, Dixinn: 8, Matam: 6, Ratoma: 4, Matoto: 9 },
  Matoto: { Kaloum: 18, Dixinn: 15, Matam: 12, Ratoma: 9, Matoto: 3 },
};

function getDistance(pickupZone: string, dropoffZone: string): number {
  const pickup = pickupZone.charAt(0).toUpperCase() + pickupZone.slice(1);
  const dropoff = dropoffZone.charAt(0).toUpperCase() + dropoffZone.slice(1);

  if (ZONE_DISTANCES[pickup]?.[dropoff]) {
    return ZONE_DISTANCES[pickup][dropoff];
  }

  return 8; // default fallback
}

function getDuration(distanceKm: number): number {
  // Moto avg speed in Conakry traffic: ~25 km/h (faster than cars in traffic)
  const avgSpeed = 25;
  return Math.round((distanceKm / avgSpeed) * 60);
}

function estimateMotoFare(pickupZone: string, dropoffZone: string) {
  const distance = getDistance(pickupZone, dropoffZone);
  const duration = getDuration(distance);
  const fare = MOTO_PRICING.base + distance * MOTO_PRICING.perKm;

  return {
    fare: Math.round(fare),
    distance,
    duration,
    breakdown: {
      base: MOTO_PRICING.base,
      distanceKm: distance,
      perKmRate: MOTO_PRICING.perKm,
      distanceCost: Math.round(distance * MOTO_PRICING.perKm),
      vehicleType: 'moto',
    },
  };
}

// ─── GET: List moto rides ───────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const status = searchParams.get('status');
    const passengerId = searchParams.get('passengerId');
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    const where: Record<string, unknown> = {
      vehicleType: 'moto',
    };

    if (status) {
      where.status = status;
    }
    if (passengerId) {
      where.passengerId = passengerId;
    }

    // Check if vehicleType column exists on Ride model
    // Since schema doesn't have vehicleType, we query via vehicle relation
    const hasVehicleTypeField = false; // Prisma schema has no vehicleType on Ride

    let rides;
    let total;

    if (hasVehicleTypeField) {
      [rides, total] = await Promise.all([
        db.ride.findMany({
          where,
          include: {
            passenger: {
              select: { id: true, name: true, phone: true, avatar: true, rating: true },
            },
            driver: {
              select: {
                id: true, name: true, phone: true, avatar: true, rating: true,
                isOnline: true, zone: true,
                vehicles: { where: { isActive: true } },
              },
            },
            vehicle: true,
            payments: true,
          },
          orderBy: { createdAt: 'desc' },
          take: Math.min(limit, 100),
          skip: offset,
        }),
        db.ride.count({ where }),
      ]);
    } else {
      // Query rides that have a vehicle with type 'moto', or use passengerNote as tag
      const vehicleWhere: Record<string, unknown> = { ...(status ? { status } : {}) };
      if (passengerId) {
        vehicleWhere.passengerId = passengerId;
      }

      // Look for moto vehicles linked to rides
      const motoVehicles = await db.vehicle.findMany({
        where: { type: 'moto', isActive: true },
        select: { id: true },
      });
      const motoVehicleIds = motoVehicles.map((v) => v.id);

      if (motoVehicleIds.length > 0) {
        vehicleWhere.vehicleId = { in: motoVehicleIds };
      } else {
        // Fallback: if no moto vehicles, look for rides tagged in passengerNote
        vehicleWhere.passengerNote = { contains: '[MOTO]' };
      }

      [rides, total] = await Promise.all([
        db.ride.findMany({
          where: vehicleWhere,
          include: {
            passenger: {
              select: { id: true, name: true, phone: true, avatar: true, rating: true },
            },
            driver: {
              select: {
                id: true, name: true, phone: true, avatar: true, rating: true,
                isOnline: true, zone: true,
                vehicles: { where: { isActive: true } },
              },
            },
            vehicle: true,
            payments: true,
          },
          orderBy: { createdAt: 'desc' },
          take: Math.min(limit, 100),
          skip: offset,
        }),
        db.ride.count({ where: vehicleWhere }),
      ]);
    }

    return NextResponse.json({ rides, total, vehicleType: 'moto' });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { error: `Erreur lors de la récupération des courses moto: ${message}` },
      { status: 500 }
    );
  }
}

// ─── POST: Create a moto-taxi ride ──────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      passengerId,
      pickupAddress,
      pickupLat,
      pickupLng,
      pickupZone,
      dropoffAddress,
      dropoffLat,
      dropoffLng,
      dropoffZone,
      estimatedFare,
      passengerNote,
      distance,
      duration,
    } = body;

    if (!passengerId || !pickupAddress || !dropoffAddress) {
      return NextResponse.json(
        { error: 'Champs requis manquants: passengerId, pickupAddress, dropoffAddress' },
        { status: 400 }
      );
    }

    if (!pickupZone || !dropoffZone) {
      return NextResponse.json(
        { error: 'Zones de départ et d\'arrivée requises' },
        { status: 400 }
      );
    }

    // Auto-estimate fare if not provided
    const fareEstimate = estimatedFare
      ? { fare: parseFloat(estimatedFare) }
      : estimateMotoFare(pickupZone, dropoffZone);

    const distanceKm = distance
      ? parseFloat(distance)
      : fareEstimate.distance || getDistance(pickupZone, dropoffZone);

    const durationMin = duration
      ? parseInt(duration, 10)
      : fareEstimate.duration || getDuration(distanceKm);

    // Build ride data
    const rideData: Record<string, unknown> = {
      passengerId,
      pickupAddress,
      pickupLat: parseFloat(pickupLat) || 0,
      pickupLng: parseFloat(pickupLng) || 0,
      pickupZone,
      dropoffAddress,
      dropoffLat: parseFloat(dropoffLat) || 0,
      dropoffLng: parseFloat(dropoffLng) || 0,
      dropoffZone,
      estimatedFare: fareEstimate.fare,
      distance: distanceKm,
      duration: durationMin,
      status: 'pending',
      passengerNote: passengerNote
        ? `[MOTO] ${passengerNote}`
        : '[MOTO] Course moto-taxi',
    };

    // Try to find an active moto vehicle
    const activeMoto = await db.vehicle.findFirst({
      where: { type: 'moto', isActive: true },
    });

    if (activeMoto) {
      rideData.vehicleId = activeMoto.id;
      // Also assign the vehicle's driver
      rideData.driverId = activeMoto.driverId;
    }

    const ride = await db.ride.create({
      data: rideData,
      include: {
        passenger: {
          select: { id: true, name: true, phone: true, avatar: true, rating: true },
        },
        driver: {
          select: {
            id: true, name: true, phone: true, avatar: true, rating: true,
            isOnline: true, zone: true,
            vehicles: { where: { isActive: true } },
          },
        },
        vehicle: true,
      },
    });

    return NextResponse.json({
      ride,
      fare: {
        fare: fareEstimate.fare,
        distance: distanceKm,
        duration: durationMin,
        breakdown: {
          base: MOTO_PRICING.base,
          distanceKm: distanceKm,
          perKmRate: MOTO_PRICING.perKm,
          distanceCost: Math.round(distanceKm * MOTO_PRICING.perKm),
          vehicleType: 'moto',
        },
      },
      success: true,
    }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { error: `Erreur lors de la création de la course moto: ${message}` },
      { status: 500 }
    );
  }
}
