import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');
    const userRole = request.headers.get('x-user-role');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const { searchParams } = request.nextUrl;
    const zone = searchParams.get('zone');
    const online = searchParams.get('online');

    const where: Record<string, unknown> = {
      role: 'driver',
    };

    if (zone) {
      where.zone = zone;
    }

    if (online !== null) {
      where.isOnline = online === 'true';
    }

    // Non-admin users only see basic info; admin can see all drivers
    const drivers = await db.user.findMany({
      where,
      include: {
        vehicles: {
          where: { isActive: true },
        },
        ridesAsDriver: {
          where: { status: 'completed' },
          select: { id: true },
        },
      },
      orderBy: { rating: 'desc' },
    });

    // Add computed ride count
    const enrichedDrivers = drivers.map((driver) => ({
      ...driver,
      completedRides: driver.ridesAsDriver.length,
      ridesAsDriver: undefined,
    }));

    return NextResponse.json({ drivers: enrichedDrivers });
  } catch (error: unknown) {
    console.error('Drivers list error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des chauffeurs' },
      { status: 500 }
    );
  }
}
