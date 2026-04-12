import { NextRequest, NextResponse } from 'next/server';
import { validateRequest } from '@/lib/mova/auth-middleware';
import { findBestDriver, findBestCourier, assignDriverToRide, assignCourierToDelivery, getZoneDispatchStats, estimateWaitTime } from '@/lib/mova/dispatch-engine';

// POST /api/mova/dispatch — Trigger manual dispatch or get ETA
// Body: { type: "ride"|"delivery"|"food", rideId/deliveryId?, pickupLat, pickupLng, pickupZone, vehicleType? }
// - If rideId/deliveryId provided: auto-assign best match and update status
// - If no ID: just return ETA estimate and available count

export async function POST(request: NextRequest) {
  const auth = await validateRequest(request, ['admin', 'passenger']);
  if (!auth.success) return auth.response;

  try {
    const body = await request.json();
    const { type, rideId, deliveryId, pickupLat, pickupLng, pickupZone, vehicleType } = body;

    if (!pickupLat || !pickupLng || !pickupZone) {
      return NextResponse.json({ success: false, error: 'Coordonnées et zone requis.' }, { status: 400 });
    }

    if (type === 'ride') {
      if (rideId) {
        // Find and assign best driver
        const result = await findBestDriver({ pickupLat, pickupLng, pickupZone, vehicleType });
        if (!result.success || !result.candidate) {
          return NextResponse.json({ success: false, error: result.reason || 'Aucun chauffeur disponible.' });
        }
        const assigned = await assignDriverToRide(rideId, result.candidate.id);
        if (!assigned) {
          return NextResponse.json({ success: false, error: 'Impossible d\'assigner le chauffeur.' });
        }
        return NextResponse.json({ success: true, data: { assigned: true, driver: result.candidate, candidatesCount: result.candidatesCount } });
      } else {
        const result = await findBestDriver({ pickupLat, pickupLng, pickupZone, vehicleType });
        const eta = await estimateWaitTime(pickupZone, 'ride');
        return NextResponse.json({ success: true, data: { ...result, estimatedWaitMinutes: eta } });
      }
    }

    if (type === 'delivery' || type === 'food') {
      if (deliveryId) {
        const result = await findBestCourier({ pickupLat, pickupLng, pickupZone });
        if (!result.success || !result.candidate) {
          return NextResponse.json({ success: false, error: result.reason || 'Aucun coursier disponible.' });
        }
        const assigned = await assignCourierToDelivery(deliveryId, result.candidate.id);
        if (!assigned) {
          return NextResponse.json({ success: false, error: 'Impossible d\'assigner le coursier.' });
        }
        return NextResponse.json({ success: true, data: { assigned: true, courier: result.candidate, candidatesCount: result.candidatesCount } });
      } else {
        const result = await findBestCourier({ pickupLat, pickupLng, pickupZone });
        const eta = await estimateWaitTime(pickupZone, 'delivery');
        return NextResponse.json({ success: true, data: { ...result, estimatedWaitMinutes: eta } });
      }
    }

    return NextResponse.json({ success: false, error: 'Type de dispatch invalide.' }, { status: 400 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur lors du dispatch.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// GET /api/mova/dispatch?zone=xxx — Get zone dispatch stats
export async function GET(request: NextRequest) {
  const auth = await validateRequest(request);
  if (!auth.success) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const zone = searchParams.get('zone');

    if (!zone) {
      // Return stats for all zones
      const allZones = ['Kaloum', 'Dixinn', 'Matam', 'Ratoma', 'Matoto', 'Kipé', 'Hamdallaye'];
      const stats = await Promise.all(allZones.map(z => getZoneDispatchStats(z)));
      return NextResponse.json({ success: true, data: stats });
    }

    const stats = await getZoneDispatchStats(zone);
    const rideEta = await estimateWaitTime(zone, 'ride');
    const deliveryEta = await estimateWaitTime(zone, 'delivery');

    return NextResponse.json({ success: true, data: { ...stats, estimatedWaitRide: rideEta, estimatedWaitDelivery: deliveryEta } });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur lors de la récupération des statistiques.';
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
