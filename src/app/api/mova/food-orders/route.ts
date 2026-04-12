export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateRequest } from '@/lib/mova/auth-middleware';

// POST /api/mova/food-orders — Create food order (authenticated user)
// Body: { restaurantId, items: [{foodItemId, quantity, customizations?, notes?}], deliveryAddress, deliveryLat, deliveryLng, deliveryZone, deliveryPhone, deliveryName, deliveryNotes?, paymentMethod, promoCode? }
export async function POST(request: NextRequest) {
  const auth = await validateRequest(request);
  if (!auth.success) return auth.response;

  try {
    const body = await request.json();
    const {
      restaurantId,
      items,
      deliveryAddress,
      deliveryLat,
      deliveryLng,
      deliveryZone,
      deliveryPhone,
      deliveryName,
      deliveryNotes,
      paymentMethod,
      promoCode,
    } = body;

    // Validate required fields
    if (!restaurantId || !items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Restaurant et articles requis.' },
        { status: 400 }
      );
    }

    if (!deliveryAddress || !deliveryZone || !deliveryPhone || !deliveryName) {
      return NextResponse.json(
        { success: false, error: 'Adresse de livraison complète requise.' },
        { status: 400 }
      );
    }

    if (deliveryLat === undefined || deliveryLat === null || deliveryLng === undefined || deliveryLng === null) {
      return NextResponse.json(
        { success: false, error: 'Coordonnées de livraison requises.' },
        { status: 400 }
      );
    }

    // Validate payment method
    const validPaymentMethods = ['cash', 'mobile_money', 'card', 'wallet'];
    const selectedPaymentMethod = paymentMethod || 'cash';
    if (!validPaymentMethods.includes(selectedPaymentMethod)) {
      return NextResponse.json(
        { success: false, error: `Méthode de paiement invalide. Valeurs acceptées: ${validPaymentMethods.join(', ')}` },
        { status: 400 }
      );
    }

    // Get restaurant with items
    const restaurant = await db.restaurant.findUnique({
      where: { id: restaurantId },
      include: {
        categories: {
          include: { items: true },
        },
      },
    });

    if (!restaurant || restaurant.status !== 'active' || !restaurant.isActive) {
      return NextResponse.json(
        { success: false, error: 'Restaurant non disponible.' },
        { status: 404 }
      );
    }

    // Build flat item map from all categories
    const itemMap = new Map<string, (typeof restaurant.categories)[number]['items'][number]>();
    restaurant.categories.forEach((cat) => {
      cat.items.forEach((item) => {
        itemMap.set(item.id, item);
      });
    });

    // Validate and calculate
    let subtotal = 0;
    const orderItems: Array<{
      foodItemId: string;
      foodItemName: string;
      foodItemPrice: number;
      quantity: number;
      totalPrice: number;
      customizations: unknown;
      notes: string | null;
    }> = [];

    for (const item of items) {
      const foodItem = itemMap.get(item.foodItemId);
      if (!foodItem || foodItem.status !== 'available') {
        return NextResponse.json(
          { success: false, error: `Article "${item.foodItemId}" non disponible.` },
          { status: 400 }
        );
      }

      const qty = Math.max(1, Math.min(50, item.quantity || 1)); // Clamp 1-50
      const itemPrice = Number(foodItem.price);
      const itemTotal = Math.round(itemPrice * qty * 100) / 100; // Avoid floating point issues
      subtotal += itemTotal;

      orderItems.push({
        foodItemId: item.foodItemId,
        foodItemName: foodItem.name,
        foodItemPrice: itemPrice,
        quantity: qty,
        totalPrice: itemTotal,
        customizations: item.customizations || null,
        notes: item.notes || null,
      });
    }

    // Check minimum order amount
    const minOrderAmount = Number(restaurant.minOrderAmount) || 0;
    if (minOrderAmount > 0 && subtotal < minOrderAmount) {
      return NextResponse.json(
        { success: false, error: `Commande minimum: ${minOrderAmount.toLocaleString('fr-GN')} GNF.` },
        { status: 400 }
      );
    }

    const deliveryFee = Number(restaurant.deliveryFee) || 0;
    const serviceFee = Math.round(subtotal * 0.05);
    let discount = 0;

    // TODO: Apply promo code if provided (P1 feature)
    if (promoCode) {
      const promo = await db.promotion.findUnique({ where: { code: promoCode } });
      if (promo && promo.isActive) {
        const now = new Date();
        if ((!promo.startDate || promo.startDate <= now) && (!promo.endDate || promo.endDate >= now)) {
          const promoMin = Number(promo.minAmount) || 0;
          if (subtotal >= promoMin) {
            if (promo.discountType === 'percentage') {
              discount = Math.round(subtotal * (Number(promo.discountValue) / 100));
              const maxDiscount = Number(promo.maxDiscount) || Infinity;
              discount = Math.min(discount, maxDiscount);
            } else if (promo.discountType === 'fixed') {
              discount = Number(promo.discountValue);
            } else if (promo.discountType === 'free_delivery') {
              discount = deliveryFee;
            }
            // Increment promo usage count
            await db.promotion.update({
              where: { id: promo.id },
              data: { usageCount: { increment: 1 } },
            });
            // Create redemption record
            await db.redemption.create({
              data: {
                promotionId: promo.id,
                userId: auth.user.id,
                code: promo.code,
                savings: discount,
              },
            });
          }
        }
      }
    }

    const totalAmount = Math.max(0, Math.round((subtotal + deliveryFee + serviceFee - discount) * 100) / 100);

    // Generate OTP for delivery confirmation
    const otp = String(Math.floor(1000 + Math.random() * 9000));

    // Create order
    const order = await db.foodOrder.create({
      data: {
        status: 'order_placed',
        customerId: auth.user.id,
        restaurantId,
        items: orderItems as any, // JSON snapshot
        subtotal,
        deliveryFee,
        serviceFee,
        discount,
        totalAmount,
        paymentMethod: selectedPaymentMethod,
        paymentStatus: 'pending',
        deliveryAddress,
        deliveryLat,
        deliveryLng,
        deliveryZone,
        deliveryPhone,
        deliveryName,
        deliveryNotes: deliveryNotes || null,
        otp,
        promoCode: promoCode || null,
        estimatedTime: restaurant.preparationTime + 25, // prep + delivery estimate
      },
    });

    // Create individual FoodOrderItem records for queryability
    for (const item of orderItems) {
      await db.foodOrderItem.create({
        data: {
          foodOrderId: order.id,
          foodItemId: item.foodItemId,
          foodItemName: item.foodItemName,
          foodItemPrice: item.foodItemPrice,
          quantity: item.quantity,
          totalPrice: item.totalPrice,
          customizations: item.customizations as any,
          notes: item.notes,
        },
      });
    }

    return NextResponse.json(
      { success: true, data: order, message: 'Commande créée avec succès.' },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    console.error('POST /food-orders error:', error);
    return NextResponse.json(
      { success: false, error: `Erreur lors de la création de la commande: ${message}` },
      { status: 500 }
    );
  }
}

