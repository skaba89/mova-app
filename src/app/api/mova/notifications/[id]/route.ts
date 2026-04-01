export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// PATCH /api/mova/notifications/[id] — Mark as read or archived
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = request.headers.get('x-user-id')

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 })
    }

    const { id } = await params
    const body = await request.json()
    const { status } = body

    if (!status || !['read', 'archived'].includes(status)) {
      return NextResponse.json(
        { success: false, error: 'Le statut doit être "read" ou "archived"' },
        { status: 400 }
      )
    }

    const existing = await db.notification.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Notification introuvable' },
        { status: 404 }
      )
    }

    // Check ownership — notification must belong to the authenticated user
    if (existing.userId !== userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 403 })
    }

    const notification = await db.notification.update({
      where: { id },
      data: { status },
    })

    return NextResponse.json({ success: true, data: notification })
  } catch (error) {
    console.error('Error updating notification:', error)
    return NextResponse.json(
      { success: false, error: 'Erreur lors de la mise à jour de la notification' },
      { status: 500 }
    )
  }
}

// DELETE /api/mova/notifications/[id] — Delete a notification
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const userId = request.headers.get('x-user-id')

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 })
    }

    const { id } = await params

    const existing = await db.notification.findUnique({ where: { id } })
    if (!existing) {
      return NextResponse.json(
        { success: false, error: 'Notification introuvable' },
        { status: 404 }
      )
    }

    // Check ownership — notification must belong to the authenticated user
    if (existing.userId !== userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 403 })
    }

    await db.notification.delete({ where: { id } })

    return NextResponse.json({
      success: true,
      message: 'Notification supprimée',
    })
  } catch (error) {
    console.error('Error deleting notification:', error)
    return NextResponse.json(
      { success: false, error: 'Erreur lors de la suppression de la notification' },
      { status: 500 }
    )
  }
}
