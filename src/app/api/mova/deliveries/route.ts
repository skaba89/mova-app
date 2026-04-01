export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateBody } from '@/lib/validations';
import { createDeliverySchema } from '@/lib/validations';

// Generate a 4-digit OTP
function generateOTP(): string {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

// Estimate delivery price based on package details
function estimateDeliveryPrice(data: {
  pickupZone: string;
  deliveryZone: string;
  packageType: string;
  packageSize?: string;
  weight?: number;
  declaredValue?: number;
}): number {
  const zonePricing: Record<string, number> = {
    same: 3000,    // Same zone
    nearby: 5000,  // Adjacent zones
    far: 8000,     // Cross-city
  };

  const zones = ['Kaloum', 'Dixinn', 'Matam', 'Ratoma', 'Matoto'];
  const pickupIdx = zones.indexOf(data.pickupZone);
  const deliveryIdx = zones.indexOf(data.deliveryZone);

  let zoneDiff = Math.abs(pickupIdx - deliveryIdx);
  if (zoneDiff > 3) zoneDiff = 3;

  let basePrice: number;
  if (pickupIdx === deliveryIdx || data.pickupZone === data.deliveryZone) {
    basePrice = zonePricing.same;
  } else if (zoneDiff <= 1) {
    basePrice = zonePricing.nearby;
  } else {
    basePrice = zonePricing.far;
  }

  // Package type multiplier
  const typeMultiplier: Record<string, number> = {
    standard: 1,
    fragile: 1.3,
    oversized: 1.5,
  };
  const typeMult = typeMultiplier[data.packageType] || 1;

  // Size multiplier
  const sizeMultiplier: Record<string, number> = {
    small: 0.8,
    medium: 1,
    large: 1.3,
  };
  const sizeMult = data.packageSize ? (sizeMultiplier[data.packageSize] || 1) : 1;

  // Weight surcharge (over 5kg)
  const weightSurcharge = data.weight && data.weight > 5 ? (data.weight - 5) * 500 : 0;

  // Insurance on declared value
  const insurance = data.declaredValue ? data.declaredValue * 0.02 : 0;

  return Math.round((basePrice * typeMult * sizeMult) + weightSurcharge + insurance);
}

// GET /api/mova/deliveries?senderId=xxx&status=in_transit
export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');
    const userRole = request.headers.get('x-user-role');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const courierId = searchParams.get('courierId');
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    const where: Record<string, unknown> = {};

    // Non-admin users only see their own deliveries (as sender or courier)
    if (userRole !== 'admin') {
      where.OR = [
        { senderId: userId },
        { courierId: userId },
      ];
    } else {
      if (courierId) where.courierId = courierId;
    }

    if (status) where.status = status;

    const [deliveries, total] = await Promise.all([
      db.delivery.findMany({
        where,
        include: {
          sender: {
            select: { id: true, name: true, phone: true, avatar: true },
          },
          courier: {
            select: { id: true, name: true, phone: true, avatar: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      db.delivery.count({ where }),
    ]);

    // Format deliveries without exposing OTP
    const formatted = deliveries.map((d) => ({
      ...d,
      deliveryOtp: d.status === 'pending' || d.status === 'picked_up' || d.status === 'in_transit'
        ? d.deliveryOtp
        : undefined,
    }));

    return NextResponse.json({
      success: true,
      data: formatted,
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
      { success: false, error: `Erreur lors de la récupération des livraisons: ${message}` },
      { status: 500 }
    );
  }
}

// POST /api/mova/deliveries
export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const body = await request.json();

    const validated = validateBody(createDeliverySchema, body);
    if (!validated.success) {
      return NextResponse.json({ success: false, error: validated.error }, { status: 400 });
    }

    const {
      pickupName,
      pickupPhone,
      pickupAddress,
      pickupLat,
      pickupLng,
      pickupZone,
      deliveryName,
      deliveryPhone,
      deliveryAddress,
      deliveryLat,
      deliveryLng,
      deliveryZone,
      packageType,
      packageSize,
      weight,
      declaredValue,
    } = body;

    const validPackageTypes = ['standard', 'fragile', 'oversized'];
    const selectedPackageType = packageType || 'standard';
    if (!validPackageTypes.includes(selectedPackageType)) {
      return NextResponse.json(
        { success: false, error: 'Type de colis invalide' },
        { status: 400 }
      );
    }

    // Validate coordinates
    if (pickupLat < -90 || pickupLat > 90 || pickupLng < -180 || pickupLng > 180) {
      return NextResponse.json(
        { success: false, error: 'Coordonnées de ramassage invalides' },
        { status: 400 }
      );
    }

    if (deliveryLat < -90 || deliveryLat > 90 || deliveryLng < -180 || deliveryLng > 180) {
      return NextResponse.json(
        { success: false, error: 'Coordonnées de livraison invalides' },
        { status: 400 }
      );
    }

    // Estimate price
    const estimatedPrice = estimateDeliveryPrice({
      pickupZone,
      deliveryZone,
      packageType: selectedPackageType,
      packageSize,
      weight,
      declaredValue,
    });

    // Generate OTP
    const otp = generateOTP();

    // Create delivery — use userId from headers as senderId
    const delivery = await db.delivery.create({
      data: {
        senderId: userId,
        pickupName,
        pickupPhone,
        pickupAddress,
        pickupLat,
        pickupLng,
        pickupZone,
        deliveryName,
        deliveryPhone,
        deliveryAddress,
        deliveryLat,
        deliveryLng,
        deliveryZone,
        packageType: selectedPackageType,
        packageSize: packageSize || null,
        weight: weight || null,
        declaredValue: declaredValue || null,
        status: 'pending',
        estimatedPrice,
        deliveryOtp: otp,
      },
      include: {
        sender: {
          select: { id: true, name: true, phone: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        id: delivery.id,
        deliveryOtp: delivery.deliveryOtp,
        estimatedPrice: delivery.estimatedPrice,
        estimatedPriceFormatted: `${delivery.estimatedPrice.toLocaleString('fr-GN')} GNF`,
        status: delivery.status,
        pickup: {
          name: delivery.pickupName,
          phone: delivery.pickupPhone,
          address: delivery.pickupAddress,
          zone: delivery.pickupZone,
        },
        delivery: {
          name: delivery.deliveryName,
          phone: delivery.deliveryPhone,
          address: delivery.deliveryAddress,
          zone: delivery.deliveryZone,
        },
        package: {
          type: delivery.packageType,
          size: delivery.packageSize,
          weight: delivery.weight,
          declaredValue: delivery.declaredValue,
        },
        createdAt: delivery.createdAt,
      },
      message: 'Livraison créée avec succès. Le code OTP a été généré.',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { success: false, error: `Erreur lors de la création de la livraison: ${message}` },
      { status: 500 }
    );
  }
}
