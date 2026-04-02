import { NextRequest, NextResponse } from 'next/server'
import { verifyOTP, normalizePhone, isValidPhone } from '@/lib/otp'
import { z } from 'zod/v4'

export const runtime = 'nodejs'

const otpVerifySchema = z.object({
  phone: z.string().min(1, 'Numéro de telephone requis'),
  code: z.string().length(6, 'Le code doit contenir 6 chiffres'),
  purpose: z.enum(['login', 'register', 'reset', 'verify']).default('login'),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { phone, code, purpose } = otpVerifySchema.parse(body)

    const normalized = normalizePhone(phone)

    if (!isValidPhone(normalized)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Format de numéro invalide',
        },
        { status: 400 }
      )
    }

    const result = verifyOTP(normalized, code, purpose)

    if (!result.verified) {
      return NextResponse.json(
        {
          success: false,
          error: result.reason,
          attemptsRemaining: result.attemptsRemaining,
        },
        { status: 400 }
      )
    }

    return NextResponse.json({
      success: true,
      data: {
        message: 'Code vérifié avec succès',
        phone: normalized,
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
    console.error('OTP verify error:', message)
    return NextResponse.json(
      { success: false, error: 'Erreur lors de la vérification du code' },
      { status: 500 }
    )
  }
}