// GET /api/mova/food-orders — List authenticated user's food orders
export async function GET(request: NextRequest) {
  const auth = await validateRequest(request);
  if (!auth.success) return auth.response;

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    // Role-based filtering
    const where: Record<string, unknown> = {};
    if (auth.user.role === 'merchant') {
      // Merchant sees orders for their restaurants
      const merchantRestaurants = await db.restaurant.findMany({
        where: { ownerId: auth.user.id },
        select: { id: true },
      });
      const restaurantIds = merchantRestaurants.map((r) => r.id);
      if (restaurantIds.length === 0) {
        return NextResponse.json({ success: true, data: [], pagination: { total: 0, limit, offset, hasMore: false } });
      }
      where.restaurantId = { in: restaurantIds };
    } else if (auth.user.role === 'livreur' || auth.user.role === 'driver') {
      // Courier sees orders assigned to them
      where.courierId = auth.user.id;
    } else {
      // Customer sees own orders
      where.customerId = auth.user.id;
    }

    if (status) {
      where.status = status;
    }

    const [orders, total] = await Promise.all([
      db.foodOrder.findMany({
        where,
        include: {
          restaurant: {
            select: { id: true, name: true, logo: true, phone: true, address: true },
          },
          courier: {
            select: { id: true, name: true, phone: true, avatar: true },
          },
          _count: {
            select: { orderItems: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      db.foodOrder.count({ where }),
    ]);

    // Don't expose OTP on order list
    const sanitizedOrders = orders.map((o) => {
      const { otp, ...rest } = o;
      return rest;
    });

    return NextResponse.json({
      success: true,
      data: sanitizedOrders,
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    console.error('GET /food-orders error:', error);
    return NextResponse.json(
      { success: false, error: `Erreur lors de la récupération des commandes: ${message}` },
      { status: 500 }
    );
  }
}
