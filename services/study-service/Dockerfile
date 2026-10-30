# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS builder

ARG SERVICE_NAME
ARG SCHEMA_NAME=study

RUN apt-get update -y \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src/services/${SERVICE_NAME}

COPY services/${SERVICE_NAME}/package*.json ./
RUN  npm install

COPY prisma/schema/${SCHEMA_NAME} /usr/src/prisma/schema/${SCHEMA_NAME}

COPY services/${SERVICE_NAME}/ ./

RUN npx prisma generate

RUN rm -rf dist tsconfig.build.tsbuildinfo \
    && npm run build \
    && npm prune --omit=dev

FROM node:24-bookworm-slim AS runner

ARG SERVICE_NAME
WORKDIR /usr/src/services/${SERVICE_NAME}

ENV NODE_ENV=production

COPY --from=builder --chown=node:node /usr/src/services/${SERVICE_NAME}/node_modules ./node_modules
COPY --from=builder --chown=node:node /usr/src/services/${SERVICE_NAME}/dist ./dist
COPY --from=builder --chown=node:node /usr/src/services/${SERVICE_NAME}/package.json ./package.json

USER node
EXPOSE 3001
CMD ["node", "dist/main"]