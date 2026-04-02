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
ENV DATABASE_URL="file:/app/db/custom.db"
ENV NEXT_TELEMETRY_DISABLED=1
RUN bun run build
# Copy static assets and public for standalone
RUN cp -r .next/static .next/standalone/.next/ && cp -r public .next/standalone/

# ── Production Stage ──
FROM oven/bun:1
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
COPY --from=builder /app/entrypoint.sh ./entrypoint.sh
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/bun.lock ./bun.lock

# Install all deps needed for prisma push + tsx seed (include devDeps for tsx)
RUN bun install --frozen-lockfile

# Create db directory
RUN mkdir -p /app/db
RUN chmod +x /app/entrypoint.sh

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD wget -qO- http://localhost:3000/ || exit 1

ENTRYPOINT ["/app/entrypoint.sh"]
