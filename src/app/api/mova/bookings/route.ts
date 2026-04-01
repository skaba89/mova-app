export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateBody } from '@/lib/validations';
import { createBookingSchema } from '@/lib/validations';

// ─── Fare estimation (same logic as /api/mova/fare) ─────────────────────

const PRICING: Record<string, { base: number; perKm: number }> = {
  standard: { base: 3000, perKm: 800 },
  premium: { base: 8000, perKm: 1200 },
  van: { base: 15000, perKm: 1800 },
};

const ZONE_DISTANCES: Record<string, Record<string, number>> = {
  Kaloum: { Kaloum: 3, Dixinn: 5, Matam: 7, Ratoma: 10, Matoto: 18 },
  Dixinn: { Kaloum: 5, Dixinn: 3, Matam: 5, Ratoma: 8, Matoto: 15 },
  Matam: { Kaloum: 7, Dixinn: 5, Matam: 3, Ratoma: 6, Matoto: 12 },
  Ratoma: { Kaloum: 10, Dixinn: 8, Matam: 6, Ratoma: 4, Matoto: 9 },
  Matoto: { Kaloum: 18, Dixinn: 15, Matam: 12, Ratoma: 9, Matoto: 3 },
};

function estimateBookingFare(pickupZone: string, dropoffZone: string, vehicleType: string): number {
  const pu = pickupZone.charAt(0).toUpperCase() + pickupZone.slice(1);
  const do_ = dropoffZone.charAt(0).toUpperCase() + dropoffZone.slice(1);
  const distance = ZONE_DISTANCES[pu]?.[do_] ?? 8;
  const pricing = PRICING[vehicleType] || PRICING.standard;
  return Math.round(pricing.base + distance * pricing.perKm);
}

// ─── GET ─────────────────────────────────────────────────────────────────

// GET /api/mova/bookings?passengerId=xxx&status=scheduled
export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    const where: Record<string, unknown> = { passengerId: userId };

    if (status) {
      where.status = status;
    }

    const [bookings, total] = await Promise.all([
      db.booking.findMany({
        where,
        include: {
          passenger: {
            select: { id: true, name: true, phone: true, avatar: true },
          },
        },
        orderBy: { scheduledFor: 'asc' },
        take: limit,
        skip: offset,
      }),
      db.booking.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: bookings,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: `Erreur lors de la récupération des réservations: ${message}` },
      { status: 500 }
    );
  }
}

// ─── POST ────────────────────────────────────────────────────────────────

// POST /api/mova/bookings
export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const body = await request.json();

    const validated = validateBody(createBookingSchema, body);
    if (!validated.success) {
      return NextResponse.json({ success: false, error: validated.error }, { status: 400 });
    }

    const {
      vehicleType,
      pickupAddress,
      pickupLat,
      pickupLng,
      pickupZone,
      dropoffAddress,
      dropoffLat,
      dropoffLng,
      dropoffZone,
      scheduledFor,
      notes,
    } = body;

    // Validate vehicle type
    const validVehicleTypes = ['standard', 'premium', 'van'];
    const selectedVehicleType = vehicleType || 'standard';
    if (!validVehicleTypes.includes(selectedVehicleType)) {
      return NextResponse.json(
        { success: false, error: 'Type de véhicule invalide' },
        { status: 400 }
      );
    }

    const scheduledDate = new Date(scheduledFor);
    const now = new Date();
    const thirtyMinutes = 30 * 60 * 1000;

    if (scheduledDate <= new Date(now.getTime() + thirtyMinutes)) {
      return NextResponse.json(
        { success: false, error: 'La réservation doit être planifiée au moins 30 minutes à l\'avance' },
        { status: 400 }
      );
    }

    // Estimate fare using the same logic as /api/mova/fare
    const estimatedFare = estimateBookingFare(pickupZone, dropoffZone, selectedVehicleType);

    // Create booking — use userId from headers
    const booking = await db.booking.create({
      data: {
        passengerId: userId,
        vehicleType: selectedVehicleType,
        pickupAddress,
        pickupLat,
        pickupLng,
        pickupZone,
        dropoffAddress,
        dropoffLat,
        dropoffLng,
        dropoffZone,
        scheduledFor: scheduledDate,
        estimatedFare,
        notes: notes || null,
      },
      include: {
        passenger: {
          select: { id: true, name: true, phone: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        ...booking,
        estimatedFareFormatted: `${estimatedFare.toLocaleString('fr-GN')} GNF`,
      },
      message: 'Réservation créée avec succès',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: `Erreur lors de la création de la réservation: ${message}` },
      { status: 500 }
    );
  }
}
