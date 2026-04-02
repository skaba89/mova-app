/**
 * ═══════════════════════════════════════════════════════════════════════════
 * MOVA — Redis-Compatible In-Memory Cache
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * A lightweight in-memory cache with a Redis-like API for easy migration.
 * Uses a Map with TTL-based expiration and auto-cleanup of stale entries.
 *
 * @example
 * ```ts
 * import { cache } from '@/lib/cache';
 *
 * // Store a value with a 60-second TTL
 * cache.set('user:123', { name: 'Mamadou', role: 'driver' }, 60);
 *
 * // Retrieve a value (returns null if missing or expired)
 * const user = cache.get<{ name: string; role: string }>('user:123');
 *
 * // Check existence
 * cache.has('user:123'); // true
 *
 * // Delete a specific key
 * cache.del('user:123');
 *
 * // Get all keys matching a pattern
 * cache.keys('user:*'); // ['user:123', 'user:456']
 *
 * // View cache statistics
 * console.log(cache.stats());
 * // { keys: 42, hits: 128, misses: 15, hitRate: '89.5%' }
 *
 * // Clear everything
 * cache.flush();
 * ```
 *
 * No external dependencies — pure Node.js APIs.
 */

// ─── Types ─────────────────────────────────────────────────────────────

/** A single cache entry with optional expiration */
interface CacheEntry<T = unknown> {
  /** Stored value */
  value: T;
  /** Expiration timestamp in ms (null = no expiry) */
  expires: number | null;
}

/** Cache statistics snapshot */
interface CacheStats {
  /** Total number of non-expired keys currently stored */
  keys: number;
  /** Total number of successful get() calls */
  hits: number;
  /** Total number of get() calls that returned null */
  misses: number;
  /** Hit rate as a percentage string (e.g. "89.5%") */
  hitRate: string;
}

// ─── Constants ─────────────────────────────────────────────────────────

/** Default TTL in seconds (5 minutes) */
const DEFAULT_TTL = 300;

/** Cleanup interval in milliseconds (60 seconds) */
const CLEANUP_INTERVAL_MS = 60_000;

// ─── Internal State ────────────────────────────────────────────────────

/** Internal Map storage for all cache entries */
const store = new Map<string, CacheEntry>();

/** Running total of cache hits */
let hits = 0;

/** Running total of cache misses */
let misses = 0;

/** Reference to the auto-cleanup interval timer */
let cleanupTimer: ReturnType<typeof setInterval> | null = null;

// ─── Auto-Cleanup ──────────────────────────────────────────────────────

/**
 * Starts the periodic cleanup timer if not already running.
 * Scans all entries and removes any that have expired.
 */
function ensureCleanup(): void {
  if (cleanupTimer) return;

  cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store) {
      if (entry.expires !== null && entry.expires <= now) {
        store.delete(key);
      }
    }
  }, CLEANUP_INTERVAL_MS);

  // Allow Node.js process to exit even if timer is running
  if (cleanupTimer.unref) {
    cleanupTimer.unref();
  }
}

/**
 * Manually removes all expired entries from the cache.
 */
function cleanupNow(): void {
  const now = Date.now();
  for (const [key, entry] of store) {
    if (entry.expires !== null && entry.expires <= now) {
      store.delete(key);
    }
  }
}

// ─── Cache API ─────────────────────────────────────────────────────────

/**
 * Singleton cache instance with all public methods.
 * Designed to match common Redis command patterns for future migration.
 */
