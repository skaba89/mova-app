export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { validateRequest } from '@/lib/mova/auth-middleware';

// Valid food order statuses for transitions
const VALID_STATUSES = [
  'cart', 'checkout', 'order_placed', 'merchant_review', 'merchant_accepted',
  'preparing', 'ready_for_pickup', 'courier_assigned', 'picked_up', 'arriving',
  'delivered', 'customer_absent', 'quality_claim', 'refunded', 'cancelled',
] as const;

// Role-based status transition rules
const ROLE_TRANSITIONS: Record<string, Record<string, string[]>> = {
  // Merchant can accept, start preparing, mark ready
  merchant: {
    order_placed: ['merchant_accepted', 'cancelled'],
    merchant_review: ['merchant_accepted', 'cancelled'],
    merchant_accepted: ['preparing', 'cancelled'],
    preparing: ['ready_for_pickup'],
  },
  // Courier/driver can accept pickup, pick up, arrive, deliver
  courier: {
    ready_for_pickup: ['courier_assigned'],
    courier_assigned: ['picked_up', 'cancelled'],
    picked_up: ['arriving'],
    arriving: ['delivered', 'customer_absent'],
  },
  // Customer can cancel (only before merchant accepts)
  customer: {
    order_placed: ['cancelled'],
    merchant_review: ['cancelled'],
  },
  // Admin can transition any status
  admin: {
    order_placed: ['merchant_accepted', 'cancelled', 'refunded'],
    merchant_review: ['merchant_accepted', 'cancelled', 'refunded'],
    merchant_accepted: ['preparing', 'cancelled', 'refunded'],
    preparing: ['ready_for_pickup', 'cancelled', 'refunded'],
    ready_for_pickup: ['courier_assigned', 'cancelled', 'refunded'],
    courier_assigned: ['picked_up', 'cancelled', 'refunded'],
    picked_up: ['arriving', 'cancelled', 'refunded'],
    arriving: ['delivered', 'customer_absent', 'cancelled', 'refunded'],
    delivered: ['refunded', 'quality_claim'],
    customer_absent: ['delivered', 'cancelled', 'refunded'],
    quality_claim: ['refunded'],
  },
};

// GET /api/mova/food-orders/[id] — Get single food order (auth + ownership)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await validateRequest(request);
  if (!auth.success) return auth.response;

  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Identifiant de commande requis.' },
        { status: 400 }
      );
    }

    const order = await db.foodOrder.findUnique({
      where: { id },
      include: {
        restaurant: {
          select: { id: true, name: true, logo: true, phone: true, address: true, lat: true, lng: true },
        },
        customer: {
          select: { id: true, name: true, phone: true, avatar: true },
        },
        courier: {
          select: { id: true, name: true, phone: true, avatar: true, currentLat: true, currentLng: true },
        },
        orderItems: true,
      },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Commande non trouvée.' },
        { status: 404 }
      );
    }

    // Ownership check: customer, restaurant owner, courier, or admin
    const isCustomer = order.customerId === auth.user.id;
    const isCourier = order.courierId === auth.user.id;
    const isOwner = order.restaurant.ownerId === auth.user.id;
    const isAdmin = auth.user.role === 'admin';

    if (!isCustomer && !isCourier && !isOwner && !isAdmin) {
      return NextResponse.json(
        { success: false, error: 'Accès non autorisé à cette commande.' },
        { status: 403 }
      );
    }

    return NextResponse.json({ success: true, data: order });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    console.error('GET /food-orders/[id] error:', error);
    return NextResponse.json(
      { success: false, error: `Erreur lors de la récupération de la commande: ${message}` },
      { status: 500 }
    );
  }
}

