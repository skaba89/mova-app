import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

// Intercity fare calculation constants
const INTERCITY_BASE_FARE: Record<string, number> = {
  bus_shared: 15000,
  car_shared: 25000,
  car_private: 80000,
};

const INTERCITY_PER_KM: Record<string, number> = {
  bus_shared: 150,
  car_shared: 250,
  car_private: 500,
};

// Popular intercity routes with distances (km)
const POPULAR_ROUTES: Record<string, number> = {
  'Conakry-Kindia': 150,
  'Conakry-Labé': 350,
  'Conakry-Kankan': 600,
  'Conakry-Nzérékoré': 900,
  'Conakry-Boké': 200,
  'Conakry-Mamou': 250,
  'Conakry-Faranah': 450,
  'Conakry-Siguiri': 700,
  'Conakry-Dubreka': 70,
  'Conakry-Coyah': 50,
  'Conakry-Fria': 160,
  'Conakry-Béyla': 850,
  'Conakry-Kissidougou': 700,
  'Conakry-Macenta': 800,
  'Conakry-Lola': 950,
  'Conakry-Forécariah': 100,
};

function getRouteDistance(departure: string, arrival: string): number {
  const key1 = `${departure}-${arrival}`;
  const key2 = `${arrival}-${departure}`;
  return POPULAR_ROUTES[key1] || POPULAR_ROUTES[key2] || 300;
}

function calculateFare(distance: number, vehicleType: string): number {
  const base = INTERCITY_BASE_FARE[vehicleType] || INTERCITY_BASE_FARE.bus_shared;
  const perKm = INTERCITY_PER_KM[vehicleType] || INTERCITY_PER_KM.bus_shared;
  return Math.round(base + distance * perKm);
}

export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const { searchParams } = request.nextUrl;
    const departureCity = searchParams.get('departureCity');
    const arrivalCity = searchParams.get('arrivalCity');
    const status = searchParams.get('status');
    const vehicleType = searchParams.get('vehicleType');
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    // If no specific filters, return available routes info
    if (!departureCity && !arrivalCity && !status) {
      const cities = [
        'Conakry', 'Kindia', 'Labé', 'Kankan', 'Nzérékoré',
        'Boké', 'Mamou', 'Faranah', 'Siguiri', 'Dubreka',
        'Coyah', 'Fria', 'Forécariah', 'Kissidougou', 'Macenta', 'Lola', 'Béyla'
      ];
      const routes = Object.entries(POPULAR_ROUTES).map(([key, distance]) => {
        const [dep, arr] = key.split('-');
        return {
          route: key,
          departure: dep,
          arrival: arr,
          distance,
          fares: {
            bus_shared: calculateFare(distance, 'bus_shared'),
            car_shared: calculateFare(distance, 'car_shared'),
            car_private: calculateFare(distance, 'car_private'),
          },
        };
      });
      return NextResponse.json({ routes, cities });
    }

    // Filtered rides listing — only user's own rides
    const where: Record<string, unknown> = { passengerId: userId };
    if (status) where.status = status;
    if (departureCity) where.departureCity = departureCity;
    if (arrivalCity) where.arrivalCity = arrivalCity;
    if (vehicleType) where.vehicleType = vehicleType;

    const [rides, total] = await Promise.all([
      db.intercityRide.findMany({
        where,
        include: {
          passenger: {
            select: { id: true, name: true, phone: true, avatar: true },
          },
        },
        orderBy: { scheduledDate: 'asc' },
        take: Math.min(limit, 100),
        skip: offset,
      }),
      db.intercityRide.count({ where }),
    ]);

    return NextResponse.json({ rides, total });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { error: `Erreur lors de la récupération des trajets: ${message}` },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const body = await request.json();
    const {
      departureCity,
      arrivalCity,
      pickupAddress,
      dropoffAddress,
      pickupLat,
      pickupLng,
      dropoffLat,
      dropoffLng,
      scheduledDate,
      vehicleType,
      seats,
      estimatedFare,
    } = body;

    if (!departureCity || !arrivalCity || !scheduledDate) {
      return NextResponse.json(
        { error: 'Champs requis manquants: departureCity, arrivalCity, scheduledDate' },
        { status: 400 }
      );
    }

    // Validate vehicle type
    const validTypes = ['bus_shared', 'car_shared', 'car_private'];
    const vType = vehicleType || 'bus_shared';
    if (!validTypes.includes(vType)) {
      return NextResponse.json(
        { error: 'Type de véhicule invalide. Choisissez: bus_shared, car_shared, car_private' },
        { status: 400 }
      );
    }

    // Calculate fare if not provided
    const distance = getRouteDistance(departureCity, arrivalCity);
    const fare = estimatedFare || calculateFare(distance, vType);

    // Validate scheduled date is in the future
    const scheduled = new Date(scheduledDate);
    if (scheduled <= new Date()) {
      return NextResponse.json(
        { error: 'La date prévue doit être dans le futur' },
        { status: 400 }
      );
    }

    // Use userId from headers as passengerId
    const ride = await db.intercityRide.create({
      data: {
        passengerId: userId,
        departureCity,
        arrivalCity,
        pickupAddress: pickupAddress || departureCity,
        pickupLat: parseFloat(pickupLat) || 9.5090,
        pickupLng: parseFloat(pickupLng) || -13.7120,
        dropoffAddress: dropoffAddress || arrivalCity,
        dropoffLat: parseFloat(dropoffLat) || 9.5090,
        dropoffLng: parseFloat(dropoffLng) || -13.7120,
        vehicleType: vType,
        seats: parseInt(seats, 10) || 1,
        scheduledDate: scheduled,
        estimatedFare: fare,
        distance,
        duration: Math.round(distance / 60 * 60), // rough estimate: 60 km/h
      },
      include: {
        passenger: {
          select: { id: true, name: true, phone: true, avatar: true },
        },
      },
    });

    return NextResponse.json({ ride, success: true }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { error: `Erreur lors de la réservation du trajet: ${message}` },
      { status: 500 }
    );
  }
}
