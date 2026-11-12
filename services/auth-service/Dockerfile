FROM node:24-bookworm-slim AS builder

ARG SERVICE_NAME=auth-service
ARG SCHEMA_NAME=auth

RUN apt-get update -y \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src/services/${SERVICE_NAME}

COPY services/${SERVICE_NAME}/package*.json ./
RUN npm ci --no-audit --no-fund \
    && npm cache clean --force

COPY prisma/schema/${SCHEMA_NAME} /usr/src/prisma/schema/${SCHEMA_NAME}

COPY services/${SERVICE_NAME}/ ./

RUN DATABASE_URL="postgresql://build:build@localhost:5432/app?schema=${SCHEMA_NAME}" \
    npx --no-install prisma generate --schema /usr/src/prisma/schema/${SCHEMA_NAME}/schema.prisma

RUN npm run build

RUN npm prune --omit=dev

FROM node:24-bookworm-slim AS runner

ARG SERVICE_NAME=auth-service

RUN apt-get update -y \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src/services/${SERVICE_NAME}

ENV NODE_ENV=production

COPY --from=builder /usr/src/services/${SERVICE_NAME}/node_modules ./node_modules
COPY --from=builder /usr/src/services/${SERVICE_NAME}/dist ./dist
COPY --from=builder /usr/src/services/${SERVICE_NAME}/package.json ./package.json

USER node

EXPOSE 3333
CMD ["node", "dist/main.js"]