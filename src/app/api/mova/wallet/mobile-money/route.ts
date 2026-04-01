import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import {
  initiatePayment,
  checkPaymentStatus,
  PROVIDER_INFO,
  formatGNF,
  type MobileMoneyProvider,
} from '@/lib/mobile-money'

export const runtime = 'nodejs'

// ─── Zod Schema ───────────────────────────────────────────────────────

const initiatePaymentSchema = z.object({
  userId: z.string().min(1, "L'ID utilisateur est requis"),
  amount: z.number().positive('Le montant doit être supérieur à 0'),
  provider: z.enum(['orange_money', 'mtn_momo'], {
    message: "Le fournisseur doit être 'orange_money' ou 'mtn_momo'",
  }),
  phone: z.string().min(8, 'Numéro de téléphone invalide'),
  currency: z.string().default('GNF'),
})

// ─── POST /api/mova/wallet/mobile-money — Initiate Payment ──────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = initiatePaymentSchema.safeParse(body)

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Données invalides'
      return NextResponse.json(
        { success: false, error: firstError },
        { status: 400 }
      )
    }

    const { userId, amount, provider, phone, currency } = parsed.data

    // Initiate payment
    const result = await initiatePayment(
      provider as MobileMoneyProvider,
      phone,
      amount,
      currency,
      userId
    )

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
          transactionId: result.transactionId,
          status: result.status,
        },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      transactionId: result.transactionId,
      status: result.status,
      message: result.message,
      provider: PROVIDER_INFO[provider as MobileMoneyProvider].name,
      amount: formatGNF(amount),
      currency,
      // Demo info
      demoNote: 'Mode démo: le paiement sera automatiquement complété dans quelques secondes.',
    })
  } catch (error: unknown) {
    console.error('Mobile Money error:', error)
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    return NextResponse.json(
      { success: false, error: `Erreur de serveur: ${message}` },
      { status: 500 }
    )
  }
}

// ─── GET /api/mova/wallet/mobile-money/status?transactionId=xxx ─────

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const transactionId = searchParams.get('transactionId')

    if (!transactionId) {
      return NextResponse.json(
        { success: false, error: "Le paramètre 'transactionId' est requis." },
        { status: 400 }
      )
    }

    const result = await checkPaymentStatus(transactionId)

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error, transactionId },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      transactionId: result.transactionId,
      status: result.status,
      amount: result.amount ? formatGNF(result.amount) : undefined,
      currency: result.currency,
      completedAt: result.completedAt,
    })
  } catch (error: unknown) {
    console.error('Mobile Money status error:', error)
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    return NextResponse.json(
      { success: false, error: `Erreur de serveur: ${message}` },
      { status: 500 }
    )
  }
}
