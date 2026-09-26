#!/usr/bin/env bash

DB_COMPOSE_PATH="../utilityContainers/database/docker-compose.yml"

case "$1" in
  run)
    # echo "Starting Database..."
    # docker compose -f "$DB_COMPOSE_PATH" up -d
    
    echo "Starting Frontend..."
    bun --cwd ../frontend dev &

    # echo "Starting Backend..."
    # bun --cwd ../backend start:dev &

    echo "Services started successfully."
    ;;

  stop)
    echo "Stopping services on ports 3000 and 5173..."
    
    fuser -k 5173/tcp 2>/dev/null || kill -9 $(lsof -t -i:5173) 2>/dev/null

    fuser -k 3000/tcp 2>/dev/null || kill -9 $(lsof -t -i:3000) 2>/dev/null

    echo "Stopping Database..."
    docker compose -f "$DB_COMPOSE_PATH" down

    echo "All services stopped."
    ;;

  *)
    echo "Usage: $0 {run|stop}"
    exit 1
    ;;
esac