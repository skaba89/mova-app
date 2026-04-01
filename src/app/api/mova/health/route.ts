import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { cache } from '@/lib/cache';
import { rateLimiter } from '@/lib/rate-limit-advanced';
import { jobQueue } from '@/lib/job-queue';

export const runtime = 'nodejs';

export async function GET() {
  const startTime = Date.now();
  let dbStatus: 'up' | 'down' = 'up';
  let dbLatencyMs = 0;
  let hasAnySubsystemDown = false;

  // ── 1. Database health check ─────────────────────────────────────
  try {
    const dbStart = Date.now();
    await db.$queryRaw`SELECT 1`;
    dbLatencyMs = Date.now() - dbStart;
  } catch {
    dbStatus = 'down';
    dbLatencyMs = -1;
  }

  // ── 2. Cache stats ───────────────────────────────────────────────
  let cacheKeys = 0;
  let cacheHitRate = '0.0%';
  let cacheStatus: 'up' | 'down' = 'up';
  try {
    const cacheStats = cache.stats();
    cacheKeys = cacheStats.keys;
    cacheHitRate = cacheStats.hitRate;
  } catch {
    cacheStatus = 'down';
    hasAnySubsystemDown = true;
  }

  // ── 3. Rate limiter stats ────────────────────────────────────────
  let totalChecks = 0;
  let totalBlocked = 0;
  let rateLimitStatus: 'up' | 'down' = 'up';
  try {
    const rlStats = rateLimiter.getStats();
    totalChecks = rlStats.totalChecks;
    totalBlocked = rlStats.totalBlocked;
  } catch {
    rateLimitStatus = 'down';
    hasAnySubsystemDown = true;
  }

  // ── 4. Job queue stats ───────────────────────────────────────────
  let pending = 0;
  let processing = 0;
  let failed = 0;
  let jobQueueStatus: 'up' | 'down' = 'up';
  try {
    const queueStats = jobQueue.getQueueStats();
    pending = queueStats.pending;
    processing = queueStats.processing;
    failed = queueStats.failed;
  } catch {
    jobQueueStatus = 'down';
    hasAnySubsystemDown = true;
  }

  // ── 5. Memory stats ──────────────────────────────────────────────
  const memUsage = process.memoryUsage();
  const usedMB = Math.round((memUsage.heapUsed / 1024 / 1024) * 100) / 100;
  const totalMB = Math.round((memUsage.heapTotal / 1024 / 1024) * 100) / 100;
  const percentage = totalMB > 0 ? Math.round((usedMB / totalMB) * 1000) / 10 : 0;

  // ── 6. Determine overall status ──────────────────────────────────
  let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
  if (dbStatus === 'down') {
    status = 'unhealthy';
  } else if (hasAnySubsystemDown) {
    status = 'degraded';
  }

  // ── 7. Build response ────────────────────────────────────────────
  const response = {
    status,
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    version: process.env.npm_package_version || '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    checks: {
      database: { status: dbStatus, latencyMs: dbLatencyMs },
      cache: { status: cacheStatus, keys: cacheKeys, hitRate: cacheHitRate },
      rateLimit: { status: rateLimitStatus, totalChecks, totalBlocked },
      jobQueue: { status: jobQueueStatus, pending, processing, failed },
      memory: { usedMB, totalMB, percentage },
    },
  };

  const httpStatus = status === 'unhealthy' ? 503 : status === 'degraded' ? 200 : 200;

  return NextResponse.json(response, {
    status: httpStatus,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
      'X-Response-Time': `${Date.now() - startTime}ms`,
    },
  });
}
