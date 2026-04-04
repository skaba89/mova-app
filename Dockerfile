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
FROM oven/bun:1

# Create non-root user for security (Debian-based image)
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
COPY --from=builder /app/entrypoint.sh ./entrypoint.sh
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/bun.lock ./bun.lock

# Install all deps needed for prisma push + tsx seed (include devDeps for tsx)
RUN bun install --frozen-lockfile

RUN chmod +x /app/entrypoint.sh

# Ensure files are readable by non-root user
RUN chown -R nextjs:nodejs /app

# Switch to non-root user
USER nextjs

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD wget -qO- http://localhost:3000/api/mova/health || exit 1

ENTRYPOINT ["/app/entrypoint.sh"]
