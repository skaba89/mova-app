import { PrismaClient, type WalletTransaction } from '@prisma/client'

// Re-export du type WalletTransaction pour commodité
export type { WalletTransaction }

// ─── Configuration ─────────────────────────────────────────────────────

/** Taille du pool de connexions (configurable via DB_POOL_SIZE, défaut: 10) */
const DB_POOL_SIZE = parseInt(process.env.DB_POOL_SIZE ?? '10', 10) || 10;

/** Timeout du pool en secondes (configurable via DB_POOL_TIMEOUT, défaut: 30) */
const DB_POOL_TIMEOUT = parseInt(process.env.DB_POOL_TIMEOUT ?? '30', 10) || 30;

/** Active les logs de requêtes uniquement en développement */
const ENABLE_QUERY_LOG = process.env.NODE_ENV !== 'production';

// ─── Client Prisma ─────────────────────────────────────────────────────

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Construction de l'URL avec paramètres de pool
function buildDatasourceUrl(baseUrl?: string): string | undefined {
  const url = baseUrl ?? process.env.DATABASE_URL;
  if (!url) return undefined;

  if (process.env.NODE_ENV === 'production') {
    // Ajout des paramètres de pool à l'URL en production
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}connection_limit=${DB_POOL_SIZE}&pool_timeout=${DB_POOL_TIMEOUT}`;
  }

  return url;
}

export const db =
  globalForPrisma.prisma ??
  (process.env.NODE_ENV === 'production'
    ? new PrismaClient({
        log: ENABLE_QUERY_LOG ? ['query'] : [],
        datasourceUrl: buildDatasourceUrl(),
      })
    : new PrismaClient({
        log: ENABLE_QUERY_LOG ? ['query'] : [],
        datasources: {
          db: {
            url: process.env.DATABASE_URL,
          },
        },
      }))

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db

// ─── Health Check ──────────────────────────────────────────────────────

/**
 * Vérifie que la connexion à la base de données est fonctionnelle.
 * Exécute une requête simple `SELECT 1` pour valider la connexion.
 *
 * @returns `true` si la connexion est OK, `false` sinon
 *
 * @example
 * ```ts
 * import { healthCheck } from '@/lib/db';
 *
 * const isHealthy = await healthCheck();
 * if (!isHealthy) {
 *   console.error('Base de données indisponible');
 * }
 * ```
 */
export async function healthCheck(): Promise<boolean> {
  try {
    await db.$queryRaw`SELECT 1`
    return true
  } catch (error) {
    console.error('[MOVA DB] Erreur de santé de la base de données:', error)
    return false
  }
}
