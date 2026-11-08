FROM node:24-bookworm-slim

ARG SERVICE_NAME=dashboard-settings
ARG SCHEMA_NAME=settings

RUN apt-get update -y \
    && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci

WORKDIR /usr/src/services/${SERVICE_NAME}

COPY services/${SERVICE_NAME}/package*.json ./
RUN npm ci

COPY prisma/schema/${SCHEMA_NAME} /usr/src/prisma/schema/${SCHEMA_NAME}

COPY services/${SERVICE_NAME}/ ./

# Generate Prisma Client in place
RUN DATABASE_URL="postgresql://build:build@localhost:5432/app?schema=${SCHEMA_NAME}" \
    npx --no-install prisma generate --schema /usr/src/prisma/schema/${SCHEMA_NAME}/schema.prisma

# Build the project to verify compilation
RUN npm run build

EXPOSE 3005

CMD ["npm", "run", "start:dev"]

