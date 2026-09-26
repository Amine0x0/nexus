#!/usr/bin/env bash

# Ports
FRONTEND_PORT=5173
BACKEND_PORT=3000
DB_PORT=5432

GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m'

if curl -s -o /dev/null -w "%{http_code}" http://localhost:$FRONTEND_PORT | grep -q "200"; then
    echo -e "Frontend (Vite)  [Port $FRONTEND_PORT] : ${GREEN}ONLINE${NC}"
else
    echo -e "Frontend (Vite)  [Port $FRONTEND_PORT] : ${RED}OFFLINE${NC}"
fi

if curl -s --connect-timeout 2 http://localhost:$BACKEND_PORT/ > /dev/null; then
    echo -e "Backend (NestJS) [Port $BACKEND_PORT] : ${GREEN}ONLINE${NC}"
else
    echo -e "Backend (NestJS) [Port $BACKEND_PORT] : ${RED}OFFLINE${NC}"
fi

if (echo > /dev/tcp/localhost/$DB_PORT) >/dev/null 2>&1; then
    echo -e "Database (PG)    [Port $DB_PORT] : ${GREEN}ONLINE${NC}"
else
    echo -e "Database (PG)    [Port $DB_PORT] : ${RED}OFFLINE${NC}"
fi