import { describe, it, expect, beforeEach, vi } from 'vitest'
import { cache } from '@/lib/cache'

describe('In-Memory Cache', () => {
  beforeEach(async () => {
    await cache.resetStats()
  })

  // ── Basic set and get ──────────────────────────────────────────────
  describe('set and get', () => {
    it('should store and retrieve a string value', async () => {
      await cache.set('greeting', 'Bonjour MOVA')
      expect(await cache.get<string>('greeting')).toBe('Bonjour MOVA')
    })

    it('should store and retrieve an object value', async () => {
      const user = { id: 1, name: 'Mamadou', role: 'driver', zone: 'Kaloum' }
      await cache.set('user:1', user)
      expect(await cache.get<typeof user>('user:1')).toEqual(user)
    })

    it('should return null for a non-existent key', async () => {
      expect(await cache.get('nonexistent')).toBeNull()
    })

    it('should overwrite an existing key', async () => {
      await cache.set('config', 'old')
      await cache.set('config', 'new')
      expect(await cache.get('config')).toBe('new')
    })

    it('should store and retrieve numeric values', async () => {
      await cache.set('fare', 5000)
      expect(await cache.get<number>('fare')).toBe(5000)
    })

    it('should store and retrieve boolean values', async () => {
      await cache.set('active', true)
      expect(await cache.get<boolean>('active')).toBe(true)
    })

    it('should store and retrieve array values', async () => {
      const zones = ['Kaloum', 'Dixinn', 'Matam', 'Ratoma', 'Matoto']
      await cache.set('zones', zones)
      expect(await cache.get<string[]>('zones')).toEqual(zones)
    })

    it('should store and retrieve null value', async () => {
      await cache.set('nullable', null)
      // null stored via JSON.stringify becomes "null", deserialize returns null
      expect(await cache.get('nullable')).toBeNull()
    })
  })

  // ── TTL expiration ─────────────────────────────────────────────────
  describe('TTL expiration', () => {
    it('should expire entries after the TTL', async () => {
      vi.useFakeTimers()
      await cache.set('temp', 'expires-soon', 2)

      expect(await cache.get('temp')).toBe('expires-soon')

      // Advance past TTL
      vi.advanceTimersByTime(3000)
      expect(await cache.get('temp')).toBeNull()

      vi.useRealTimers()
    })

    it('should persist entries with no TTL', async () => {
      vi.useFakeTimers()
      await cache.set('permanent', 'stays-forever')

      vi.advanceTimersByTime(1_000_000)
      expect(await cache.get('permanent')).toBe('stays-forever')

      vi.useRealTimers()
    })

    it('should persist entries with TTL of 0', async () => {
      await cache.set('no-ttl', 'value', 0)
      expect(await cache.get('no-ttl')).toBe('value')
    })

    it('should not expire before TTL elapses', async () => {
      vi.useFakeTimers()
      await cache.set('short', 'data', 10)

      vi.advanceTimersByTime(5000)
      expect(await cache.get('short')).toBe('data')

      vi.advanceTimersByTime(5001)
      expect(await cache.get('short')).toBeNull()

      vi.useRealTimers()
    })
  })

  // ── del and has ────────────────────────────────────────────────────
  describe('del and has', () => {
    it('should delete an existing key', async () => {
      await cache.set('to-delete', 'value')
      expect(await cache.has('to-delete')).toBe(true)

      await cache.del('to-delete')
      expect(await cache.has('to-delete')).toBe(false)
      expect(await cache.get('to-delete')).toBeNull()
    })

    it('should be a no-op when deleting non-existent key', async () => {
      await expect(cache.del('ghost')).resolves.not.toThrow()
    })

    it('has() should return false for non-existent key', async () => {
      expect(await cache.has('missing')).toBe(false)
    })

    it('has() should return false for expired key', async () => {
      vi.useFakeTimers()
      await cache.set('expired', 'value', 1)
      vi.advanceTimersByTime(2000)

      expect(await cache.has('expired')).toBe(false)

      vi.useRealTimers()
    })
  })

  // ── clear and flush ────────────────────────────────────────────────
  describe('clear and flush', () => {
    it('clear() should remove all entries', async () => {
      await cache.set('a', 1)
      await cache.set('b', 2)
      await cache.set('c', 3)

      await cache.clear()

      expect(await cache.keys()).toEqual([])
      expect(await cache.get('a')).toBeNull()
      expect(await cache.get('b')).toBeNull()
    })

    it('flush() should be an alias for clear()', async () => {
      await cache.set('x', 10)
      await cache.set('y', 20)

      await cache.flush()

      expect(await cache.keys()).toEqual([])
    })

    it('clear() should NOT reset hit/miss statistics', async () => {
      await cache.set('stat-test', 'value')
      await cache.get('stat-test') // hit
      await cache.get('nonexistent') // miss

      const beforeClear = await cache.stats()
      await cache.clear()
      const afterClear = await cache.stats()

      expect(afterClear.hits).toBe(beforeClear.hits)
      expect(afterClear.misses).toBe(beforeClear.misses)
    })
  })

  // ── keys with pattern matching ─────────────────────────────────────
  describe('keys with pattern matching', () => {
    it('should return all keys when no pattern is given', async () => {
      await cache.set('user:1', 'a')
      await cache.set('user:2', 'b')
      await cache.set('session:x', 'c')

      const allKeys = await cache.keys()
      expect(allKeys).toHaveLength(3)
      expect(allKeys).toContain('user:1')
      expect(allKeys).toContain('user:2')
      expect(allKeys).toContain('session:x')
    })

    it('should filter keys with wildcard pattern', async () => {
      await cache.set('user:1', 'a')
      await cache.set('user:2', 'b')
      await cache.set('session:x', 'c')
      await cache.set('user:abc', 'd')

      const userKeys = await cache.keys('user:*')
      expect(userKeys).toHaveLength(3)
      expect(userKeys).toContain('user:1')
      expect(userKeys).toContain('user:2')
      expect(userKeys).toContain('user:abc')
    })

    it('should return empty array for non-matching pattern', async () => {
      await cache.set('user:1', 'a')
      await cache.set('session:x', 'b')

      expect(await cache.keys('zone:*')).toEqual([])
    })

    it('should not return expired keys', async () => {
      vi.useFakeTimers()
      await cache.set('fresh', 'value')
      await cache.set('stale', 'old', 1)
      vi.advanceTimersByTime(2000)

      const keys = await cache.keys()
      expect(keys).toContain('fresh')
      expect(keys).not.toContain('stale')

      vi.useRealTimers()
    })
  })

  // ── incr and decr ──────────────────────────────────────────────────
  describe('incr and decr', () => {
    it('should initialize missing key to 1 on incr', async () => {
      const val = await cache.incr('counter:new')
      expect(val).toBe(1)
    })

    it('should increment existing counter', async () => {
      await cache.set('counter:a', 5)
      expect(await cache.incr('counter:a')).toBe(6)
      expect(await cache.incr('counter:a')).toBe(7)
    })

    it('should decrement existing counter', async () => {
      await cache.set('counter:b', 5)
      expect(await cache.decr('counter:b')).toBe(4)
      expect(await cache.decr('counter:b')).toBe(3)
    })

    it('should initialize missing key to -1 on decr', async () => {
      const val = await cache.decr('counter:neg')
      expect(val).toBe(-1)
    })

    it('should handle concurrent incr/decr correctly', async () => {
      await cache.set('rate:ip', 0)
      for (let i = 0; i < 10; i++) {
        await cache.incr('rate:ip')
      }
      expect(await cache.incr('rate:ip')).toBe(11)
      for (let i = 0; i < 3; i++) {
        await cache.decr('rate:ip')
      }
      expect(await cache.get<number>('rate:ip')).toBe(8)
    })
  })

  // ── Stats tracking ─────────────────────────────────────────────────
  describe('stats tracking', () => {
    it('should track hits and misses', async () => {
      await cache.set('a', 'value')

      await cache.get('a') // hit
      await cache.get('a') // hit
      await cache.get('missing') // miss

      const stats = await cache.stats()
      expect(stats.hits).toBe(2)
      expect(stats.misses).toBe(1)
    })

    it('should compute hit rate correctly', async () => {
      await cache.set('x', 1)

      await cache.get('x') // hit
      await cache.get('no1') // miss
      await cache.get('no2') // miss

      const stats = await cache.stats()
      // 1 hit, 2 misses = 1/3 ≈ 33.3%
      expect(stats.hitRate).toBe('33.3%')
    })

    it('should show 0.0% hit rate when no operations', async () => {
      const stats = await cache.stats()
      expect(stats.hitRate).toBe('0.0%')
      expect(stats.hits).toBe(0)
      expect(stats.misses).toBe(0)
    })

    it('should show 100% hit rate when all hits', async () => {
      await cache.set('only', 'value')
      await cache.get('only')
      await cache.get('only')

      const stats = await cache.stats()
      expect(stats.hitRate).toBe('100.0%')
    })

    it('should report current key count', async () => {
      await cache.set('a', 1)
      await cache.set('b', 2)
      await cache.set('c', 3)

      const stats = await cache.stats()
      expect(stats.keys).toBe(3)
    })

    it('resetStats() should clear everything including stats', async () => {
      await cache.set('a', 1)
      await cache.get('a') // hit
      await cache.get('missing') // miss

      await cache.resetStats()

      const stats = await cache.stats()
      expect(stats.hits).toBe(0)
      expect(stats.misses).toBe(0)
      expect(stats.keys).toBe(0)
      expect(await cache.get('a')).toBeNull()
    })
  })

  // ── JSON serialization / deserialization ───────────────────────────
  describe('JSON serialization', () => {
    it('should store and retrieve JSON-parseable objects', async () => {
      const fareBreakdown = {
        baseFare: 3000,
        distanceFare: 8000,
        total: 11000,
        currency: 'GNF',
      }
      await cache.set('fare:123', fareBreakdown)

      const result = await cache.get<typeof fareBreakdown>('fare:123')
      expect(result).toEqual(fareBreakdown)
      expect(result?.currency).toBe('GNF')
    })

    it('should handle nested object structures', async () => {
      const nested = {
        driver: {
          id: 1,
          name: 'Abdoulaye',
          vehicle: { brand: 'Toyota', model: 'Corolla' },
        },
        rides: [1, 2, 3],
      }
      await cache.set('nested', nested)
      expect(await cache.get('nested')).toEqual(nested)
    })

    it('should handle Date serialization edge case', async () => {
      const data = { timestamp: Date.now(), name: 'test' }
      await cache.set('date-test', data)
      const retrieved = await cache.get<typeof data>('date-test')
      expect(retrieved?.timestamp).toBe(data.timestamp)
      expect(retrieved?.name).toBe('test')
    })

    it('should handle empty object and empty array', async () => {
      await cache.set('empty-obj', {})
      await cache.set('empty-arr', [])

      expect(await cache.get('empty-obj')).toEqual({})
      expect(await cache.get('empty-arr')).toEqual([])
    })
  })

  // ── Connection status (no Redis) ──────────────────────────────────
  describe('connection status', () => {
    it('should report not connected when REDIS_URL is not set', () => {
      expect(cache.isConnected()).toBe(false)
    })

    it('should return null for Redis instance when unavailable', () => {
      expect(cache.getRedis()).toBeNull()
    })
  })
})
