#!/bin/sh
# MOVA Production Entrypoint
# =========================
# Handles first-run setup (DB init + seed) and starts the app.

set -e

echo "========================================"
echo "  MOVA - Super-App Mobilite Africaine"
echo "========================================"

# Ensure db directory exists
mkdir -p /app/db

# Initialize database if it doesn't exist
if [ ! -f "/app/db/custom.db" ]; then
  echo "[entrypoint] First run: initializing database..."
  DATABASE_URL="file:/app/db/custom.db" bunx prisma db push --skip-generate
  echo "[entrypoint] Seeding database with demo data..."
  DATABASE_URL="file:/app/db/custom.db" bunx tsx /app/prisma/seed.ts
  echo "[entrypoint] Database ready!"
else
  echo "[entrypoint] Database found, starting app..."
fi

# Start the Next.js server on 0.0.0.0 for Docker compatibility
echo "[entrypoint] Starting MOVA on port 3000..."
export PORT=3000
export HOSTNAME="0.0.0.0"
exec node server.js
