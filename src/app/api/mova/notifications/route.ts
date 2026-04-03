export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST /api/mova/notifications — Create a new notification
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, title, message, type, data } = body

    if (!userId || !title || !message) {
      return NextResponse.json(
        { success: false, error: 'userId, title et message sont requis' },
        { status: 400 }
      )
    }

    const validTypes = ['ride', 'delivery', 'wallet', 'promo', 'system', 'safety']
    const notificationType = validTypes.includes(type) ? type : 'system'

    const notification = await db.notification.create({
      data: {
        userId,
        title,
        message,
        type: notificationType,
        data: data ? JSON.stringify(data) : null,
      },
    })

    return NextResponse.json({ success: true, data: notification }, { status: 201 })
  } catch (error) {
    console.error('Error creating notification:', error)
    return NextResponse.json(
      { success: false, error: 'Erreur lors de la création de la notification' },
      { status: 500 }
    )
  }
}

// GET /api/mova/notifications?userId=xxx&status=unread&limit=20&offset=0
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const status = searchParams.get('status')
    const limit = parseInt(searchParams.get('limit') || '20', 10)
    const offset = parseInt(searchParams.get('offset') || '0', 10)

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId est requis' },
        { status: 400 }
      )
    }

    const where: Record<string, unknown> = { userId }
    if (status && ['unread', 'read', 'archived'].includes(status)) {
      where.status = status
    }

    const [notifications, unreadCount, totalCount] = await Promise.all([
      db.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      db.notification.count({
        where: { userId, status: 'unread' },
      }),
      db.notification.count({
        where,
      }),
    ])

    return NextResponse.json({
      success: true,
      data: notifications,
      meta: {
        unreadCount,
        totalCount,
        limit,
        offset,
      },
    })
  } catch (error) {
    console.error('Error fetching notifications:', error)
    return NextResponse.json(
      { success: false, error: 'Erreur lors de la récupération des notifications' },
      { status: 500 }
    )
  }
}
