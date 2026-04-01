/**
 * Mobile Money Integration Library for MOVA
 * Supports Orange Money and MTN Mobile Money (West Africa)
 * DEMO mode simulates successful payments
 */

export type MobileMoneyProvider = 'orange_money' | 'mtn_momo'
export type PaymentStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled'

export interface MobileMoneyPayment {
  transactionId: string
  provider: MobileMoneyProvider
  phone: string
  amount: number
  currency: string
  status: PaymentStatus
  createdAt: Date
  completedAt?: Date
  errorMessage?: string
  reference?: string
}

export interface InitiatePaymentResult {
  success: boolean
  transactionId: string
  status: PaymentStatus
  message?: string
  error?: string
}

export interface PaymentStatusResult {
  success: boolean
  transactionId: string
  status: PaymentStatus
  amount?: number
  currency?: string
  completedAt?: string
  error?: string
}

// In-memory transaction store (demo mode)
const transactions = new Map<string, MobileMoneyPayment>()

// Provider display info
export const PROVIDER_INFO: Record<MobileMoneyProvider, { name: string; logo: string; color: string; prefix: string }> = {
  orange_money: {
    name: 'Orange Money',
    logo: '🍊',
    color: '#FF6600',
    prefix: '+224 62',
  },
  mtn_momo: {
    name: 'MTN Mobile Money',
    logo: '📱',
    color: '#FFCC00',
    prefix: '+224 63',
  },
}

/**
 * Generate a unique transaction ID
 */
export function generateTransactionId(provider: MobileMoneyProvider): string {
  const prefix = provider === 'orange_money' ? 'OM' : 'MM'
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = Math.random().toString(36).substring(2, 6).toUpperCase()
  return `MOVA-${prefix}-${timestamp}-${random}`
}

/**
 * Validate mobile money phone number
 */
export function validateMobileMoneyPhone(phone: string, provider: MobileMoneyProvider): { valid: boolean; error?: string } {
  const cleaned = phone.replace(/[\s\-()]/g, '')

  if (!cleaned) {
    return { valid: false, error: 'Le numéro de téléphone est requis.' }
  }

  // Check length (minimum 8 digits)
  const digits = cleaned.replace(/\D/g, '')
  if (digits.length < 8) {
    return { valid: false, error: 'Le numéro de téléphone est trop court.' }
  }

  // Provider-specific prefix hints (informational, not blocking)
  void provider
  void PROVIDER_INFO

  return { valid: true }
}

/**
 * Validate payment amount
 */
export function validateAmount(amount: number): { valid: boolean; error?: string } {
  if (typeof amount !== 'number' || isNaN(amount)) {
    return { valid: false, error: 'Le montant doit être un nombre.' }
  }

  if (amount <= 0) {
    return { valid: false, error: 'Le montant doit être supérieur à 0.' }
  }

  // Minimum 100 GNF (approx. $0.01 USD)
  if (amount < 100) {
    return { valid: false, error: 'Le montant minimum est de 100 GNF.' }
  }

  // Maximum 5,000,000 GNF per transaction
  if (amount > 5_000_000) {
    return { valid: false, error: 'Le montant maximum par transaction est de 5 000 000 GNF.' }
  }

  return { valid: true }
}

/**
 * Initiate a Mobile Money payment (DEMO mode)
 *
 * In production, this would call:
 * - Orange Money API (OTP-based push payment)
 * - MTN MoMo API (collection/disbursement)
 *
 * @param provider - orange_money or mtn_momo
 * @param phone - Phone number associated with the mobile money account
 * @param amount - Amount in GNF
 * @param currency - Currency code (default: GNF)
 * @param userId - Optional user ID for tracking
 */
export async function initiatePayment(
  provider: MobileMoneyProvider,
  phone: string,
  amount: number,
  currency: string = 'GNF',
  userId?: string
): Promise<InitiatePaymentResult> {
  // Validate phone
  const phoneValidation = validateMobileMoneyPhone(phone, provider)
  if (!phoneValidation.valid) {
    return {
      success: false,
      transactionId: '',
      status: 'failed',
      error: phoneValidation.error,
    }
  }

  // Validate amount
  const amountValidation = validateAmount(amount)
  if (!amountValidation.valid) {
    return {
      success: false,
      transactionId: '',
      status: 'failed',
      error: amountValidation.error,
    }
  }

  // Generate transaction
  const transactionId = generateTransactionId(provider)
  const reference = `TXN-${Date.now()}`

  const payment: MobileMoneyPayment = {
    transactionId,
    provider,
    phone,
    amount,
    currency,
    status: 'pending',
    createdAt: new Date(),
    reference,
  }

  // Store in memory
  transactions.set(transactionId, payment)

  console.log(`[MobileMoney] ${provider}: Initiating ${amount} ${currency} to ${phone} (txn: ${transactionId})`)

  // DEMO MODE: Simulate payment processing
  // In production: call Orange Money / MTN MoMo API
  setTimeout(() => {
    const storedPayment = transactions.get(transactionId)
    if (storedPayment && storedPayment.status === 'pending') {
      storedPayment.status = 'processing'
      console.log(`[MobileMoney] ${transactionId}: Processing...`)

      // Simulate completion after another 1.5 seconds
      setTimeout(() => {
        const p = transactions.get(transactionId)
        if (p && p.status === 'processing') {
          // 95% success rate in demo
          const success = Math.random() < 0.95
          p.status = success ? 'completed' : 'failed'
          p.completedAt = new Date()
          if (!success) {
            p.errorMessage = 'Solde insuffisant. Veuillez vérifier votre compte Mobile Money.'
          }
          console.log(`[MobileMoney] ${transactionId}: ${p.status}`)
        }
      }, 1500)
    }
  }, 2000)

  return {
    success: true,
    transactionId,
    status: 'pending',
    message: `Paiement ${PROVIDER_INFO[provider].name} initié. Veuillez confirmer sur votre téléphone.`,
  }
}

/**
 * Check the status of a Mobile Money payment
 *
 * @param transactionId - The transaction ID returned by initiatePayment
 */
export async function checkPaymentStatus(transactionId: string): Promise<PaymentStatusResult> {
  const payment = transactions.get(transactionId)

  if (!payment) {
    return {
      success: false,
      transactionId,
      status: 'failed',
      error: 'Transaction introuvable.',
    }
  }

  return {
    success: true,
    transactionId: payment.transactionId,
    status: payment.status,
    amount: payment.amount,
    currency: payment.currency,
    completedAt: payment.completedAt?.toISOString(),
  }
}

/**
 * Get all transactions for a user (demo/admin)
 */
export function getUserTransactions(userId?: string): MobileMoneyPayment[] {
  // In demo mode, return all transactions
  // In production, filter by userId from database
  return Array.from(transactions.values()).sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
  )
}

/**
 * Format amount in GNF with proper locale
 */
export function formatGNF(amount: number): string {
  return new Intl.NumberFormat('fr-GN').format(amount) + ' GNF'
}
