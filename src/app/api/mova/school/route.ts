import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

// School transport pricing
const SCHOOL_PRICING: Record<string, { price: number; months: number }> = {
  monthly: { price: 150000, months: 1 },
  quarterly: { price: 400000, months: 3 },
  yearly: { price: 1400000, months: 12 },
};

export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 });
    }

    const { searchParams } = request.nextUrl;
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const offset = parseInt(searchParams.get('offset') || '0', 10);

    // Return pricing info for the user
    const where: Record<string, unknown> = { parentId: userId };
    if (status) where.status = status;

    const [subscriptions, total] = await Promise.all([
      db.schoolTransport.findMany({
        where,
        include: {
          parent: {
            select: { id: true, name: true, phone: true, avatar: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: Math.min(limit, 100),
        skip: offset,
      }),
      db.schoolTransport.count({ where }),
    ]);

    // Get summary stats
    const activeCount = await db.schoolTransport.count({
      where: { parentId: userId, status: 'active' },
    });

    const totalSpent = await db.schoolTransport.aggregate({
      _sum: { price: true },
      where: { parentId: userId, status: 'active' },
    });

    return NextResponse.json({
      subscriptions,
      total,
      pricing: Object.entries(SCHOOL_PRICING).map(([type, info]) => ({
        type,
        price: info.price,
        months: info.months,
        label:
          type === 'monthly' ? 'Mensuel' :
          type === 'quarterly' ? 'Trimestriel' : 'Annuel',
      })),
      features: [
        'Courses suivies en temps réel',
        'Chauffeurs vérifiés et expérimentés',
        'Notifications en temps réel',
        'Assurance passagers incluse',
        'Support client prioritaire',
        'Contrôle parental',
      ],
      summary: {
        activeSubscriptions: activeCount,
        totalMonthlySpent: totalSpent._sum.price || 0,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { error: `Erreur lors de la récupération: ${message}` },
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
    const {
      childName,
      schoolName,
      homeAddress,
      pickupLat,
      pickupLng,
      pickupZone,
      schoolAddress,
      dropoffLat,
      dropoffLng,
      dropoffZone,
      schedule,
      packageType,
    } = body;

    // Validation
    if (!childName || !schoolName || !homeAddress || !schoolAddress) {
      return NextResponse.json(
        { error: 'Champs requis manquants: childName, schoolName, homeAddress, schoolAddress' },
        { status: 400 }
      );
    }

    // Validate schedule
    const validSchedules = ['morning', 'afternoon', 'both'];
    const sched = schedule || 'both';
    if (!validSchedules.includes(sched)) {
      return NextResponse.json(
        { error: 'Horaire invalide. Choisissez: morning, afternoon, both' },
        { status: 400 }
      );
    }

    // Validate package type
    const validPackages = ['monthly', 'quarterly', 'yearly'];
    const pkgType = packageType || 'monthly';
    if (!validPackages.includes(pkgType)) {
      return NextResponse.json(
        { error: 'Type de forfait invalide. Choisissez: monthly, quarterly, yearly' },
        { status: 400 }
      );
    }

    const pricing = SCHOOL_PRICING[pkgType];
    const price = pricing.price;

    // Calculate expiry date
    const startsAt = new Date();
    const expiresAt = new Date(startsAt);
    expiresAt.setMonth(expiresAt.getMonth() + pricing.months);

    // Use userId from headers as parentId
    const subscription = await db.schoolTransport.create({
      data: {
        parentId: userId,
        childName,
        schoolName,
        homeAddress,
        homeLat: parseFloat(pickupLat) || 9.5090,
        homeLng: parseFloat(pickupLng) || -13.7120,
        homeZone: pickupZone || 'Kaloum',
        schoolAddress,
        schoolLat: parseFloat(dropoffLat) || 9.5380,
        schoolLng: parseFloat(dropoffLng) || -13.6950,
        schoolZone: dropoffZone || 'Dixinn',
        schedule: sched,
        packageType: pkgType,
        price,
        startsAt,
        expiresAt,
        status: 'active',
      },
      include: {
        parent: {
          select: { id: true, name: true, phone: true, avatar: true },
        },
      },
    });

    return NextResponse.json({ subscription, success: true }, { status: 201 });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur';
    return NextResponse.json(
      { error: `Erreur lors de l'inscription: ${message}` },
      { status: 500 }
    );
  }
}
