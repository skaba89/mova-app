#!/bin/bash
# MOVA - Start All Services
# This script starts the Next.js dev server and tracking service

set -e
cd /home/z/my-project

echo "=== Démarrage des services MOVA ==="

# Clean any corrupted Turbopack caches
echo "[1/2] Nettoyage des caches..."
rm -rf .next node_modules/.cache /tmp/next-panic-*.log 2>/dev/null
mkdir -p .next

# Start tracking service on port 3004
echo "[2/2] Démarrage du service tracking (port 3004)..."
cd mini-services/tracking-service
if command -v bun &>/dev/null; then
  bun run dev > /dev/null 2>&1 &
  echo "  Tracking service démarré (PID: $!)"
else
  echo "  ERROR: bun non trouvé"
  exit 1
fi

# Return to project root
cd /home/z/my-project

# Wait for tracking service to be ready
echo "  Attente du tracking service..."
sleep 2

# Start Next.js dev server
echo "  Démarrage du serveur Next.js (port 3000)..."
bun run dev > /dev/null 2>&1 &
echo "  Next.js démarré (PID: $!)"

echo ""
echo "=== Services MOVA en cours ==="
echo "  Next.js:     http://localhost:3000"
echo "  Tracking:   http://localhost:3004 (socket.io)"
echo "  BDD:         SQLite (prisma)"
echo ""
echo "En attente de la compilation..."
