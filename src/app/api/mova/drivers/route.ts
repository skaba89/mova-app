import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;
    const zone = searchParams.get('zone');
    const online = searchParams.get('online');

    const where: any = {
      role: 'driver',
    };

    if (zone) {
      where.zone = zone;
    }

    if (online !== null) {
      where.isOnline = online === 'true';
    }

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
  } catch (error: any) {
    console.error('Drivers list error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des chauffeurs' },
      { status: 500 }
    );
  }
}
