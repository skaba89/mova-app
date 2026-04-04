import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
  getRateLimitStatusForIp,
  isRateLimited,
  rateLimitMiddleware,
  loginRateLimiter,
} from '@/lib/rate-limit'

function createMockRequest(headers: Record<string, string> = {}): Request {
  return {
    headers: new Headers(headers),
  } as Request
}

describe('Rate Limiter', () => {
  beforeEach(() => {
    vi.useRealTimers()
  })

  // ── Under-limit requests pass ──────────────────────────────────────
  describe('under-limit requests', () => {
    it('should allow requests under the limit', () => {
      const status = getRateLimitStatusForIp('192.168.1.1', { maxRequests: 3 })
      expect(status.limited).toBe(false)
      expect(status.remaining).toBe(2)
    })

    it('should track remaining correctly across requests', () => {
      const opts = { maxRequests: 5 }

      const s1 = getRateLimitStatusForIp('10.0.0.1', opts)
      expect(s1.remaining).toBe(4)

      const s2 = getRateLimitStatusForIp('10.0.0.1', opts)
      expect(s2.remaining).toBe(3)

      const s3 = getRateLimitStatusForIp('10.0.0.1', opts)
      expect(s3.remaining).toBe(2)
    })

    it('should not limit at exactly maxRequests', () => {
      const opts = { maxRequests: 3 }
      getRateLimitStatusForIp('exact', opts)   // count=1
      getRateLimitStatusForIp('exact', opts)   // count=2
      const s3 = getRateLimitStatusForIp('exact', opts) // count=3

      expect(s3.limited).toBe(false)
      expect(s3.remaining).toBe(0)
    })

    it('should allow different IPs independently', () => {
      const opts = { maxRequests: 2 }

      getRateLimitStatusForIp('ip-a', opts)
      getRateLimitStatusForIp('ip-a', opts)

      const statusB = getRateLimitStatusForIp('ip-b', opts)
      expect(statusB.limited).toBe(false)
      expect(statusB.remaining).toBe(1)
    })
  })

  // ── Over-limit returns 429 ─────────────────────────────────────────
  describe('over-limit returns 429', () => {
    it('should return limited=true when exceeding maxRequests', () => {
      const opts = { maxRequests: 2 }
      getRateLimitStatusForIp('over', opts)   // count=1
      getRateLimitStatusForIp('over', opts)   // count=2
      const s3 = getRateLimitStatusForIp('over', opts) // count=3 > 2

      expect(s3.limited).toBe(true)
      expect(s3.remaining).toBe(0)
    })

    it('isRateLimited should return true when over limit', () => {
      const opts = { maxRequests: 1 }
      getRateLimitStatusForIp('check', opts)
      expect(isRateLimited('check', opts)).toBe(true)
    })

    it('isRateLimited should return false when under limit', () => {
      expect(isRateLimited('fresh', { maxRequests: 10 })).toBe(false)
    })

    it('rateLimitMiddleware should return Response on 429', () => {
      const request = createMockRequest({ 'x-forwarded-for': '1.2.3.4' })
      const opts = { maxRequests: 1 }

      // First request: pass
      const pass = rateLimitMiddleware(request, opts)
      expect(pass).toBeNull()

      // Second request: limited
      const blocked = rateLimitMiddleware(request, opts)
      expect(blocked).not.toBeNull()
      expect(blocked!.status).toBe(429)
    })

    it('rateLimitMiddleware should return null when under limit', () => {
      const request = createMockRequest({ 'x-forwarded-for': '5.6.7.8' })
      const result = rateLimitMiddleware(request, { maxRequests: 10 })
      expect(result).toBeNull()
    })
  })

  // ── Retry-After header ─────────────────────────────────────────────
  describe('Retry-After header', () => {
    it('should include Retry-After header in 429 response', () => {
      const request = createMockRequest({ 'x-real-ip': 'retry-test' })
      const opts = { maxRequests: 1, windowMs: 60_000 }

      rateLimitMiddleware(request, opts)
      const response = rateLimitMiddleware(request, opts)

      expect(response).not.toBeNull()
      const retryAfter = response!.headers.get('Retry-After')
      expect(retryAfter).not.toBeNull()
      const retrySeconds = parseInt(retryAfter!, 10)
      expect(retrySeconds).toBeGreaterThan(0)
      expect(retrySeconds).toBeLessThanOrEqual(60)
    })
  })

  // ── X-RateLimit-Remaining header ───────────────────────────────────
  describe('X-RateLimit-Remaining header', () => {
    it('should include X-RateLimit-Remaining header in 429 response', () => {
      const request = createMockRequest({ 'x-forwarded-for': 'remain-test' })

      rateLimitMiddleware(request, { maxRequests: 1 })
      const response = rateLimitMiddleware(request, { maxRequests: 1 })

      expect(response).not.toBeNull()
      expect(response!.headers.get('X-RateLimit-Remaining')).toBe('0')
    })

    it('should include X-RateLimit-Reset header', () => {
      const request = createMockRequest({ 'x-forwarded-for': 'reset-test' })

      rateLimitMiddleware(request, { maxRequests: 1 })
      const response = rateLimitMiddleware(request, { maxRequests: 1 })

      expect(response).not.toBeNull()
      const resetTime = response!.headers.get('X-RateLimit-Reset')
      expect(resetTime).not.toBeNull()
      expect(parseInt(resetTime!, 10)).toBeGreaterThan(Date.now())
    })
  })

  // ── IP extraction from headers ─────────────────────────────────────
  describe('IP extraction from headers', () => {
    it('should extract IP from x-forwarded-for header', () => {
      const request = createMockRequest({
        'x-forwarded-for': '10.0.0.1, 192.168.1.1',
      })

      const opts = { maxRequests: 1, identifier: undefined as unknown as string }
      rateLimitMiddleware(request, opts)

      // The first IP (10.0.0.1) should be used
      const response = rateLimitMiddleware(request, opts)
      expect(response).not.toBeNull()
      expect(response!.status).toBe(429)
    })

    it('should fallback to x-real-ip when no x-forwarded-for', () => {
      const request = createMockRequest({ 'x-real-ip': '172.16.0.1' })

      const opts = { maxRequests: 1 }
      rateLimitMiddleware(request, opts)
      const response = rateLimitMiddleware(request, opts)

      expect(response).not.toBeNull()
      expect(response!.status).toBe(429)
    })

    it('should fallback to unknown when no IP headers present', () => {
      const request = createMockRequest()

      const opts = { maxRequests: 1 }
      rateLimitMiddleware(request, opts)
      const response = rateLimitMiddleware(request, opts)

      expect(response).not.toBeNull()
      expect(response!.status).toBe(429)
    })

    it('should use custom identifier when provided', () => {
      const request = createMockRequest()

      const opts = { maxRequests: 1, identifier: 'custom:id:123' }
      rateLimitMiddleware(request, opts)
      const response = rateLimitMiddleware(request, opts)

      expect(response).not.toBeNull()
      expect(response!.status).toBe(429)
    })
  })

  // ── Cleanup of expired entries ─────────────────────────────────────
  describe('cleanup of expired entries', () => {
    it('should reset after window expires', () => {
      vi.useFakeTimers()
      const opts = { maxRequests: 1, windowMs: 5000 }

      getRateLimitStatusForIp('cleanup-ip', opts)
      expect(isRateLimited('cleanup-ip', opts)).toBe(true)

      // Advance past window
      vi.advanceTimersByTime(6000)

      const status = getRateLimitStatusForIp('cleanup-ip', opts)
      expect(status.limited).toBe(false)
      expect(status.remaining).toBe(0) // 1 max - 1 current = 0

      vi.useRealTimers()
    })
  })

  // ── Login rate limiter ─────────────────────────────────────────────
  describe('loginRateLimiter', () => {
    it('should use stricter limits (5 per minute)', () => {
      const request = createMockRequest({ 'x-forwarded-for': 'login-user' })

      // 5 requests should be allowed
      for (let i = 0; i < 5; i++) {
        const result = loginRateLimiter(request)
        expect(result).toBeNull()
      }

      // 6th request should be blocked
      const blocked = loginRateLimiter(request)
      expect(blocked).not.toBeNull()
      expect(blocked!.status).toBe(429)
    })

    it('should include French error message in 429 body', async () => {
      const request = createMockRequest({ 'x-forwarded-for': 'french-msg' })

      // Exhaust login limit
      for (let i = 0; i < 5; i++) loginRateLimiter(request)

      const response = loginRateLimiter(request)
      expect(response).not.toBeNull()

      const body = await response!.json()
      expect(body.success).toBe(false)
      expect(body.error).toContain('Trop de requêtes')
    })
  })

  // ── Reset time tracking ────────────────────────────────────────────
  describe('reset time tracking', () => {
    it('should set resetTime on first request', () => {
      const now = Date.now()
      const status = getRateLimitStatusForIp('reset-check', { maxRequests: 10, windowMs: 60_000 })

      expect(status.resetTime).toBeGreaterThanOrEqual(now)
      expect(status.resetTime).toBeLessThanOrEqual(now + 60_000)
    })

    it('should maintain same resetTime within the same window', () => {
      const opts = { maxRequests: 10, windowMs: 60_000 }

      const s1 = getRateLimitStatusForIp('same-window', opts)
      const s2 = getRateLimitStatusForIp('same-window', opts)

      expect(s1.resetTime).toBe(s2.resetTime)
    })
  })
})
