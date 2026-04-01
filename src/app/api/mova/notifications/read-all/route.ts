export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'

// POST /api/mova/notifications/read-all — Mark all notifications as read for a user
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId } = body

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'userId est requis' },
        { status: 400 }
      )
    }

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
