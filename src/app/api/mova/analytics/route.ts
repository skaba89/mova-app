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

    // Admin-only endpoint
    if (userRole !== 'admin') {
      return NextResponse.json(
        { success: false, error: 'Accès restreint. Réservé aux administrateurs.' },
        { status: 403 }
      );
    }

    // Run all queries in parallel for performance
    const [
      totalRides,
      activeDrivers,
      totalPassengers,
      totalRevenueResult,
      averageRatingResult,
      recentRides,
      allPayments,
      ridesByStatusData,
    ] = await Promise.all([
      // Total rides
      db.ride.count(),

      // Active (online) drivers
      db.user.count({ where: { role: 'driver', isOnline: true } }),

      // Total passengers
      db.user.count({ where: { role: 'passenger' } }),

      // Total revenue from completed payments
      db.payment.aggregate({
        _sum: { amount: true },
        where: { status: 'completed' },
      }),

      // Average driver rating
      db.user.aggregate({
        _avg: { rating: true },
        where: { role: 'driver' },
      }),

      // 10 most recent rides
      db.ride.findMany({
        take: 10,
        include: {
          passenger: { select: { id: true, name: true, avatar: true } },
          driver: { select: { id: true, name: true, avatar: true, rating: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),

      // All completed payments for revenue chart
      db.payment.findMany({
        where: { status: 'completed' },
        select: { amount: true, createdAt: true },
      }),

      // Rides grouped by status
      db.ride.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
    ]);

    // Revenue by day (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const recentPayments = allPayments.filter(
      (p) => p.createdAt >= sevenDaysAgo
    );

    const revenueByDayMap = new Map<string, number>();
    recentPayments.forEach((payment) => {
      const day = payment.createdAt.toISOString().split('T')[0];
      const current = revenueByDayMap.get(day) || 0;
      revenueByDayMap.set(day, current + payment.amount);
    });

    // Fill in missing days
    const revenueByDay: { day: string; revenue: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const day = date.toISOString().split('T')[0];
      revenueByDay.push({
        day,
        revenue: revenueByDayMap.get(day) || 0,
      });
    }

    // Rides by status
    const ridesByStatus = ridesByStatusData.map((item) => ({
      status: item.status,
      count: item._count.status,
    }));

    // Rides by zone
    const allRides = await db.ride.findMany({
      select: { pickupZone: true },
    });

    const zoneCountMap = new Map<string, number>();
    allRides.forEach((ride) => {
      const zone = ride.pickupZone || 'Autre';
      zoneCountMap.set(zone, (zoneCountMap.get(zone) || 0) + 1);
    });

    const ridesByZone = Array.from(zoneCountMap.entries()).map(
      ([zone, count]) => ({
        zone,
        count,
      })
    );

    return NextResponse.json({
      stats: {
        totalRides,
        activeDrivers,
        totalPassengers,
        totalRevenue: totalRevenueResult._sum.amount || 0,
        averageRating: averageRatingResult._avg.rating
          ? Math.round(averageRatingResult._avg.rating * 10) / 10
          : 0,
      },
      recentRides,
      revenueByDay,
      ridesByStatus,
      ridesByZone,
    });
  } catch (error: unknown) {
    console.error('Analytics error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la récupération des statistiques' },
      { status: 500 }
    );
  }
}
