export const runtime = 'nodejs'

import { NextRequest, NextResponse } from 'next/server'
import { validateBody, pushSubscriptionSchema } from '@/lib/validations'

// ─── In-memory subscription store (demo mode) ────────────────────────────
// In production, this would be stored in a database (e.g. PostgreSQL).
// Map<userId, PushSubscription>
const pushSubscriptions = new Map<string, {
  endpoint: string
  keys: { p256dh: string; auth: string }
  expirationTime: number | null
  subscribedAt: string
}>()

// POST /api/mova/notifications/subscribe — Save push notification subscription
export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id')

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 })
    }

    const body = await request.json()
    const validation = validateBody(pushSubscriptionSchema, body)

    if (!validation.success) {
      return NextResponse.json({ success: false, error: validation.error }, { status: 400 })
    }

    const { endpoint, keys, expirationTime } = validation.data

    // Store or update the subscription for this user
    pushSubscriptions.set(userId, {
      endpoint,
      keys,
      expirationTime: expirationTime ?? null,
      subscribedAt: new Date().toISOString(),
    })

    console.log(`[Push] Subscription saved for user ${userId}`)

    return NextResponse.json({
      success: true,
      message: 'Abonnement aux notifications push enregistré',
      data: {
        userId,
        endpoint,
        subscribedAt: new Date().toISOString(),
      },
    })
  } catch (error) {
    console.error('Error saving push subscription:', error)
    return NextResponse.json(
      { success: false, error: "Erreur lors de l'enregistrement de l'abonnement" },
      { status: 500 }
    )
  }
}

// DELETE /api/mova/notifications/subscribe — Remove push subscription
export async function DELETE(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id')

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Non autorisé' }, { status: 401 })
    }

    const deleted = pushSubscriptions.delete(userId)

    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Aucun abonnement trouvé pour cet utilisateur' },
        { status: 404 }
      )
    }

    console.log(`[Push] Subscription removed for user ${userId}`)

    return NextResponse.json({
      success: true,
      message: 'Abonnement aux notifications push supprimé',
    })
  } catch (error) {
    console.error('Error removing push subscription:', error)
    return NextResponse.json(
      { success: false, error: 'Erreur lors de la suppression de l\'abonnement' },
      { status: 500 }
    )
  }
}
