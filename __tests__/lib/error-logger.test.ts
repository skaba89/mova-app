import { describe, it, expect, beforeEach } from 'vitest'
import { errorLogger } from '@/lib/error-logger'

describe('Error Logger', () => {
  beforeEach(() => {
    errorLogger.clear()
  })

  // ── logError ───────────────────────────────────────────────────────
  describe('logError', () => {
    it('should return a unique error ID', () => {
      const id1 = errorLogger.logError(new Error('Test error 1'))
      const id2 = errorLogger.logError(new Error('Test error 2'))

      expect(id1).toBeTruthy()
      expect(typeof id1).toBe('string')
      expect(id1).not.toBe(id2)
    })

    it('should store the error in the errors list', () => {
      errorLogger.logError(new Error('Payment failed'))

      const errors = errorLogger.getErrors()
      expect(errors).toHaveLength(1)
      expect(errors[0].message).toBe('Payment failed')
      expect(errors[0].level).toBe('error')
    })

    it('should handle string errors', () => {
      const id = errorLogger.logError('Something went wrong')
      expect(id).toBeTruthy()

      const errors = errorLogger.getErrors()
      expect(errors[0].message).toBe('Something went wrong')
    })

    it('should handle non-Error objects', () => {
      errorLogger.logError(42)
      const errors = errorLogger.getErrors()
      expect(errors[0].message).toBe('42')
    })

    it('should capture stack trace from Error instances', () => {
      const err = new Error('With stack')
      errorLogger.logError(err)

      const errors = errorLogger.getErrors()
      expect(errors[0].stack).toBeTruthy()
      expect(errors[0].stack).toContain('With stack')
    })

    it('should not have stack trace for non-Error inputs', () => {
      errorLogger.logError('no stack')
      const errors = errorLogger.getErrors()
      expect(errors[0].stack).toBeUndefined()
    })

    it('should store error with context', () => {
      const id = errorLogger.logError(new Error('API Error'), {
        path: '/api/mova/rides',
        method: 'POST',
        userId: 'user:42',
      })

      const errors = errorLogger.getErrors()
      expect(errors[0].path).toBe('/api/mova/rides')
      expect(errors[0].method).toBe('POST')
      expect(errors[0].userId).toBe('user:42')
    })
  })

  // ── logWarning ─────────────────────────────────────────────────────
  describe('logWarning', () => {
    it('should store warning entries', () => {
      errorLogger.logWarning('Rate limit approaching')

      const warnings = errorLogger.getWarnings()
      expect(warnings).toHaveLength(1)
      expect(warnings[0].message).toBe('Rate limit approaching')
      expect(warnings[0].level).toBe('warning')
    })

    it('should include context in warning', () => {
      errorLogger.logWarning('Low balance', {
        userId: 'user:5',
        path: '/api/mova/wallet',
      })

      const warnings = errorLogger.getWarnings()
      expect(warnings[0].userId).toBe('user:5')
      expect(warnings[0].path).toBe('/api/mova/wallet')
    })

    it('should store extra context fields', () => {
      errorLogger.logWarning('Unusual activity', {
        extraField: 'value123',
        count: 5,
      })

      const warnings = errorLogger.getWarnings()
      expect(warnings[0].context?.extraField).toBe('value123')
      expect(warnings[0].context?.count).toBe(5)
    })
  })

  // ── logInfo ────────────────────────────────────────────────────────
  describe('logInfo', () => {
    it('should store info entries', () => {
      errorLogger.logInfo('User logged in')

      const info = errorLogger.getInfo()
      expect(info).toHaveLength(1)
      expect(info[0].message).toBe('User logged in')
      expect(info[0].level).toBe('info')
    })

    it('should include context in info entries', () => {
      errorLogger.logInfo('Ride completed', {
        path: '/api/mova/rides/123',
        method: 'PATCH',
        userId: 'user:99',
      })

      const info = errorLogger.getInfo()
      expect(info[0].path).toBe('/api/mova/rides/123')
      expect(info[0].method).toBe('PATCH')
      expect(info[0].userId).toBe('user:99')
    })

    it('should store info without context', () => {
      errorLogger.logInfo('Server started')
      const info = errorLogger.getInfo()
      expect(info[0].context).toBeUndefined()
    })
  })

  // ── getErrors ──────────────────────────────────────────────────────
  describe('getErrors', () => {
    it('should return only error-level entries', () => {
      errorLogger.logError(new Error('err1'))
      errorLogger.logWarning('warn1')
      errorLogger.logInfo('info1')
      errorLogger.logError(new Error('err2'))

      const errors = errorLogger.getErrors()
      expect(errors).toHaveLength(2)
      expect(errors.every((e) => e.level === 'error')).toBe(true)
    })

    it('should respect the limit parameter', () => {
      for (let i = 0; i < 10; i++) {
        errorLogger.logError(new Error(`Error ${i}`))
      }

      const first3 = errorLogger.getErrors(3)
      expect(first3).toHaveLength(3)
    })

    it('should sort newest first', async () => {
      errorLogger.logError(new Error('first'))
      // Small delay to ensure different timestamps
      await new Promise((r) => setTimeout(r, 2))
      errorLogger.logError(new Error('second'))
      await new Promise((r) => setTimeout(r, 2))
      errorLogger.logError(new Error('third'))

      const errors = errorLogger.getErrors()
      expect(errors[0].message).toBe('third')
      expect(errors[1].message).toBe('second')
      expect(errors[2].message).toBe('first')
    })

    it('should return empty array when no errors', () => {
      expect(errorLogger.getErrors()).toEqual([])
    })
  })

  // ── getStats ───────────────────────────────────────────────────────
  describe('getStats', () => {
    it('should count errors, warnings, and info separately', () => {
      errorLogger.logError(new Error('e1'))
      errorLogger.logError(new Error('e2'))
      errorLogger.logWarning('w1')
      errorLogger.logInfo('i1')
      errorLogger.logInfo('i2')
      errorLogger.logInfo('i3')

      const stats = errorLogger.getStats()
      expect(stats.errors).toBe(2)
      expect(stats.warnings).toBe(1)
      expect(stats.info).toBe(3)
    })

    it('should report lastError timestamp', () => {
      errorLogger.logError(new Error('first'))
      errorLogger.logError(new Error('latest'))

      const stats = errorLogger.getStats()
      expect(stats.lastError).toBeTruthy()

      const errors = errorLogger.getErrors()
      expect(stats.lastError).toBe(errors[0].timestamp)
    })

    it('should return null lastError when no errors', () => {
      const stats = errorLogger.getStats()
      expect(stats.lastError).toBeNull()
    })

    it('should return zero counts when empty', () => {
      const stats = errorLogger.getStats()
      expect(stats.errors).toBe(0)
      expect(stats.warnings).toBe(0)
      expect(stats.info).toBe(0)
    })
  })

  // ── FIFO eviction ──────────────────────────────────────────────────
  describe('FIFO eviction', () => {
    it('should evict oldest entries when exceeding max entries', () => {
      // The logger has a MAX_ENTRIES of 1000, so we add more than that
      // by writing to internal entries. However, since we can't directly
      // access internal state, we test the behavior through the API.
      // The eviction logic removes oldest entries first when at max capacity.
      // We'll add a large number of entries and verify the count is bounded.

      for (let i = 0; i < 1100; i++) {
        errorLogger.logInfo(`Entry ${i}`)
      }

      const info = errorLogger.getInfo()
      // Should not exceed max entries by much
      expect(info.length).toBeLessThanOrEqual(1000)
    })

    it('should keep newest entries after eviction', async () => {
      for (let i = 0; i < 1100; i++) {
        errorLogger.logError(new Error(`Eviction error ${i}`))
        // Tiny delay to ensure unique timestamps for stable sort
        if (i >= 1095) await new Promise((r) => setTimeout(r, 1))
      }

      const errors = errorLogger.getErrors(5)
      expect(errors.length).toBeGreaterThan(0)
      // The last logged error should be the most recent one
      const lastError = errorLogger.getErrors(1)
      expect(lastError[0].message).toContain('Eviction error 1099')
    })
  })

  // ── Context capture ────────────────────────────────────────────────
  describe('context capture', () => {
    it('should capture path, method, userId from context', () => {
      errorLogger.logError(new Error('ctx'), {
        path: '/api/mova/fare',
        method: 'GET',
        userId: 'user:77',
      })

      const errors = errorLogger.getErrors()
      expect(errors[0].path).toBe('/api/mova/fare')
      expect(errors[0].method).toBe('GET')
      expect(errors[0].userId).toBe('user:77')
    })

    it('should handle undefined context gracefully', () => {
      const id = errorLogger.logError(new Error('no context'))
      expect(id).toBeTruthy()

      const errors = errorLogger.getErrors()
      expect(errors[0].path).toBeUndefined()
      expect(errors[0].method).toBeUndefined()
      expect(errors[0].userId).toBeUndefined()
      expect(errors[0].context).toBeUndefined()
    })

    it('should separate known fields from extra context', () => {
      errorLogger.logWarning('mixed context', {
        path: '/api/test',
        customField: 'custom-value',
        count: 42,
      })

      const warnings = errorLogger.getWarnings()
      expect(warnings[0].path).toBe('/api/test')
      expect(warnings[0].context?.customField).toBe('custom-value')
      expect(warnings[0].context?.count).toBe(42)
    })

    it('should include timestamp in all entries', () => {
      const before = new Date().toISOString()
      errorLogger.logInfo('timestamped')
      const after = new Date().toISOString()

      const info = errorLogger.getInfo()
      expect(info[0].timestamp).toBeTruthy()
      expect(info[0].timestamp >= before).toBe(true)
      expect(info[0].timestamp <= after).toBe(true)
    })
  })

  // ── clear ──────────────────────────────────────────────────────────
  describe('clear', () => {
    it('should remove all entries', () => {
      errorLogger.logError(new Error('e'))
      errorLogger.logWarning('w')
      errorLogger.logInfo('i')

      errorLogger.clear()

      expect(errorLogger.getErrors()).toEqual([])
      expect(errorLogger.getWarnings()).toEqual([])
      expect(errorLogger.getInfo()).toEqual([])
    })

    it('should reset stats after clear', () => {
      errorLogger.logError(new Error('e'))
      errorLogger.clear()

      const stats = errorLogger.getStats()
      expect(stats.errors).toBe(0)
      expect(stats.lastError).toBeNull()
    })
  })

  // ── getByLevel ─────────────────────────────────────────────────────
  describe('getByLevel', () => {
    it('should filter by level', () => {
      errorLogger.logError(new Error('e'))
      errorLogger.logWarning('w')
      errorLogger.logInfo('i')

      expect(errorLogger.getByLevel('error')).toHaveLength(1)
      expect(errorLogger.getByLevel('warning')).toHaveLength(1)
      expect(errorLogger.getByLevel('info')).toHaveLength(1)
    })

    it('should respect limit parameter', () => {
      for (let i = 0; i < 10; i++) {
        errorLogger.logInfo(`info ${i}`)
      }

      const result = errorLogger.getByLevel('info', 3)
      expect(result).toHaveLength(3)
    })
  })
})
