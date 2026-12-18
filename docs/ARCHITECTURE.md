# Architecture

## Architecture evolution

Mission 012 proposes an incremental modular-monolith refactor. See the
[architecture foundation assessment](engineering/ARCHITECTURE_FOUNDATION.md)
for verified baseline evidence, proposed decisions and the implementation plan.
The layers below describe the current implementation until the refactor lands.

## Layers

- Browser: React dashboard, local state, input controls, derived statistics and filters.
- Next.js: App Router and same-origin route handler. The server forwards only task collection/item requests to a configured upstream API. Browser code does not receive database secrets.
- FastAPI: validated Pydantic input, explicit response schema, request-scoped sessions, CRUD and connectivity endpoint.
- SQLAlchemy: task entity and database engine; connections are checked before reuse (`pool_pre_ping`).
- Alembic: initial schema and future migrations. Application startup outside Docker does not silently create or destroy tables.

## Data model

| Field | SQL type | Constraints |
| --- | --- | --- |
| id | INTEGER | Primary key, auto-increment |
| title | VARCHAR(160) | Required, trimmed, nonblank via API |
| description | TEXT | Required, default empty via API, max 4000 chars via API |
| status | VARCHAR(16) | todo, in_progress, done; indexed |
| priority | VARCHAR(8) | low, medium, high |
| due_date | DATE | Nullable, indexed |
| created_at | DATETIME | UTC, set by application |
| updated_at | DATETIME | UTC, updated by application on changes |

The database stores timestamps as naive UTC and the API serializes them with an explicit UTC offset. Due dates are calendar dates without timezone conversion.

## Decisions

- ADR-001: Monorepo for one product, one change history and simple setup.
- ADR-002: FastAPI + SQLAlchemy + MySQL 8.4 to separate API contracts from persistence.
- ADR-003: Native MySQL by default; Compose is optional and uses an isolated volume.
- ADR-004: Client-side filtering for a small personal task collection. Add pagination and server filtering before scaling.
- ADR-005: Local-only, single-user scope. No public deployment until authentication/authorization exist.
- ADR-006: Full PUT rather than partial PATCH for a small editable resource; concurrent editors use last-write-wins semantics.

## Migration workflow

From backend with the virtual environment active and a disposable or development database selected:

```bash
alembic current
alembic upgrade head
alembic revision --autogenerate -m "describe schema change"
```

Review generated SQL before applying it. Back up important data first. The initial downgrade drops the tasks table; do not run it on data you want to keep. Never edit an already applied migration in a shared environment.
