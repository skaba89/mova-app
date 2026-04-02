#!/bin/bash
cd /home/z/my-project
rm -rf .next node_modules/.cache /tmp/next-panic-*.log 2>/dev/null
mkdir -p .next
cd mini-services/tracking-service && bun run dev > /dev/null 2>&1 &
sleep 2
cd /home/z/my-project && bun run dev > /dev/null 2>&1 &
sleep 45
echo "=== MOVA Services ==="
curl -s -o /dev/null -w "%{http_code}" --max-time 5 http://localhost:3000/ 2>/dev/null || echo "Starting..."
