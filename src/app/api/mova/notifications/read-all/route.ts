import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod/v4'
import type { Notification } from '../route'

export const runtime = 'nodejs'

declare global {
  var __movaNotifications__: Map<string, Notification[]>
}

const notificationStore = globalThis.__movaNotifications__ || new Map()

const readAllSchema = z.object({
  userId: z.string().min(1, 'userId requis'),
})

// POST /api/mova/notifications/read-all
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId } = readAllSchema.parse(body)

    const notifications = notificationStore.get(userId) || []

    let markedCount = 0
    for (const notification of notifications) {
      if (!notification.read) {
        notification.read = true
        markedCount++
      }
    }

    notificationStore.set(userId, notifications)

    return NextResponse.json({
      success: true,
      data: {
        message: `${markedCount} notification(s) marquee(s) comme lue(s)`,
        markedCount,
      },
    })
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || 'Données invalides' },
        { status: 400 }
      )
    }
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    console.error('Read-all notifications error:', message)
    return NextResponse.json(
      { success: false, error: 'Erreur serveur' },
      { status: 500 }
    )
  }
}
