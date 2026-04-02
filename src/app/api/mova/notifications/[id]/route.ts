import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod/v4'
import type { Notification } from '../route'

export const runtime = 'nodejs'

declare global {
  var __movaNotifications__: Map<string, Notification[]>
}

const notificationStore = globalThis.__movaNotifications__ || new Map()

const updateNotificationSchema = z.object({
  read: z.boolean().optional(),
})

// DELETE /api/mova/notifications/[id]?userId=xxx
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId est requis' },
        { status: 400 }
      )
    }

    const notifications = notificationStore.get(userId) || []
    const index = notifications.findIndex((n) => n.id === id)

    if (index === -1) {
      return NextResponse.json(
        { success: false, error: 'Notification non trouvee' },
        { status: 404 }
      )
    }

    const [removed] = notifications.splice(index, 1)
    notificationStore.set(userId, notifications)

    return NextResponse.json({ success: true, data: removed })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    console.error('Notification DELETE error:', message)
    return NextResponse.json(
      { success: false, error: 'Erreur serveur' },
      { status: 500 }
    )
  }
}

// PATCH /api/mova/notifications/[id]?userId=xxx
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId est requis' },
        { status: 400 }
      )
    }

    const body = await request.json()
    const { read } = updateNotificationSchema.parse(body)

    const notifications = notificationStore.get(userId) || []
    const index = notifications.findIndex((n) => n.id === id)

    if (index === -1) {
      return NextResponse.json(
        { success: false, error: 'Notification non trouvee' },
        { status: 404 }
      )
    }

    if (read !== undefined) {
      notifications[index].read = read
    }

    notificationStore.set(userId, notifications)

    return NextResponse.json({
      success: true,
      data: notifications[index],
    })
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || 'Données invalides' },
        { status: 400 }
      )
    }
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    console.error('Notification PATCH error:', message)
    return NextResponse.json(
      { success: false, error: 'Erreur serveur' },
      { status: 500 }
    )
  }
}
