import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

// Pricing configuration
const PRICING: Record<string, { base: number; perKm: number }> = {
  standard: { base: 3000, perKm: 800 },
  premium: { base: 8000, perKm: 1200 },
  van: { base: 15000, perKm: 1800 },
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

  // Default for unknown zones
  return 8;
}

function getDuration(distanceKm: number): number {
  // Average speed in Conakry traffic: ~20 km/h
  const avgSpeed = 20;
  return Math.round((distanceKm / avgSpeed) * 60);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pickupZone, dropoffZone, vehicleType } = body;

    if (!pickupZone || !dropoffZone) {
      return NextResponse.json(
        { error: 'Zones de départ et d\'arrivée requises' },
        { status: 400 }
      );
    }

    const type = vehicleType || 'standard';
    const pricing = PRICING[type] || PRICING.standard;
    const distance = getDistance(pickupZone, dropoffZone);
    const duration = getDuration(distance);
    const fare = pricing.base + distance * pricing.perKm;

    return NextResponse.json({
      fare: Math.round(fare),
      distance,
      duration,
      breakdown: {
        base: pricing.base,
        distanceKm: distance,
        perKmRate: pricing.perKm,
        distanceCost: distance * pricing.perKm,
        vehicleType: type,
      },
    });
  } catch (error: any) {
    console.error('Fare estimation error:', error);
    return NextResponse.json(
      { error: 'Erreur lors du calcul du tarif' },
      { status: 500 }
    );
  }
}
