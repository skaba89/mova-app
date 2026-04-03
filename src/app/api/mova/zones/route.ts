import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(_request: NextRequest) {
  try {
    const zones = await db.zone.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });

    return NextResponse.json({ zones });
  } catch (error: any) {
    console.error('Zones error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des zones' },
      { status: 500 }
    );
  }
}
