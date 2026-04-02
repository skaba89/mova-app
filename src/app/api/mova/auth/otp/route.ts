import { NextRequest, NextResponse } from 'next/server'
import { generateOTP, storeOTP, isValidPhone, normalizePhone } from '@/lib/otp'
import { z } from 'zod/v4'

export const runtime = 'nodejs'

const otpRequestSchema = z.object({
  phone: z.string().min(1, 'Numero de telephone requis'),
  purpose: z.enum(['login', 'register', 'reset', 'verify']).default('login'),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { phone, purpose } = otpRequestSchema.parse(body)

    const normalized = normalizePhone(phone)

    if (!isValidPhone(normalized)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Format de numero invalide. Utilisez le format +224 XXX XXX XXX',
        },
        { status: 400 }
      )
    }

    const code = generateOTP()
    const entry = storeOTP(normalized, code, purpose)

    // In production, send via SMS provider (Orange/MTN)
    // For demo, return the code directly
    return NextResponse.json({
      success: true,
      data: {
        message: `Code OTP envoye au ${normalized}`,
        // Demo: include code in response
        code: entry.code,
        expiresIn: 300,
      },
    })
  } catch (error: unknown) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.issues[0]?.message || 'Donnees invalides' },
        { status: 400 }
      )
    }
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    console.error('OTP request error:', message)
    return NextResponse.json(
      { success: false, error: 'Erreur lors de l\'envoi du code OTP' },
      { status: 500 }
    )
  }
}
