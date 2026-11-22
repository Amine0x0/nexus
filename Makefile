all: build up verify

build:
	docker compose build

db:
	docker compose up postgres -d --wait

migrate:
	docker compose run --rm migrate

migrate-force:
	FORCE_MIGRATE=1 docker compose run --rm migrate

up:
	docker compose up -d --wait

down:
	docker compose down

logs:
	docker compose logs -f

ps:
	docker compose ps

clean:
	docker compose down -v --rmi local

re: clean build up
verify:
	bash tools/verify_db.sh

heal:
	bash tools/heal.sh


.PHONY: all build db migrate migrate-force up down logs ps clean re verify