#!/bin/sh
# MOVA Production Entrypoint
# =========================
# Handles first-run setup (DB init + seed) and starts the app.

set -e

echo "========================================"
echo "  MOVA - Super-App Mobilite Africaine"
echo "========================================"

# Wait for PostgreSQL to be ready
echo "[entrypoint] Waiting for PostgreSQL..."
until DATABASE_URL="$DATABASE_URL" bunx prisma db execute --stdin <<EOF 2>/dev/null
SELECT 1;
EOF
do
  echo "[entrypoint] PostgreSQL is not ready yet. Retrying in 2s..."
  sleep 2
done
echo "[entrypoint] PostgreSQL is ready!"

# Initialize database schema if needed (push creates/updates tables)
echo "[entrypoint] Syncing database schema..."
DATABASE_URL="$DATABASE_URL" bunx prisma db push --skip-generate --accept-data-loss 2>/dev/null || \
DATABASE_URL="$DATABASE_URL" bunx prisma db push --skip-generate
echo "[entrypoint] Schema synced!"

# Seed database (seed script handles idempotency via truncate)
echo "[entrypoint] Seeding database with demo data..."
DATABASE_URL="$DATABASE_URL" bunx tsx /app/prisma/seed.ts
echo "[entrypoint] Database ready!"

# Start the Next.js server on 0.0.0.0 for Docker compatibility
echo "[entrypoint] Starting MOVA on port 3000..."
export PORT=3000
export HOSTNAME="0.0.0.0"
exec node server.js
