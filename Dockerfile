# ── Build Stage ──
FROM oven/bun:1 AS base
WORKDIR /app

# Install dependencies
FROM base AS deps
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Generate Prisma client
FROM deps AS prisma
COPY prisma ./prisma/
RUN bunx prisma generate

# Build Next.js app
FROM prisma AS builder
COPY . .
ENV DATABASE_URL="postgresql://mova:mova_prod_password_2025@mova-db:5432/mova_db?schema=public"
ENV NEXT_TELEMETRY_DISABLED=1
RUN bun run build
# Copy static assets and public for standalone
RUN cp -r .next/static .next/standalone/.next/ && cp -r public .next/standalone/

# ── Production Stage ──
FROM node:20-slim

# Create non-root user
RUN groupadd --system --gid 1001 nodejs && \
    useradd --system --uid 1001 --gid nodejs --no-create-home nextjs

WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

# Copy standalone output
COPY --from=builder /app/.next/standalone ./
# Copy static assets
COPY --from=builder /app/.next/standalone/.next ./.next
# Copy public directory
COPY --from=builder /app/.next/standalone/public ./public

# Copy Prisma schema, seed, and entrypoint
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/bun.lock ./bun.lock

# Create entrypoint inline (avoids CRLF issues from Windows clone)
RUN printf '#!/bin/sh\nset -e\necho "=== MOVA Entrypoint ==="\n\n# Wait for PostgreSQL\necho "[entrypoint] Waiting for PostgreSQL..."\nuntil node -e "const { Client } = require(\"pg\"); const c = new Client(process.env.DATABASE_URL); c.connect().then(() => { c.end(); process.exit(0); }).catch(() => process.exit(1));" 2>/dev/null; do\n  echo "[entrypoint] PostgreSQL not ready, retrying in 2s..."\n  sleep 2\ndone\necho "[entrypoint] PostgreSQL is ready!"\n\n# Sync schema\necho "[entrypoint] Syncing database schema..."\nnpx prisma db push --skip-generate --accept-data-loss 2>/dev/null || npx prisma db push --skip-generate\necho "[entrypoint] Schema synced!"\n\n# Seed database\necho "[entrypoint] Seeding database..."\nnpx tsx /app/prisma/seed.ts 2>/dev/null || echo "[entrypoint] Seed skipped (may already exist)"\necho "[entrypoint] Database ready!"\n\n# Start the app\nexport PORT=3000\nexport HOSTNAME="0.0.0.0"\necho "[entrypoint] Starting MOVA on port 3000..."\nexec node server.js\n' > /app/entrypoint.sh

# Install prisma CLI and tsx for db push + seed
RUN npm install -g prisma tsx

# Ensure proper permissions
RUN chmod +x /app/entrypoint.sh && chown -R nextjs:nodejs /app

# Switch to non-root user
USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/mova/health || exit 1

ENTRYPOINT ["/app/entrypoint.sh"]
