#!/usr/bin/env bash

GATEWAY_PORT="${GATEWAY_HTTPS_PORT:-8443}"
DB_PORT=5432
GATEWAY="https://localhost:${GATEWAY_PORT}"

GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

if curl -ks -o /dev/null -w "%{http_code}" "$GATEWAY/healthz" | grep -q "200"; then
    echo -e "Gateway (nginx) [Port $GATEWAY_PORT] : ${GREEN}ONLINE${NC}"
else
    echo -e "Gateway (nginx) [Port $GATEWAY_PORT] : ${RED}OFFLINE${NC}"
fi

if curl -ks --connect-timeout 2 "$GATEWAY/api/health" > /dev/null; then
    echo -e "Auth API        [via $GATEWAY] : ${GREEN}ONLINE${NC}"
else
    echo -e "Auth API        [via $GATEWAY] : ${RED}OFFLINE${NC}"
fi

if (echo > /dev/tcp/localhost/$DB_PORT) >/dev/null 2>&1; then
    echo -e "Database (PG)   [Port $DB_PORT] : ${GREEN}ONLINE${NC}"
else
    echo -e "Database (PG)   [Port $DB_PORT] : ${RED}OFFLINE${NC}"
fi
