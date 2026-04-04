#!/bin/sh
# MOVA Production Entrypoint
# =========================
# Handles first-run setup (DB init + seed) and starts the app.

set -e

echo "========================================"
echo "  MOVA - Super-App Mobilite Africaine"
echo "========================================"

# ── Wait for PostgreSQL ──
echo "[entrypoint] Waiting for PostgreSQL..."
until node -e "
  const { Client } = require('pg');
  const c = new Client(process.env.DATABASE_URL);
  c.connect()
    .then(() => { c.end(); process.exit(0); })
    .catch(() => process.exit(1));
" 2>/dev/null; do
  echo "[entrypoint] PostgreSQL not ready, retrying in 2s..."
  sleep 2
done
echo "[entrypoint] PostgreSQL is ready!"

# ── Sync database schema ──
echo "[entrypoint] Syncing database schema..."
npx prisma db push --skip-generate --accept-data-loss 2>/dev/null || \
  npx prisma db push --skip-generate
echo "[entrypoint] Schema synced!"

# ── Seed database (idempotent – may already exist) ──
echo "[entrypoint] Seeding database..."
npx tsx /app/prisma/seed.ts 2>/dev/null || echo "[entrypoint] Seed skipped (may already exist)"
echo "[entrypoint] Database ready!"

# ── Start the app ──
export PORT=3000
export HOSTNAME="0.0.0.0"
echo "[entrypoint] Starting MOVA on port 3000..."
exec node server.js
