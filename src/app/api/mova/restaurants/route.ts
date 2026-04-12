export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/mova/restaurants — Public, list restaurants with optional filters
// Query params: zone, cuisine, search, isOpen
// Returns: restaurants with categories and item counts
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const zone = searchParams.get('zone');
    const cuisine = searchParams.get('cuisine');
    const search = searchParams.get('search');
    const isOpenParam = searchParams.get('isOpen');

    const where: Record<string, unknown> = { isActive: true, status: 'active' };

    if (zone) where.zone = { contains: zone, mode: 'insensitive' };
    if (cuisine) where.cuisine = { contains: cuisine, mode: 'insensitive' };
    if (search) where.name = { contains: search, mode: 'insensitive' };

    const restaurants = await db.restaurant.findMany({
      where,
      include: {
        categories: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          include: {
            _count: {
              select: { items: { where: { status: 'available' } } },
            },
          },
        },
        _count: {
          select: { orders: true },
        },
      },
      orderBy: { rating: 'desc' },
      take: 50,
    });

    // Transform openingHours for frontend and compute isOpen
    const transformed = restaurants.map((r) => {
      const { openingHours, ...rest } = r;
      return {
        ...rest,
        isOpen: computeIsOpen(openingHours),
        openingHours: openingHours as Record<string, string> | null,
      };
    });

    // Client-side isOpen filter (since JSON fields can't be easily filtered in Prisma)
    let result = transformed;
    if (isOpenParam === 'true') {
      result = result.filter((r) => r.isOpen);
    }

    return NextResponse.json({ success: true, data: result });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    console.error('GET /restaurants error:', error);
    return NextResponse.json(
      { success: false, error: `Erreur lors de la récupération des restaurants: ${message}` },
      { status: 500 }
    );
  }
}

/**
 * Computes whether a restaurant is currently open based on its openingHours JSON.
 * Format: { "mon": "08:00-22:00", "tue": "08:00-22:00", ... }
 * If no hours are set, assume open.
 */
function computeIsOpen(openingHours: unknown): boolean {
  if (!openingHours) return true; // Assume open if no hours set
  try {
    const hours = typeof openingHours === 'string' ? JSON.parse(openingHours) : openingHours;
    const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const now = new Date();
    const dayKey = days[now.getDay()];
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const range = hours[dayKey];
    if (!range || range === 'Fermé') return false;
    const [open, close] = range.split('-').map((t: string) => t.trim());
    return timeStr >= open && timeStr <= close;
  } catch {
    return true;
  }
}
