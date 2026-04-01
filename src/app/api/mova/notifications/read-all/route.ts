export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST /api/mova/notifications/read-all — Mark all notifications as read for a user
export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id')

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 })
    }

    // Use userId from headers — mark all own notifications as read
    const result = await db.notification.updateMany({
      where: {
        userId,
        status: 'unread',
      },
      data: {
        status: 'read',
      },
    })

    return NextResponse.json({
      success: true,
      message: `${result.count} notification(s) marquée(s) comme lue(s)`,
      data: { updatedCount: result.count },
    })
  } catch (error) {
    console.error('Error marking all notifications as read:', error)
    return NextResponse.json(
      { success: false, error: 'Erreur lors du marquage des notifications' },
      { status: 500 }
    )
  }
}
