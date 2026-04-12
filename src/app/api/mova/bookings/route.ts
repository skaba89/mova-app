export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateRequest } from '@/lib/mova/auth-middleware';

// GET /api/mova/bookings?status=scheduled
export async function GET(request: NextRequest) {
  try {
    const auth = await validateRequest(request);
    if (!auth.success) return auth.response;

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    const where: Record<string, unknown> = {};

    // Passengers see their own bookings, admin sees all
    if (auth.user.role === 'passenger') {
      where.passengerId = auth.user.id;
    }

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

// POST /api/mova/bookings
export async function POST(request: NextRequest) {
  try {
    const auth = await validateRequest(request);
    if (!auth.success) return auth.response;
    const userId = auth.user.id;

    const body = await request.json();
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

    if (!pickupAddress || !pickupLat || !pickupLng || !pickupZone ||
        !dropoffAddress || !dropoffLat || !dropoffLng || !dropoffZone || !scheduledFor) {
      return NextResponse.json(
        { success: false, error: 'Tous les champs obligatoires doivent être remplis' },
        { status: 400 }
      );
    }

    // Validate vehicle type
    const validVehicleTypes = ['standard', 'premium', 'van'];
    const selectedVehicleType = vehicleType || 'standard';
    if (!validVehicleTypes.includes(selectedVehicleType)) {
      return NextResponse.json(
        { success: false, error: 'Type de véhicule invalide' },
        { status: 400 }
      );
    }

    // Simple fare estimation based on vehicle type
    const fareMap: Record<string, number> = {
      standard: 5000,
      premium: 12000,
      van: 20000,
    };
    const estimatedFare = fareMap[selectedVehicleType] || 5000;

    const scheduledDate = new Date(scheduledFor);
    if (scheduledDate <= new Date()) {
      return NextResponse.json(
        { success: false, error: 'La date de réservation doit être dans le futur' },
        { status: 400 }
      );
    }

    // Create booking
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
