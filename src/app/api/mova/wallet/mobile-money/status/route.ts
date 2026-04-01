import { NextRequest, NextResponse } from 'next/server'
import { checkPaymentStatus, formatGNF } from '@/lib/mobile-money'

export const runtime = 'nodejs'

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
