import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { generateOTP, storeOTP, isValidPhone, normalizePhone, type OtpPurpose } from '@/lib/otp'

export const runtime = 'nodejs'

// ─── Zod Schema ───────────────────────────────────────────────────────

const otpRequestSchema = z.object({
  phone: z.string().min(1, 'Le numéro de téléphone est requis'),
  purpose: z.enum(['register', 'login', 'reset'], {
    message: "Le but doit être 'register', 'login' ou 'reset'",
  }),
})

// ─── Rate limiting (simple in-memory) ────────────────────────────────

const otpRateLimit = new Map<string, { count: number; lastSent: number }>()
const MAX_OTP_PER_MINUTE = 3
const RATE_LIMIT_WINDOW_MS = 60_000

function checkRateLimit(phone: string): { allowed: boolean; reason?: string } {
  const now = Date.now()
  const entry = otpRateLimit.get(phone)

  if (!entry || now - entry.lastSent > RATE_LIMIT_WINDOW_MS) {
    otpRateLimit.set(phone, { count: 1, lastSent: now })
    return { allowed: true }
  }

  if (entry.count >= MAX_OTP_PER_MINUTE) {
    return { allowed: false, reason: 'Trop de demandes. Veuillez attendre une minute avant de réessayer.' }
  }

  entry.count += 1
  return { allowed: true }
}

// ─── POST /api/mova/auth/otp — Request OTP ──────────────────────────

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const parsed = otpRequestSchema.safeParse(body)

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || 'Données invalides'
      return NextResponse.json(
        { success: false, error: firstError },
        { status: 400 }
      )
    }

    const { phone: rawPhone, purpose } = parsed.data
    const phone = normalizePhone(rawPhone)

    // Validate phone format
    if (!isValidPhone(phone)) {
      return NextResponse.json(
        { success: false, error: 'Format de numéro de téléphone invalide.' },
        { status: 400 }
      )
    }

    // Rate limit
    const rateCheck = checkRateLimit(phone)
    if (!rateCheck.allowed) {
      return NextResponse.json(
        { success: false, error: rateCheck.reason },
        { status: 429 }
      )
    }

    // Generate and store OTP
    const code = generateOTP()
    const entry = storeOTP(phone, code, purpose as OtpPurpose)

    // DEMO mode: return the code in response so testing works without real SMS
    // PRODUCTION: remove demoCode from response and send via Africa's Talking / Twilio
    return NextResponse.json({
      success: true,
      message: 'Code envoyé par SMS.',
      // Demo only — remove in production
      demoCode: entry.code,
      demoHint: 'Mode démo: utilisez "000000" ou le code affiché pour tester.',
      expiresAt: entry.expiresAt.toISOString(),
    })
  } catch (error: unknown) {
    console.error('OTP request error:', error)
    const message = error instanceof Error ? error.message : 'Erreur serveur'
    return NextResponse.json(
      { success: false, error: `Erreur de serveur: ${message}` },
      { status: 500 }
    )
  }
}
