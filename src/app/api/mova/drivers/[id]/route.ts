import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { isOnline, currentLat, currentLng, zone } = body;

    const existingDriver = await db.user.findUnique({
      where: { id, role: 'driver' },
    });

    if (!existingDriver) {
      return NextResponse.json(
        { error: 'Chauffeur non trouvé' },
        { status: 404 }
      );
    }

    const updateData: any = {};
    if (isOnline !== undefined) updateData.isOnline = isOnline;
    if (currentLat !== undefined) updateData.currentLat = parseFloat(currentLat);
    if (currentLng !== undefined) updateData.currentLng = parseFloat(currentLng);
    if (zone !== undefined) updateData.zone = zone;

    const driver = await db.user.update({
      where: { id },
      data: updateData,
      include: {
        vehicles: { where: { isActive: true } },
      },
    });

    const { password: _password, ...safeDriver } = driver;

    return NextResponse.json({ driver: safeDriver });
  } catch (error: any) {
    console.error('Update driver error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la mise à jour du chauffeur' },
      { status: 500 }
    );
  }
}
