import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { verifyOTP, isValidPhone, normalizePhone, type OtpPurpose } from '@/lib/otp'

export const runtime = 'nodejs'

// ─── Zod Schema ───────────────────────────────────────────────────────

const otpVerifySchema = z.object({
  phone: z.string().min(1, 'Le numéro de téléphone est requis'),
  code: z.string().min(6, 'Le code doit contenir 6 chiffres').max(6, 'Le code doit contenir 6 chiffres'),
  purpose: z.enum(['register', 'login', 'reset'], {
    message: "Le but doit être 'register', 'login' ou 'reset'",
  }),
})

// ─── POST /api/mova/auth/otp/verify — Verify OTP ────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = otpVerifySchema.safeParse(body)

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Données invalides'
      return NextResponse.json(
        { success: false, error: firstError },
        { status: 400 }
      )
    }

    const { phone: rawPhone, code, purpose } = parsed.data
    const phone = normalizePhone(rawPhone)

    // Validate phone format
    if (!isValidPhone(phone)) {
      return NextResponse.json(
        { success: false, error: 'Format de numéro de téléphone invalide.' },
        { status: 400 }
      )
    }

    // Verify OTP
    const result = verifyOTP(phone, code, purpose as OtpPurpose)

    if (result.verified) {
      return NextResponse.json({
        success: true,
        verified: true,
        message: 'Numéro vérifié avec succès.',
      })
    }

    return NextResponse.json(
      { success: false, verified: false, error: result.reason },
      { status: 400 }
    )
  } catch (error: unknown) {
    console.error('OTP verify error:', error)
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    return NextResponse.json(
      { success: false, error: `Erreur de serveur: ${message}` },
      { status: 500 }
    )
  }
}
