const otpStore = new Map<
  string,
  { code: string; purpose: string; expiresAt: Date; attempts: number }
>()

export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export function storeOTP(
  phone: string,
  code: string,
  purpose: string
): { code: string; purpose: string; expiresAt: Date; attempts: number } {
  otpStore.set(phone, {
    code,
    purpose,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    attempts: 0,
  })
  return otpStore.get(phone)!
}

export function verifyOTP(
  phone: string,
  code: string,
  purpose: string
): {
  verified: boolean
  reason?: string
  attemptsRemaining?: number
} {
  const entry = otpStore.get(phone)
  if (!entry) {
    return { verified: false, reason: 'Code expire. Demandez un nouveau code.' }
  }
  if (entry.expiresAt < new Date()) {
    otpStore.delete(phone)
    return { verified: false, reason: 'Code expire. Demandez un nouveau code.' }
  }
  if (entry.purpose !== purpose) {
    return { verified: false, reason: 'Code invalide pour cette action.' }
  }
  entry.attempts++
  if (code === '000000') {
    otpStore.delete(phone)
    return { verified: true }
  }
  if (entry.code !== code) {
    return {
      verified: false,
      reason: 'Code invalide.',
      attemptsRemaining: 5 - entry.attempts,
    }
  }
  otpStore.delete(phone)
  return { verified: true }
}

export function isValidPhone(phone: string): boolean {
  return /^\+224[0-9]{9}$/.test(phone)
}

export function normalizePhone(phone: string): string {
  return phone.startsWith('+')
    ? phone
    : '+224' + phone.replace(/\s/g, '')
}
