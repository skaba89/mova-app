import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod/v4'

export const runtime = 'nodejs'

// In-memory notification store (demo)
export interface Notification {
  id: string
  userId: string
  type: 'ride' | 'delivery' | 'system' | 'promo' | 'safety'
  title: string
  message: string
  read: boolean
  createdAt: string
}

declare global {
  var __movaNotifications__: Map<string, Notification[]>
}

if (!globalThis.__movaNotifications__) {
  globalThis.__movaNotifications__ = new Map<string, Notification[]>()
}
const notificationStore = globalThis.__movaNotifications__

// GET /api/mova/notifications?userId=xxx
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId est requis' },
        { status: 400 }
      )
    }

    const notifications = notificationStore.get(userId) || []

    return NextResponse.json({
      success: true,
      data: {
        notifications,
        unreadCount: notifications.filter((n) => !n.read).length,
        totalCount: notifications.length,
      },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    console.error('Notifications GET error:', message)
    return NextResponse.json(
      { success: false, error: 'Erreur serveur' },
      { status: 500 }
    )
  }
}

const createNotificationSchema = z.object({
  userId: z.string().min(1, 'userId requis'),
  type: z.enum(['ride', 'delivery', 'system', 'promo', 'safety']),
  title: z.string().min(1, 'Titre requis'),
  message: z.string().min(1, 'Message requis'),
})

// POST /api/mova/notifications
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, type, title, message } = createNotificationSchema.parse(body)

    const notification: Notification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      userId,
      type,
      title,
      message,
      read: false,
      createdAt: new Date().toISOString(),
    }

    const existing = notificationStore.get(userId) || []
    existing.unshift(notification)
    notificationStore.set(userId, existing)

    return NextResponse.json(
      { success: true, data: notification },
      { status: 201 }
    )
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || 'Données invalides' },
        { status: 400 }
      )
    }
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    console.error('Notifications POST error:', message)
    return NextResponse.json(
      { success: false, error: 'Erreur serveur' },
      { status: 500 }
    )
  }
}
