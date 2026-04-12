export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateRequest } from '@/lib/mova/auth-middleware';

// GET /api/mova/restaurants/[id] — Public, get single restaurant with full menu
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Identifiant du restaurant requis.' },
        { status: 400 }
      );
    }

    const restaurant = await db.restaurant.findUnique({
      where: { id },
      include: {
        owner: {
          select: { id: true, name: true, phone: true },
        },
        categories: {
          where: { isActive: true },
          orderBy: { sortOrder: 'asc' },
          include: {
            items: {
              orderBy: { sortOrder: 'asc' },
            },
          },
        },
        _count: {
          select: { orders: true },
        },
      },
    });

    if (!restaurant) {
      return NextResponse.json(
        { success: false, error: 'Restaurant non trouvé.' },
        { status: 404 }
      );
    }

    const { openingHours, ...rest } = restaurant;
    return NextResponse.json({
      success: true,
      data: {
        ...rest,
        isOpen: computeIsOpen(openingHours),
        openingHours: openingHours as Record<string, string> | null,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    console.error('GET /restaurants/[id] error:', error);
    return NextResponse.json(
      { success: false, error: `Erreur lors de la récupération du restaurant: ${message}` },
      { status: 500 }
    );
  }
}

// POST /api/mova/restaurants/[id] — Merchant/owner update their restaurant
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await validateRequest(request, ['merchant', 'admin']);
  if (!auth.success) return auth.response;

  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Identifiant du restaurant requis.' },
        { status: 400 }
      );
    }

    // Check ownership (admin can update any)
    const existing = await db.restaurant.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Restaurant non trouvé.' },
        { status: 404 }
      );
    }

    if (auth.user.role !== 'admin' && existing.ownerId !== auth.user.id) {
      return NextResponse.json(
        { success: false, error: 'Vous n\'êtes pas le propriétaire de ce restaurant.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const allowedFields = [
      'name', 'description', 'cuisine', 'logo', 'coverImage',
      'address', 'lat', 'lng', 'zone', 'phone', 'email',
      'openingHours', 'deliveryZone', 'deliveryFee', 'minOrderAmount',
      'preparationTime', 'bankName', 'bankAccount', 'isActive',
    ];

    const updateData: Record<string, unknown> = {};
    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updateData[field] = body[field];
      }
    }

    // Validate deliveryFee, minOrderAmount, preparationTime if provided
    if (updateData.deliveryFee !== undefined) {
      updateData.deliveryFee = Number(updateData.deliveryFee) || 0;
    }
    if (updateData.minOrderAmount !== undefined) {
      updateData.minOrderAmount = Number(updateData.minOrderAmount) || 0;
    }
    if (updateData.preparationTime !== undefined) {
      const prepTime = Number(updateData.preparationTime);
      if (prepTime < 5 || prepTime > 120) {
        return NextResponse.json(
          { success: false, error: 'Le temps de préparation doit être entre 5 et 120 minutes.' },
          { status: 400 }
        );
      }
      updateData.preparationTime = prepTime;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { success: false, error: 'Aucun champ à mettre à jour.' },
        { status: 400 }
      );
    }

    const restaurant = await db.restaurant.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      data: restaurant,
      message: 'Restaurant mis à jour avec succès.',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    console.error('POST /restaurants/[id] error:', error);
    return NextResponse.json(
      { success: false, error: `Erreur lors de la mise à jour du restaurant: ${message}` },
      { status: 500 }
    );
  }
}

// PATCH /api/mova/restaurants/[id] — Toggle restaurant open/closed
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await validateRequest(request, ['merchant', 'admin']);
  if (!auth.success) return auth.response;

  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Identifiant du restaurant requis.' },
        { status: 400 }
      );
    }

    const existing = await db.restaurant.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Restaurant non trouvé.' },
        { status: 404 }
      );
    }

    if (auth.user.role !== 'admin' && existing.ownerId !== auth.user.id) {
      return NextResponse.json(
        { success: false, error: 'Vous n\'êtes pas le propriétaire de ce restaurant.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { isOpen } = body;

    if (isOpen === undefined || typeof isOpen !== 'boolean') {
      return NextResponse.json(
        { success: false, error: 'Le champ "isOpen" (boolean) est requis.' },
        { status: 400 }
      );
    }

    const restaurant = await db.restaurant.update({
      where: { id },
      data: { isOpen },
    });

    return NextResponse.json({
      success: true,
      data: { id: restaurant.id, isOpen: restaurant.isOpen },
      message: isOpen ? 'Restaurant ouvert.' : 'Restaurant fermé.',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    console.error('PATCH /restaurants/[id] error:', error);
    return NextResponse.json(
      { success: false, error: `Erreur lors de la modification du statut: ${message}` },
      { status: 500 }
    );
  }
}

/**
 * Computes whether a restaurant is currently open based on its openingHours JSON.
 */
function computeIsOpen(openingHours: unknown): boolean {
  if (!openingHours) return true;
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
