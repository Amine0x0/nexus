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

# Prune dev dependencies here, not in the builder: the dev target builds from
# `builder` and needs the nest CLI, which --omit=dev would remove.
RUN npm prune --omit=dev --no-audit --no-fund

RUN mkdir -p /data/avatars && chown -R node:node /data/avatars

USER node

EXPOSE 3333
CMD ["node", "dist/main.js"]

# Dev target: keeps the dev dependencies and the generated Prisma client from the
# builder stage. docker-compose.dev.yml overrides CMD with the tsc/node watch
# pair; `npm run start:dev` is just a usable default for a plain `docker run`.
# Not used by the shared docker-compose.yml; see docs-guides/DEV-MODE-STACK.md.
FROM builder AS dev

ENV NODE_ENV=development

EXPOSE 3333
CMD ["npm", "run", "start:dev"]