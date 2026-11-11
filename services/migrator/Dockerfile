FROM node:22-alpine
RUN apk add --no-cache bash postgresql16-client openssl
WORKDIR /app
RUN npm i --no-audit --no-fund prisma@7.10.1 dotenv \
    && npx prisma --version \
    && npm cache clean --force
COPY prisma ./prisma      
COPY shared/database ./database
COPY services/migrator/migrate.sh services/migrator/entrypoint.sh /
RUN chmod +x /migrate.sh /entrypoint.sh
ENTRYPOINT ["/entrypoint.sh"]