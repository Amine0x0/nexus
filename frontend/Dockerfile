FROM node:24-bookworm-slim AS dependencies

WORKDIR /app

COPY package*.json ./

RUN npm install --no-audit --no-fund \
    && npm cache clean --force

FROM dependencies AS build
COPY . .

RUN npm run build \
    && touch /build-verified

FROM dependencies AS runner
COPY . .
COPY --from=build /build-verified /build-verified

EXPOSE 5173

CMD ["npm", "run", "dev", "--", "--host"]