FROM node:24-bookworm-slim

ARG SERVICE_NAME
ARG SCHEMA_NAME=study

RUN apt-get update -y \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /usr/src/services/${SERVICE_NAME}

COPY services/${SERVICE_NAME}/package*.json ./
RUN npm install --no-audit --no-fund \
    && npm cache clean --force

COPY prisma/schema/${SCHEMA_NAME} /usr/src/prisma/schema/${SCHEMA_NAME}

COPY services/${SERVICE_NAME}/ ./

# this step was commented out, so the generated Prisma client
# was missing and `nest start --watch` failed with 17 TS errors and never
# listened on :3000 — the study/notes routes were unreachable. Mirrors the
# auth-service Dockerfile: DATABASE_URL is a build-time placeholder, the
# `prisma-client` generator only needs a datasource to read, not to connect.
RUN DATABASE_URL="postgresql://build:build@localhost:5432/app?schema=${SCHEMA_NAME}" \
    npx --no-install prisma generate --schema /usr/src/prisma/schema/${SCHEMA_NAME}/schema.prisma

EXPOSE 3000
CMD ["npm", "run", "start:dev"]