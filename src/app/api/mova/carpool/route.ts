import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

// ─── Fare calculation helpers ───────────────────────────────────────────────

/**
 * Carpool fare = standard fare / max(availableSeats, 1) + 20% platform fee
 * The standard fare is computed using the zone-based distance matrix.
 */
const ZONE_DISTANCES: Record<string, Record<string, number>> = {
  Kaloum:  { Kaloum: 2, Dixinn: 5, Matam: 8, Ratoma: 10, Matoto: 15 },
  Dixinn:  { Kaloum: 5, Dixinn: 2, Matam: 4, Ratoma: 7, Matoto: 12 },
  Matam:   { Kaloum: 8, Dixinn: 4, Matam: 2, Ratoma: 5, Matoto: 9 },
  Ratoma:  { Kaloum: 10, Dixinn: 7, Matam: 5, Ratoma: 2, Matoto: 6 },
  Matoto:  { Kaloum: 15, Dixinn: 12, Matam: 9, Ratoma: 6, Matoto: 2 },
};

function computeStandardFare(pickupZone: string, dropoffZone: string): number {
  const distance = ZONE_DISTANCES[pickupZone]?.[dropoffZone] ?? 8;
  const base = 3000;
  const perKm = 800;
  return Math.round(base + distance * perKm);
}

function computeCarpoolFare(standardFare: number, availableSeats: number): number {
  const perSeat = standardFare / Math.max(availableSeats, 1);
  const withFee = perSeat * 1.2; // +20% platform fee
  return Math.round(withFee);
}

// ─── GET: List carpools ────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const pickupZone = searchParams.get('pickupZone');
    const dropoffZone = searchParams.get('dropoffZone');
    const passengerId = searchParams.get('passengerId');
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    // If passengerId is provided, list that user's carpools
    if (passengerId) {
      const [myCarpools, total] = await Promise.all([
        db.ride.findMany({
          where: {
            passengerId,
            // We identify carpools by the passengerNote containing "carpool" marker
            // or by checking the vehicle type stored in the note field convention
            // Since the schema doesn't have a vehicleType field on Ride, we use passengerNote
            passengerNote: { startsWith: 'CARPOOL:' },
          },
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
        db.ride.count({
          where: {
            passengerId,
            passengerNote: { startsWith: 'CARPOOL:' },
          },
        }),
      ]);

      // Enrich with carpool-specific data parsed from passengerNote
      const enriched = myCarpools.map((ride) => {
        const carpoolData = parseCarpoolNote(ride.passengerNote || '');
        const standardFare = computeStandardFare(ride.pickupZone, ride.dropoffZone);
        const perSeatFare = computeCarpoolFare(standardFare, carpoolData.availableSeats);
        return {
          ...ride,
          carpoolData,
          standardFare,
          perSeatFare,
        };
      });

      return NextResponse.json({ carpools: enriched, total });
    }

    // Otherwise, list available carpools (filter by route zones)
    const where: Record<string, unknown> = {
      passengerNote: { startsWith: 'CARPOOL:' },
      status: { in: ['pending', 'accepted'] },
    };

    // Filter by pickup zone
    if (pickupZone) {
      where.pickupZone = pickupZone;
    }

    // Filter by dropoff zone
    if (dropoffZone) {
      where.dropoffZone = dropoffZone;
    }

    const [carpools, total] = await Promise.all([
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

    // Enrich with carpool-specific data
    const enriched = carpools.map((ride) => {
      const carpoolData = parseCarpoolNote(ride.passengerNote || '');
      const standardFare = computeStandardFare(ride.pickupZone, ride.dropoffZone);
      const perSeatFare = computeCarpoolFare(standardFare, carpoolData.availableSeats);
      return {
        ...ride,
        carpoolData,
        standardFare,
        perSeatFare,
      };
    });

    return NextResponse.json({ carpools: enriched, total });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { error: `Erreur lors de la récupération des covoiturages: ${message}` },
      { status: 500 }
    );
  }
}

// ─── POST: Create a carpool ride ────────────────────────────────────────────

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
      availableSeats,
      estimatedFare,
    } = body;

    // Validate required fields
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

    // Validate available seats (1-4)
    const seats = parseInt(availableSeats, 10) || 1;
    if (seats < 1 || seats > 4) {
      return NextResponse.json(
        { error: 'Le nombre de places doit être entre 1 et 4' },
        { status: 400 }
      );
    }

    // Calculate carpool fare
    const standardFare = computeStandardFare(pickupZone, dropoffZone);
    const carpoolFare = computeCarpoolFare(standardFare, seats);

    // Estimate distance and duration
    const distance = ZONE_DISTANCES[pickupZone]?.[dropoffZone] ?? 8;
    const duration = Math.round(distance * 3.5); // ~3.5 min per km in Conakry traffic

    // Store carpool metadata in passengerNote field
    // Format: CARPOOL:seats={N},departure={ISO datetime}
    const departureTime = body.departureTime || new Date(Date.now() + 30 * 60000).toISOString();
    const carpoolNote = `CARPOOL:seats=${seats},departure=${departureTime}`;

    // Try to find an available carpool-compatible vehicle (any active vehicle)
    const activeVehicle = await db.vehicle.findFirst({
      where: { isActive: true },
    });

    const rideData: Record<string, unknown> = {
      passengerId,
      pickupAddress,
      pickupLat: parseFloat(pickupLat) || 9.5092,
      pickupLng: parseFloat(pickupLng) || -13.7122,
      pickupZone,
      dropoffAddress,
      dropoffLat: parseFloat(dropoffLat) || 9.6412,
      dropoffLng: parseFloat(dropoffLng) || -13.5784,
      dropoffZone,
      estimatedFare: parseFloat(estimatedFare) || carpoolFare,
      status: 'pending',
      passengerNote: carpoolNote,
      distance,
      duration,
    };

    if (activeVehicle) {
      rideData.vehicleId = activeVehicle.id;
    }

    const ride = await db.ride.create({
      data: rideData,
      include: {
        passenger: {
          select: { id: true, name: true, phone: true, avatar: true, rating: true },
        },
        vehicle: true,
      },
    });

    return NextResponse.json(
      {
        ride,
        carpoolData: {
          availableSeats: seats,
          departureTime,
          standardFare,
          perSeatFare: carpoolFare,
          totalFare: carpoolFare * seats,
        },
        success: true,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { error: `Erreur lors de la création du covoiturage: ${message}` },
      { status: 500 }
    );
  }
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/**
 * Parse carpool metadata from the passengerNote field.
 * Format: CARPOOL:seats={N},departure={ISO datetime}
 */
function parseCarpoolNote(note: string): {
  availableSeats: number;
  departureTime: string;
} {
  const defaultData = { availableSeats: 1, departureTime: new Date().toISOString() };

  if (!note || !note.startsWith('CARPOOL:')) return defaultData;

  try {
    const meta = note.replace('CARPOOL:', '');
    const seatsMatch = meta.match(/seats=(\d+)/);
    const departureMatch = meta.match(/departure=([^,]+)/);

    return {
      availableSeats: seatsMatch ? parseInt(seatsMatch[1], 10) : 1,
      departureTime: departureMatch ? departureMatch[1] : defaultData.departureTime,
    };
  } catch {
    return defaultData;
  }
}
