FROM node:24-bookworm-slim AS builder

ARG SERVICE_NAME
WORKDIR /usr/src/services/${SERVICE_NAME}

COPY services/${SERVICE_NAME}/package*.json ./

RUN npm install

COPY services/${SERVICE_NAME}/ ./

#uncomment below if you have a local prisma schema :v
# RUN npx prisma generate --schema=./prisma/schema.prisma
RUN npm run build

FROM node:24-bookworm-slim AS runner

ARG SERVICE_NAME
WORKDIR /usr/src/services/${SERVICE_NAME}

ENV NODE_ENV=production

COPY --from=builder /usr/src/services/${SERVICE_NAME}/node_modules ./node_modules
COPY --from=builder /usr/src/services/${SERVICE_NAME}/dist ./dist
COPY --from=builder /usr/src/services/${SERVICE_NAME}/package.json ./package.json

CMD ["node", "dist/main"]