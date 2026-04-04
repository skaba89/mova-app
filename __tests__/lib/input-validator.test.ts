import { describe, it, expect } from 'vitest'
import {
  sanitizeString,
  sanitizePhone,
  validateEmail,
  validateGNFAmount,
  validateCoordinates,
  validateOTP,
  validateVehicleType,
  validateRideStatus,
  validatePaymentMethod,
  validateZone,
  sanitizeSearchQuery,
  validateRequiredFields,
} from '@/lib/mova/input-validator'

describe('Input Validator', () => {
  // ── sanitizeString ─────────────────────────────────────────────────
  describe('sanitizeString', () => {
    it('should trim whitespace', () => {
      expect(sanitizeString('  hello  ')).toBe('hello')
    })

    it('should remove < and > to prevent XSS', () => {
      expect(sanitizeString('<script>alert("xss")</script>')).toBe(
        'scriptalert(&quot;xss&quot;)/script'
      )
    })

    it('should escape ampersands', () => {
      expect(sanitizeString('a&b')).toBe('a&amp;b')
    })

    it('should escape double quotes', () => {
      expect(sanitizeString('say "hello"')).toBe('say &quot;hello&quot;')
    })

    it('should escape single quotes', () => {
      expect(sanitizeString("it's")).toBe('it&#x27;s')
    })

    it('should truncate to 1000 characters', () => {
      const long = 'a'.repeat(1500)
      expect(sanitizeString(long).length).toBe(1000)
    })

    it('should return empty string for non-string input', () => {
      expect(sanitizeString(123)).toBe('')
      expect(sanitizeString(null)).toBe('')
      expect(sanitizeString(undefined)).toBe('')
      expect(sanitizeString({})).toBe('')
    })

    it('should handle empty string', () => {
      expect(sanitizeString('')).toBe('')
    })
  })

  // ── sanitizePhone ──────────────────────────────────────────────────
  describe('sanitizePhone', () => {
    it('should keep digits and plus sign', () => {
      expect(sanitizePhone('+224 621 00 00 00')).toBe('+224621000000')
    })

    it('should remove all non-digit/non-plus characters', () => {
      expect(sanitizePhone('(224) 621-00-00-00')).toBe('224621000000')
    })

    it('should truncate to 15 characters', () => {
      const long = '+12345678901234567890'
      expect(sanitizePhone(long).length).toBe(15)
    })

    it('should return empty string for non-string input', () => {
      expect(sanitizePhone(224621000000)).toBe('')
      expect(sanitizePhone(null)).toBe('')
    })
  })

  // ── validateEmail ──────────────────────────────────────────────────
  describe('validateEmail', () => {
    it('should accept valid email addresses', () => {
      expect(validateEmail('user@example.com')).toBe(true)
      expect(validateEmail('mamadou@mova.gn')).toBe(true)
      expect(validateEmail('test.user+tag@domain.co')).toBe(true)
    })

    it('should reject invalid email addresses', () => {
      expect(validateEmail('not-an-email')).toBe(false)
      expect(validateEmail('missing@')).toBe(false)
      expect(validateEmail('@domain.com')).toBe(false)
      expect(validateEmail('spaces in@email.com')).toBe(false)
    })

    it('should trim before validation', () => {
      expect(validateEmail('  user@mova.gn  ')).toBe(true)
    })

    it('should reject non-string input', () => {
      expect(validateEmail(123)).toBe(false)
      expect(validateEmail(null)).toBe(false)
      expect(validateEmail(undefined)).toBe(false)
    })
  })

  // ── validateGNFAmount ──────────────────────────────────────────────
  describe('validateGNFAmount', () => {
    it('should accept valid GNF amounts', () => {
      expect(validateGNFAmount(5000)).toBe(5000)
      expect(validateGNFAmount(0)).toBe(0)
      expect(validateGNFAmount(10_000_000)).toBe(10_000_000)
    })

    it('should accept string numbers and parse them', () => {
      expect(validateGNFAmount('5000')).toBe(5000)
      expect(validateGNFAmount('3000.7')).toBe(3001) // rounds
    })

    it('should reject amounts over 10 million', () => {
      expect(validateGNFAmount(10_000_001)).toBeNull()
      expect(validateGNFAmount(50_000_000)).toBeNull()
    })

    it('should reject negative amounts', () => {
      expect(validateGNFAmount(-100)).toBeNull()
    })

    it('should reject NaN and non-numeric strings', () => {
      expect(validateGNFAmount(NaN)).toBeNull()
      expect(validateGNFAmount('abc')).toBeNull()
    })

    it('should reject non-number/non-string types', () => {
      expect(validateGNFAmount(null)).toBeNull()
      expect(validateGNFAmount(undefined)).toBeNull()
      expect(validateGNFAmount(true)).toBeNull()
    })
  })

  // ── validateCoordinates ────────────────────────────────────────────
  describe('validateCoordinates', () => {
    it('should accept valid Conakry coordinates', () => {
      const result = validateCoordinates(9.5092, -13.7122)
      expect(result).not.toBeNull()
      expect(result!.lat).toBe(9.5092)
      expect(result!.lng).toBe(-13.7122)
    })

    it('should accept string coordinates', () => {
      const result = validateCoordinates('9.5', '-13.7')
      expect(result).not.toBeNull()
      expect(result!.lat).toBe(9.5)
      expect(result!.lng).toBe(-13.7)
    })

    it('should reject out-of-range latitude', () => {
      expect(validateCoordinates(91, 0)).toBeNull()
      expect(validateCoordinates(-91, 0)).toBeNull()
    })

    it('should reject out-of-range longitude', () => {
      expect(validateCoordinates(0, 181)).toBeNull()
      expect(validateCoordinates(0, -181)).toBeNull()
    })

    it('should reject NaN coordinates', () => {
      expect(validateCoordinates(NaN, 0)).toBeNull()
      expect(validateCoordinates(0, NaN)).toBeNull()
    })

    it('should reject non-numeric types', () => {
      expect(validateCoordinates('abc', 0)).toBeNull()
      expect(validateCoordinates(null, 0)).toBeNull()
    })

    it('should accept boundary values', () => {
      expect(validateCoordinates(90, 180)).not.toBeNull()
      expect(validateCoordinates(-90, -180)).not.toBeNull()
    })
  })

  // ── validateOTP ────────────────────────────────────────────────────
  describe('validateOTP', () => {
    it('should accept 4-digit OTP', () => {
      expect(validateOTP('1234')).toBe('1234')
    })

    it('should accept 6-digit OTP', () => {
      expect(validateOTP('654321')).toBe('654321')
    })

    it('should accept 5-digit OTP', () => {
      expect(validateOTP('54321')).toBe('54321')
    })

    it('should remove whitespace from OTP', () => {
      expect(validateOTP('1 2 3 4')).toBe('1234')
      expect(validateOTP('  5678  ')).toBe('5678')
    })

    it('should reject too short OTP', () => {
      expect(validateOTP('123')).toBeNull()
    })

    it('should reject too long OTP', () => {
      expect(validateOTP('1234567')).toBeNull()
    })

    it('should reject non-numeric OTP', () => {
      expect(validateOTP('abcd')).toBeNull()
      expect(validateOTP('12ab')).toBeNull()
    })

    it('should reject non-string input', () => {
      expect(validateOTP(1234)).toBeNull()
      expect(validateOTP(null)).toBeNull()
    })
  })

  // ── validateVehicleType ────────────────────────────────────────────
  describe('validateVehicleType', () => {
    it('should accept standard vehicle types', () => {
      expect(validateVehicleType('standard')).toBe('standard')
      expect(validateVehicleType('premium')).toBe('premium')
      expect(validateVehicleType('van')).toBe('van')
    })

    it('should accept case-insensitive input', () => {
      expect(validateVehicleType('STANDARD')).toBe('standard')
      expect(validateVehicleType('Premium')).toBe('premium')
      expect(validateVehicleType('VAN')).toBe('van')
    })

    it('should reject invalid vehicle types', () => {
      expect(validateVehicleType('motorcycle')).toBeNull()
      expect(validateVehicleType('truck')).toBeNull()
      expect(validateVehicleType('')).toBeNull()
    })

    it('should reject non-string input', () => {
      expect(validateVehicleType(123)).toBeNull()
      expect(validateVehicleType(null)).toBeNull()
    })
  })

  // ── validateRideStatus ─────────────────────────────────────────────
  describe('validateRideStatus', () => {
    const validStatuses = ['pending', 'accepted', 'in_progress', 'completed', 'cancelled']

    it('should accept all valid statuses', () => {
      for (const status of validStatuses) {
        expect(validateRideStatus(status)).toBe(status)
      }
    })

    it('should accept case-insensitive input', () => {
      expect(validateRideStatus('COMPLETED')).toBe('completed')
      expect(validateRideStatus('In_Progress')).toBe('in_progress')
    })

    it('should reject invalid statuses', () => {
      expect(validateRideStatus('unknown')).toBeNull()
      expect(validateRideStatus('driving')).toBeNull()
      expect(validateRideStatus('')).toBeNull()
    })

    it('should reject non-string input', () => {
      expect(validateRideStatus(123)).toBeNull()
      expect(validateRideStatus(null)).toBeNull()
    })
  })

  // ── validatePaymentMethod ──────────────────────────────────────────
  describe('validatePaymentMethod', () => {
    const validMethods = ['cash', 'mobile_money', 'card', 'wallet']

    it('should accept all valid payment methods', () => {
      for (const method of validMethods) {
        expect(validatePaymentMethod(method)).toBe(method)
      }
    })

    it('should accept case-insensitive input', () => {
      expect(validatePaymentMethod('CASH')).toBe('cash')
      expect(validatePaymentMethod('Mobile_Money')).toBe('mobile_money')
    })

    it('should reject invalid payment methods', () => {
      expect(validatePaymentMethod('crypto')).toBeNull()
      expect(validatePaymentMethod('')).toBeNull()
    })
  })

  // ── validateZone ───────────────────────────────────────────────────
  describe('validateZone', () => {
    const conakryZones = [
      'Kaloum', 'Dixinn', 'Matam', 'Ratoma', 'Matoto',
      'Gbessia', 'Tombolia', 'Lambanyi', 'Sonfonia',
      'Kagbelene', 'Dubreka', 'Maneah', 'Sanoyah',
    ]

    it('should accept all Conakry zones', () => {
      for (const zone of conakryZones) {
        expect(validateZone(zone)).toBe(zone)
      }
    })

    it('should accept case-insensitive zone names', () => {
      expect(validateZone('kaloum')).toBe('kaloum')
      expect(validateZone('MATOTO')).toBe('MATOTO')
    })

    it('should reject invalid zones', () => {
      expect(validateZone('Paris')).toBeNull()
      expect(validateZone('')).toBeNull()
      expect(validateZone('Unknown')).toBeNull()
    })

    it('should reject non-string input', () => {
      expect(validateZone(123)).toBeNull()
      expect(validateZone(null)).toBeNull()
    })
  })

  // ── sanitizeSearchQuery ────────────────────────────────────────────
  describe('sanitizeSearchQuery', () => {
    it('should trim whitespace', () => {
      expect(sanitizeSearchQuery('  mamadou  ')).toBe('mamadou')
    })

    it('should truncate to 200 characters', () => {
      const long = 'a'.repeat(300)
      expect(sanitizeSearchQuery(long).length).toBe(200)
    })

    it('should return empty string for non-string input', () => {
      expect(sanitizeSearchQuery(123)).toBe('')
      expect(sanitizeSearchQuery(null)).toBe('')
    })

    it('should NOT strip special characters (unlike sanitizeString)', () => {
      expect(sanitizeSearchQuery('test<script>')).toBe('test<script>')
    })
  })

  // ── validateRequiredFields ─────────────────────────────────────────
  describe('validateRequiredFields', () => {
    it('should return null when all required fields are present', () => {
      const body = { name: 'Mamadou', phone: '+224621000000', zone: 'Kaloum' }
      expect(validateRequiredFields(body, ['name', 'phone'])).toBeNull()
    })

    it('should return French error message for missing field', () => {
      const body = { name: 'Mamadou' }
      const result = validateRequiredFields(body, ['name', 'phone'])
      expect(result).toContain('phone')
      expect(result).toContain('requis')
    })

    it('should treat null values as missing', () => {
      const body = { name: null, phone: '123' }
      const result = validateRequiredFields(body, ['name'])
      expect(result).toContain('name')
    })

    it('should treat undefined values as missing', () => {
      const body = { name: undefined }
      const result = validateRequiredFields(body, ['name'])
      expect(result).toContain('name')
    })

    it('should treat empty string as missing', () => {
      const body = { name: '' }
      const result = validateRequiredFields(body, ['name'])
      expect(result).toContain('name')
    })

    it('should return null for empty fields list', () => {
      expect(validateRequiredFields({}, [])).toBeNull()
    })
  })
})
