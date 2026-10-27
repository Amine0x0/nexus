FROM node:24-bookworm-slim AS builder

WORKDIR /usr/src/app

ARG SERVICE_NAME

COPY services/${SERVICE_NAME}/package*.json ./

RUN npm install

COPY services/${SERVICE_NAME}/ ./
COPY shared/ ./shared/

RUN npx prisma generate --schema=./prisma/schema.prisma

RUN npm run build

FROM node:24-bookworm-slim AS runner

WORKDIR /usr/src/app

ENV NODE_ENV=production

COPY --from=builder /usr/src/app/node_modules ./node_modules
COPY --from=builder /usr/src/app/dist ./dist
COPY --from=builder /usr/src/app/package.json ./package.json

EXPOSE 3001

CMD ["node", "dist/main"]