export const cache = {
  /**
   * Retrieve a value from the cache by key.
   * Returns null if the key does not exist or has expired.
   *
   * @typeParam T - Expected type of the cached value
   * @param key - Cache key to look up
   * @returns The cached value cast to T, or null if missing/expired
   *
   * @example
   * ```ts
   * const user = cache.get<User>('user:123');
   * if (user) {
   *   console.log(user.name);
   * }
   * ```
   */
  get<T = unknown>(key: string): T | null {
    ensureCleanup();

    const entry = store.get(key);
    if (!entry) {
      misses++;
      return null;
    }

    // Check expiration
    if (entry.expires !== null && entry.expires <= Date.now()) {
      store.delete(key);
      misses++;
      return null;
    }

    hits++;
    return entry.value as T;
  },

  /**
   * Store a value in the cache.
   * If the key already exists, it will be overwritten.
   *
   * @param key - Cache key
   * @param value - Value to cache (any serializable type)
   * @param ttlSeconds - Time-to-live in seconds (default: 300 = 5 min). Pass 0 or undefined for no expiration.
   *
   * @example
   * ```ts
   * cache.set('session:abc', { userId: 1 }, 900); // 15-minute TTL
   * cache.set('config', defaults); // No expiration
   * ```
   */
  set(key: string, value: unknown, ttlSeconds?: number): void {
    ensureCleanup();

    const entry: CacheEntry = {
      value,
      expires: ttlSeconds && ttlSeconds > 0
        ? Date.now() + ttlSeconds * 1000
        : null,
    };

    store.set(key, entry);
  },

  /**
   * Delete a specific key from the cache.
   * No-op if the key does not exist.
   *
   * @param key - Cache key to remove
   *
   * @example
   * ```ts
   * cache.del('user:123');
   * ```
   */
  del(key: string): void {
    store.delete(key);
  },

  /**
   * Check if a non-expired key exists in the cache.
   *
   * @param key - Cache key to check
   * @returns true if the key exists and has not expired
   *
   * @example
   * ```ts
   * if (cache.has('rate:user:123')) {
   *   console.log('Rate limit entry found');
   * }
   * ```
   */
  has(key: string): boolean {
    ensureCleanup();

    const entry = store.get(key);
    if (!entry) return false;

    if (entry.expires !== null && entry.expires <= Date.now()) {
      store.delete(key);
      return false;
    }

    return true;
  },

  /**
   * Remove all entries from the cache.
   * Does NOT reset hit/miss statistics.
   *
   * @example
   * ```ts
   * cache.clear();
   * ```
   */
  clear(): void {
    store.clear();
  },

  /**
   * Alias for clear(). Matches the Redis FLUSHDB command pattern.
   *
   * @example
   * ```ts
   * cache.flush();
   * ```
   */
  flush(): void {
    store.clear();
  },

  /**
   * Get all cache keys, optionally filtered by a simple glob pattern.
   * Expired entries are cleaned up before returning keys.
   *
   * Supports a single `*` wildcard that matches any substring.
   * For example, `user:*` matches `user:123`, `user:abc`, etc.
   *
   * @param pattern - Optional glob pattern with `*` wildcard. If omitted, returns all keys.
   * @returns Array of matching, non-expired cache keys
   *
   * @example
   * ```ts
   * cache.keys();              // All keys: ['user:1', 'user:2', 'session:abc']
   * cache.keys('user:*');      // ['user:1', 'user:2']
   * cache.keys('session:*');   // ['session:abc']
   * ```
   */
  keys(pattern?: string): string[] {
    cleanupNow();

    if (!pattern) {
      return Array.from(store.keys());
    }

    // Convert glob pattern to RegExp (only supports * wildcard)
    const regexStr = pattern
      .replace(/[.+^${}()|[\]\\]/g, '\\$&') // Escape special regex chars
      .replace(/\*/g, '.*');                 // Convert * to .*

    const regex = new RegExp(`^${regexStr}$`);
    return Array.from(store.keys()).filter((key) => regex.test(key));
  },

  /**
   * Get cache performance statistics.
   * Includes counts of stored keys, hits, misses, and the computed hit rate.
   *
   * @returns Stats object with key counts and hit rate
   *
   * @example
   * ```ts
   * const stats = cache.stats();
   * console.log(`Hit rate: ${stats.hitRate}, Keys: ${stats.keys}`);
   * ```
   */
  stats(): CacheStats {
    cleanupNow();

    const total = hits + misses;
    const hitRate = total === 0 ? '0.0%' : `${((hits / total) * 100).toFixed(1)}%`;

    return {
      keys: store.size,
      hits,
      misses,
      hitRate,
    };
  },

  /**
   * Reset all statistics (hits, misses) and clear the cache.
   * Useful for testing or periodic maintenance.
   *
   * @example
   * ```ts
   * cache.resetStats();
   * ```
   */
  resetStats(): void {
    hits = 0;
    misses = 0;
    store.clear();
  },
};

// ─── Type Exports ──────────────────────────────────────────────────────

export type { CacheEntry, CacheStats };
