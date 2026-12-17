.PHONY: test lint build migrate up down

test:
	cd backend && python -m pytest -q

lint:
	cd backend && python -m ruff check .
	cd frontend && npm run lint
	cd frontend && npm run typecheck

build:
	cd frontend && npm run build

migrate:
	cd backend && python -m alembic upgrade head

up:
	docker compose up --build -d

down:
	docker compose down
