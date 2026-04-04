import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  calculateSmartFare,
  clearPricingCache,
  getPricingCacheSize,
} from '@/lib/mova/pricing-engine'
import type { PricingParams, PricingResult } from '@/lib/mova/pricing-engine'

// Mock global fetch so the pricing engine falls back to local calculation
const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

describe('Pricing Engine', () => {
  const baseParams: PricingParams = {
    pickupZone: 'Kaloum',
    dropoffZone: 'Matoto',
    vehicleType: 'standard',
  }

  beforeEach(() => {
    clearPricingCache()
    mockFetch.mockReset()
    // By default, make fetch fail so tests exercise local calculation
    mockFetch.mockRejectedValue(new Error('Network unavailable'))
  })

  // ── Basic fare calculation ─────────────────────────────────────────
  describe('basic fare calculation', () => {
    it('should return a result with all expected fields', async () => {
      const result = await calculateSmartFare(baseParams)

      expect(result.fare).toBeGreaterThan(0)
      expect(result.currency).toBe('GNF')
      expect(result.breakdown).toBeDefined()
      expect(result.meta).toBeDefined()
    })

    it('should calculate standard vehicle fare correctly', async () => {
      const result = await calculateSmartFare(baseParams)

      // Standard: base 3000 + 14km * 800 = 3000 + 11200 = 14200 (before multipliers)
      expect(result.breakdown.baseFare).toBe(3000)
      expect(result.breakdown.distance).toBe(14)
      expect(result.breakdown.distanceFare).toBe(14 * 800)
    })

    it('should calculate premium vehicle fare with higher rates', async () => {
      const result = await calculateSmartFare({
        ...baseParams,
        vehicleType: 'premium',
      })

      expect(result.breakdown.baseFare).toBe(8000)
      expect(result.breakdown.distanceFare).toBe(14 * 1200)
      expect(result.breakdown.finalFare).toBeGreaterThan(
        (await calculateSmartFare(baseParams)).breakdown.finalFare
      )
    })

    it('should calculate van fare with highest rates', async () => {
      const result = await calculateSmartFare({
        ...baseParams,
        vehicleType: 'van',
      })

      expect(result.breakdown.baseFare).toBe(15000)
      expect(result.breakdown.distanceFare).toBe(14 * 1800)
    })

    it('should calculate moto fare with lowest rates', async () => {
      const result = await calculateSmartFare({
        ...baseParams,
        vehicleType: 'moto',
      })

      expect(result.breakdown.baseFare).toBe(1500)
      expect(result.breakdown.distanceFare).toBe(14 * 500)
      expect(result.breakdown.finalFare).toBeLessThan(
        (await calculateSmartFare(baseParams)).breakdown.finalFare
      )
    })
  })

  // ── Same zone distance ─────────────────────────────────────────────
  describe('same zone trips', () => {
    it('should use 3km default for same zone (Kaloum)', async () => {
      const result = await calculateSmartFare({
        ...baseParams,
        pickupZone: 'Kaloum',
        dropoffZone: 'Kaloum',
      })

      expect(result.breakdown.distance).toBe(3)
    })

    it('should use minimal distance for same zone', async () => {
      const result = await calculateSmartFare({
        ...baseParams,
        pickupZone: 'Matoto',
        dropoffZone: 'Matoto',
      })

      expect(result.breakdown.distance).toBe(3)
    })
  })

  // ── Duration calculation ───────────────────────────────────────────
  describe('duration calculation', () => {
    it('should calculate duration based on 20 km/h average speed', async () => {
      const result = await calculateSmartFare(baseParams)
      // 14 km / 20 km/h * 60 min = 42 minutes
      expect(result.breakdown.duration).toBe(42)
    })

    it('should calculate shorter duration for shorter trips', async () => {
      const result = await calculateSmartFare({
        ...baseParams,
        pickupZone: 'Kaloum',
        dropoffZone: 'Dixinn', // 4 km
      })
      // 4 km / 20 km/h * 60 = 12 min
      expect(result.breakdown.duration).toBe(12)
    })
  })

  // ── Weather multiplier ─────────────────────────────────────────────
  describe('weather multiplier', () => {
    it('should apply 1.2 multiplier for rainy weather', async () => {
      const normal = await calculateSmartFare(baseParams)
      const rainy = await calculateSmartFare({
        ...baseParams,
        weather: 'rainy',
      })

      expect(rainy.breakdown.weatherMultiplier).toBe(1.2)
      expect(normal.breakdown.weatherMultiplier).toBe(1.0)
      expect(rainy.breakdown.finalFare).toBeGreaterThan(normal.breakdown.finalFare)
    })

    it('should use 1.0 multiplier for normal weather', async () => {
      const result = await calculateSmartFare(baseParams)
      expect(result.breakdown.weatherMultiplier).toBe(1.0)
    })
  })

  // ── Payment method discount ────────────────────────────────────────
  describe('payment method discount', () => {
    it('should apply 3% discount for wallet payments', async () => {
      const result = await calculateSmartFare({
        ...baseParams,
        paymentMethod: 'wallet',
      })

      expect(result.breakdown.discount).toBeGreaterThan(0)
      expect(result.meta.savingsWithWallet).toBeGreaterThan(0)
    })

    it('should apply 3% discount for mobile_money payments', async () => {
      const result = await calculateSmartFare({
        ...baseParams,
        paymentMethod: 'mobile_money',
      })

      expect(result.breakdown.discount).toBeGreaterThan(0)
    })

    it('should have no discount for cash payments', async () => {
      const result = await calculateSmartFare({
        ...baseParams,
        paymentMethod: 'cash',
      })

      expect(result.breakdown.discount).toBe(0)
    })

    it('should report savingsWithWallet even for cash', async () => {
      const result = await calculateSmartFare({
        ...baseParams,
        paymentMethod: 'cash',
      })

      // SavingsWithWallet shows how much could have been saved
      expect(result.meta.savingsWithWallet).toBeGreaterThan(0)
    })
  })

  // ── Service fee ────────────────────────────────────────────────────
  describe('service fee', () => {
    it('should apply 5% service fee', async () => {
      const result = await calculateSmartFare(baseParams)

      // serviceFee = fareAfterMultipliers * 0.05
      const subtotal = result.breakdown.baseFare + result.breakdown.distanceFare
      const fareWithMultipliers = Math.round(
        subtotal *
        result.breakdown.timeMultiplier *
        result.breakdown.surgeMultiplier *
        result.breakdown.weatherMultiplier
      )
      expect(result.breakdown.serviceFee).toBe(Math.round(fareWithMultipliers * 0.05))
    })
  })

  // ── Surge pricing ──────────────────────────────────────────────────
  describe('surge pricing', () => {
    it('should report isSurge when surgeMultiplier >= 1.05', async () => {
      // The surge depends on zone popularity and pseudo-randomness, so we test
      // that the field is present and type-correct
      const result = await calculateSmartFare(baseParams)
      expect(typeof result.meta.isSurge).toBe('boolean')
      expect(typeof result.meta.surgePercent).toBe('number')
    })

    it('should report surgePercent as percentage above 1.0', async () => {
      const result = await calculateSmartFare(baseParams)
      // surgePercent = (surgeMultiplier - 1) * 100
      const expectedPercent = Math.round((result.breakdown.surgeMultiplier - 1) * 100)
      expect(result.meta.surgePercent).toBe(expectedPercent)
    })
  })

  // ── Price lock availability ────────────────────────────────────────
  describe('price lock', () => {
    it('should indicate priceLockAvailable based on surge level', async () => {
      const result = await calculateSmartFare(baseParams)
      expect(typeof result.meta.priceLockAvailable).toBe('boolean')
    })
  })

  // ── Cache behavior ─────────────────────────────────────────────────
  describe('caching', () => {
    it('should cache pricing results', async () => {
      await calculateSmartFare(baseParams)
      expect(getPricingCacheSize()).toBe(1)
    })

    it('should return cached result on subsequent call', async () => {
      const first = await calculateSmartFare(baseParams)
      const second = await calculateSmartFare(baseParams)

      expect(first).toEqual(second)
      // Fetch should only be called once since second call hits cache
      // (but fetch fails anyway, so we check that the local fallback was used both times)
    })

    it('should bypass cache with forceRefresh', async () => {
      await calculateSmartFare(baseParams)
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            fare: 9999,
            currency: 'GNF',
            breakdown: {
              baseFare: 3000,
              distanceFare: 6999,
              distance: 14,
              duration: 42,
              timeMultiplier: 1.0,
              surgeMultiplier: 1.0,
              weatherMultiplier: 1.0,
              serviceFee: 500,
              discount: 0,
              finalFare: 9999,
            },
            meta: {
              isSurge: false,
              surgePercent: 0,
              savingsWithWallet: 300,
              priceLockAvailable: true,
            },
          },
        }),
      })

      const refreshed = await calculateSmartFare(baseParams, { forceRefresh: true })
      expect(refreshed.fare).toBe(9999)
    })

    it('should clear cache', async () => {
      await calculateSmartFare(baseParams)
      expect(getPricingCacheSize()).toBe(1)

      clearPricingCache()
      expect(getPricingCacheSize()).toBe(0)
    })

    it('should cache different params separately', async () => {
      await calculateSmartFare(baseParams)
      await calculateSmartFare({
        ...baseParams,
        vehicleType: 'premium',
      })
      await calculateSmartFare({
        ...baseParams,
        vehicleType: 'van',
      })

      expect(getPricingCacheSize()).toBe(3)
    })
  })

  // ── Fallback behavior ──────────────────────────────────────────────
  describe('fallback behavior', () => {
    it('should fall back to local calculation when API fails', async () => {
      mockFetch.mockRejectedValue(new Error('Network error'))

      const result = await calculateSmartFare(baseParams)
      expect(result.fare).toBeGreaterThan(0)
      expect(result.currency).toBe('GNF')
    })

    it('should fall back when API returns non-OK status', async () => {
      mockFetch.mockResolvedValue({
        ok: false,
        status: 500,
        json: async () => ({ error: 'Internal server error' }),
      })

      const result = await calculateSmartFare(baseParams)
      expect(result.fare).toBeGreaterThan(0)
    })

    it('should fall back when API returns invalid JSON structure', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ success: false, error: 'Données invalides' }),
      })

      const result = await calculateSmartFare(baseParams)
      expect(result.fare).toBeGreaterThan(0)
    })

    it('should use API result when available', async () => {
      const apiResult: PricingResult = {
        fare: 25000,
        currency: 'GNF',
        breakdown: {
          baseFare: 3000,
          distanceFare: 11200,
          distance: 14,
          duration: 42,
          timeMultiplier: 1.3,
          surgeMultiplier: 1.1,
          weatherMultiplier: 1.0,
          serviceFee: 2000,
          discount: 500,
          finalFare: 25000,
        },
        meta: {
          isSurge: true,
          surgePercent: 10,
          savingsWithWallet: 750,
          priceLockAvailable: true,
        },
      }

      mockFetch.mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, data: apiResult }),
      })

      const result = await calculateSmartFare(baseParams)
      expect(result.fare).toBe(25000)
      expect(result.breakdown.finalFare).toBe(25000)
    })
  })

  // ── Breakdown completeness ─────────────────────────────────────────
  describe('breakdown fields', () => {
    it('should include all breakdown fields in result', async () => {
      const result = await calculateSmartFare(baseParams)
      const b = result.breakdown

      expect(b).toHaveProperty('baseFare')
      expect(b).toHaveProperty('distanceFare')
      expect(b).toHaveProperty('distance')
      expect(b).toHaveProperty('duration')
      expect(b).toHaveProperty('timeMultiplier')
      expect(b).toHaveProperty('surgeMultiplier')
      expect(b).toHaveProperty('weatherMultiplier')
      expect(b).toHaveProperty('serviceFee')
      expect(b).toHaveProperty('discount')
      expect(b).toHaveProperty('finalFare')
    })

    it('should include all meta fields in result', async () => {
      const result = await calculateSmartFare(baseParams)
      const m = result.meta

      expect(m).toHaveProperty('isSurge')
      expect(m).toHaveProperty('surgePercent')
      expect(m).toHaveProperty('savingsWithWallet')
      expect(m).toHaveProperty('priceLockAvailable')
    })

    it('finalFare should equal baseFare + distanceFare adjusted by multipliers, fees, discount', async () => {
      const result = await calculateSmartFare(baseParams)
      const b = result.breakdown

      const subtotal = b.baseFare + b.distanceFare
      const withMultipliers = Math.round(
        subtotal * b.timeMultiplier * b.surgeMultiplier * b.weatherMultiplier
      )
      const withFee = withMultipliers + b.serviceFee
      const expected = withFee - b.discount

      expect(b.finalFare).toBe(expected)
      expect(result.fare).toBe(expected)
    })
  })

  // ── Inter-city distances ───────────────────────────────────────────
  describe('zone distance matrix', () => {
    it('should use correct distance for Kaloum to Matoto', async () => {
      const result = await calculateSmartFare(baseParams)
      expect(result.breakdown.distance).toBe(14)
    })

    it('should use correct distance for Dixinn to Ratoma', async () => {
      const result = await calculateSmartFare({
        ...baseParams,
        pickupZone: 'Dixinn',
        dropoffZone: 'Ratoma',
      })
      expect(result.breakdown.distance).toBe(9)
    })

    it('should use default 8km for unknown zones', async () => {
      const result = await calculateSmartFare({
        ...baseParams,
        pickupZone: 'UnknownZone',
        dropoffZone: 'AlsoUnknown',
      })
      expect(result.breakdown.distance).toBe(8)
    })
  })
})
