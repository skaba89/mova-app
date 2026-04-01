/**
 * OTP Utility Library for MOVA
 * In-memory OTP store for demo mode with Africa's Talking / Twilio hooks for production
 */

type OtpPurpose = 'register' | 'login' | 'reset'

interface OtpEntry {
  phone: string
  code: string
  purpose: OtpPurpose
  expiresAt: Date
  verified: boolean
  attempts: number
}

// In-memory OTP store (demo mode — use Redis/DB in production)
const otpStore = new Map<string, OtpEntry>()

const MAX_ATTEMPTS = 5
const DEFAULT_EXPIRY_MINUTES = 5
const DEMO_CODE = '000000'

/**
 * Generate a random 6-digit OTP code
 */
export function generateOTP(): string {
  // 20% chance to return the demo code for easy testing
  if (Math.random() < 0.2) return DEMO_CODE
  const min = 100000
  const max = 999999
  return String(Math.floor(Math.random() * (max - min + 1)) + min)
}

/**
 * Create a unique key for the OTP store
 */
function otpKey(phone: string, purpose: OtpPurpose): string {
  return `${phone}:${purpose}`
}

/**
 * Store an OTP for a phone number and purpose
 */
export function storeOTP(
  phone: string,
  code: string,
  purpose: OtpPurpose,
  expiresInMinutes: number = DEFAULT_EXPIRY_MINUTES
): OtpEntry {
  const key = otpKey(phone, purpose)
  const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000)

  const entry: OtpEntry = {
    phone,
    code,
    purpose,
    expiresAt,
    verified: false,
    attempts: 0,
  }

  otpStore.set(key, entry)

  // In production, send SMS via Africa's Talking / Twilio here
  console.log(`[OTP] Code for ${phone} (${purpose}): ${code}`)

  return entry
}

/**
 * Verify an OTP code for a phone number and purpose
 * Returns: { verified: boolean, reason?: string }
 */
export function verifyOTP(
  phone: string,
  code: string,
  purpose: OtpPurpose
): { verified: boolean; reason?: string } {
  const key = otpKey(phone, purpose)
  const entry = otpStore.get(key)

  // No OTP found for this phone/purpose
  if (!entry) {
    return { verified: false, reason: 'Aucun code envoyé pour ce numéro. Veuillez demander un nouveau code.' }
  }

  // Already verified
  if (entry.verified) {
    return { verified: false, reason: 'Ce code a déjà été utilisé. Veuillez demander un nouveau code.' }
  }

  // Too many attempts
  if (entry.attempts >= MAX_ATTEMPTS) {
    otpStore.delete(key)
    return { verified: false, reason: 'Trop de tentatives. Veuillez demander un nouveau code.' }
  }

  // Check expiry
  if (new Date() > entry.expiresAt) {
    otpStore.delete(key)
    return { verified: false, reason: 'Le code a expiré. Veuillez demander un nouveau code.' }
  }

  // Check demo code
  if (code === DEMO_CODE) {
    entry.verified = true
    otpStore.set(key, entry)
    return { verified: true }
  }

  // Increment attempt counter
  entry.attempts += 1
  otpStore.set(key, entry)

  // Check code match
  if (entry.code !== code) {
    const remaining = MAX_ATTEMPTS - entry.attempts
    return {
      verified: false,
      reason: `Code invalide. ${remaining > 0 ? `${remaining} tentative${remaining > 1 ? 's' : ''} restante${remaining > 1 ? 's' : ''}.` : 'Trop de tentatives.'}`,
    }
  }

  // Success
  entry.verified = true
  otpStore.set(key, entry)
  return { verified: true }
}

/**
 * Get the stored OTP entry (for admin/debug purposes)
 */
export function getOTPEntry(phone: string, purpose: OtpPurpose): OtpEntry | undefined {
  return otpStore.get(otpKey(phone, purpose))
}

/**
 * Delete an OTP entry (cleanup after use)
 */
export function deleteOTP(phone: string, purpose: OtpPurpose): boolean {
  return otpStore.delete(otpKey(phone, purpose))
}

/**
 * Validate phone number format for West African numbers
 * Accepts: +224XXXXXXXX (Guinea), +225XXXXXXXX (Côte d'Ivoire), +233XXXXXXXX (Ghana), +221XXXXXXXX (Senegal)
 * Also accepts: 6XXXXXXXX, 7XXXXXXXX (local format)
 */
export function isValidPhone(phone: string): boolean {
  const cleaned = phone.replace(/\s/g, '')

  // International format: country code + number
  if (/^\+[0-9]{10,15}$/.test(cleaned)) return true

  // Local format: 8-15 digits starting with 6 or 7
  if (/^[67][0-9]{7,14}$/.test(cleaned)) return true

  // Generic: 8-15 digits
  if (/^[0-9]{8,15}$/.test(cleaned)) return true

  return false
}

/**
 * Normalize phone number to international format
 */
export function normalizePhone(phone: string): string {
  const cleaned = phone.replace(/[\s\-()]/g, '')

  // Already international
  if (cleaned.startsWith('+')) return cleaned

  // Default to Guinea country code
  if (cleaned.startsWith('224')) return `+${cleaned}`

  // Local format — add Guinea country code
  if (/^[67]/.test(cleaned)) return `+224${cleaned}`

  return `+${cleaned}`
}

export type { OtpPurpose, OtpEntry }
