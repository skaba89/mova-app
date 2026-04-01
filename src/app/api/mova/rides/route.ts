import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateBody } from '@/lib/validations';
import { createRideSchema } from '@/lib/validations';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');
    const userRole = request.headers.get('x-user-role');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const { searchParams } = request.nextUrl;
    const status = searchParams.get('status');
    const zone = searchParams.get('zone');
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    const where: Record<string, unknown> = {};

    // Non-admin users only see their own rides
    if (userRole !== 'admin') {
      where.passengerId = userId;
    }

    if (status) {
      where.status = status;
    }
    if (zone) {
      where.OR = [
        { pickupZone: zone },
        { dropoffZone: zone },
      ];
    }

    const [rides, total] = await Promise.all([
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

    return NextResponse.json({ rides, total });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { error: `Erreur lors de la récupération des courses: ${message}` },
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

    const validated = validateBody(createRideSchema, body);
    if (!validated.success) {
      return NextResponse.json({ success: false, error: validated.error }, { status: 400 });
    }

    const {
      pickupAddress,
      pickupLat,
      pickupLng,
      pickupZone,
      dropoffAddress,
      dropoffLat,
      dropoffLng,
      dropoffZone,
      estimatedFare,
      vehicleType,
      passengerNote,
      distance,
      duration,
    } = body;

    // Validate vehicle type if provided
    if (vehicleType) {
      const validTypes = ['standard', 'premium', 'van'];
      if (!validTypes.includes(vehicleType)) {
        return NextResponse.json(
          { error: 'Type de véhicule invalide' },
          { status: 400 }
        );
      }
    }

    // Build ride data — use userId from headers, ignore passengerId from body
    const rideData: Record<string, unknown> = {
      passengerId: userId,
      pickupAddress,
      pickupLat: parseFloat(pickupLat) || 0,
      pickupLng: parseFloat(pickupLng) || 0,
      pickupZone: pickupZone || 'Unknown',
      dropoffAddress,
      dropoffLat: parseFloat(dropoffLat) || 0,
      dropoffLng: parseFloat(dropoffLng) || 0,
      dropoffZone: dropoffZone || 'Unknown',
      estimatedFare: parseFloat(estimatedFare) || 0,
      status: 'pending',
    };

    if (passengerNote) {
      rideData.passengerNote = passengerNote;
    }
    if (distance !== undefined) {
      rideData.distance = parseFloat(distance) || null;
    }
    if (duration !== undefined) {
      rideData.duration = parseInt(duration, 10) || null;
    }

    // Try to find an active vehicle matching the requested type
    if (vehicleType) {
      const activeVehicle = await db.vehicle.findFirst({
        where: { type: vehicleType, isActive: true },
      });
      if (activeVehicle) {
        rideData.vehicleId = activeVehicle.id;
      }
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

    return NextResponse.json({ ride, success: true }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { error: `Erreur lors de la création de la course: ${message}` },
      { status: 500 }
    );
  }
}
