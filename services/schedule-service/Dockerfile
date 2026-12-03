FROM node:24-bookworm-slim AS builder
WORKDIR /workspace
RUN apt-get update -y \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

COPY services/schedule-service/package*.json ./
RUN npm ci --no-audit --no-fund \
    && npm cache clean --force

COPY prisma ./prisma
COPY services/schedule-service ./services/schedule-service
RUN SERVICE=schedule SCHEDULE_MIGRATE_URL=postgresql://migrator:build@localhost:5432/build npx --no-install prisma generate --config prisma/prisma.config.ts
RUN npm --prefix services/schedule-service run build
RUN npm prune --omit=dev --no-audit --no-fund

FROM node:24-bookworm-slim AS runner
WORKDIR /app
RUN apt-get update -y \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production
COPY --from=builder /workspace/node_modules ./node_modules
COPY --from=builder /workspace/services/schedule-service/package.json ./package.json
COPY --from=builder /workspace/services/schedule-service/dist ./dist
EXPOSE 3002
CMD ["node", "dist/main.js"]