// PATCH /api/mova/food-orders/[id] — Update order status (role-based transitions)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await validateRequest(request);
  if (!auth.success) return auth.response;

  try {
    const { id } = await params;

    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Identifiant de commande requis.' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { status, courierId, cancellationReason } = body;

    if (!status || !VALID_STATUSES.includes(status)) {
      return NextResponse.json(
        { success: false, error: `Statut invalide. Statuts acceptés: ${VALID_STATUSES.join(', ')}` },
        { status: 400 }
      );
    }

    // Fetch order with ownership info
    const order = await db.foodOrder.findUnique({
      where: { id },
      include: {
        restaurant: { select: { id: true, ownerId: true } },
      },
    });

    if (!order) {
      return NextResponse.json(
        { success: false, error: 'Commande non trouvée.' },
        { status: 404 }
      );
    }

    // Determine role key for transition rules
    let roleKey: string | undefined;
    if (auth.user.role === 'admin') {
      roleKey = 'admin';
    } else if (auth.user.role === 'merchant' && order.restaurant.ownerId === auth.user.id) {
      roleKey = 'merchant';
    } else if ((auth.user.role === 'livreur' || auth.user.role === 'driver') && order.courierId === auth.user.id) {
      roleKey = 'courier';
    } else if (order.customerId === auth.user.id) {
      roleKey = 'customer';
    }

    if (!roleKey) {
      return NextResponse.json(
        { success: false, error: 'Accès non autorisé à cette commande.' },
        { status: 403 }
      );
    }

    // Check if transition is valid for this role
    const allowedTransitions = ROLE_TRANSITIONS[roleKey]?.[order.status];
    if (!allowedTransitions || !allowedTransitions.includes(status)) {
      return NextResponse.json(
        {
          success: false,
          error: `Transition invalide de "${order.status}" vers "${status}" pour le rôle "${roleKey}".`,
        },
        { status: 400 }
      );
    }

    // Build update data with timestamps
    const updateData: Record<string, unknown> = { status };

    // Courier assignment (only when transitioning to courier_assigned)
    if (status === 'courier_assigned' && courierId) {
      updateData.courierId = courierId;
    }
    // Auto-assign courier if the current user is a courier and status allows
    if (
      (status === 'courier_assigned' || status === 'picked_up') &&
      (auth.user.role === 'livreur' || auth.user.role === 'driver') &&
      !order.courierId
    ) {
      updateData.courierId = auth.user.id;
    }

    // Timestamps
    if (status === 'picked_up' && !order.pickedUpAt) {
      updateData.pickedUpAt = new Date();
    }
    if (status === 'delivered' && !order.deliveredAt) {
      updateData.deliveredAt = new Date();
    }
    if (status === 'cancelled' && !order.cancelledAt) {
      updateData.cancelledAt = new Date();
      updateData.cancellationReason = cancellationReason || null;
    }
    if (status === 'preparing' && !order.startedAt) {
      updateData.startedAt = new Date();
    }

    // Payment status updates
    if (status === 'delivered' && order.paymentMethod === 'cash') {
      updateData.paymentStatus = 'completed';
    } else if (status === 'refunded') {
      updateData.paymentStatus = 'refunded';
    }

    // Update order
    const updatedOrder = await db.foodOrder.update({
      where: { id },
      data: updateData,
      include: {
        restaurant: {
          select: { id: true, name: true, logo: true, phone: true, address: true },
        },
        courier: {
          select: { id: true, name: true, phone: true, avatar: true },
        },
      },
    });

    const statusMessages: Record<string, string> = {
      merchant_accepted: 'Commande acceptée par le restaurant.',
      preparing: 'Le restaurant prépare votre commande.',
      ready_for_pickup: 'Commande prête pour la livraison.',
      courier_assigned: 'Livreur assigné à la commande.',
      picked_up: 'Le livreur a récupéré la commande.',
      arriving: 'Le livreur arrive à votre adresse.',
      delivered: 'Commande livrée avec succès.',
      cancelled: 'Commande annulée.',
      refunded: 'Commande remboursée.',
      customer_absent: 'Client absent lors de la livraison.',
      quality_claim: 'Réclamation qualité enregistrée.',
    };

    return NextResponse.json({
      success: true,
      data: updatedOrder,
      message: statusMessages[status] || 'Statut de la commande mis à jour.',
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    console.error('PATCH /food-orders/[id] error:', error);
    return NextResponse.json(
      { success: false, error: `Erreur lors de la mise à jour de la commande: ${message}` },
      { status: 500 }
    );
  }
}
