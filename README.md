![TaskFlow Aurora — Plan your day. Balance your week.](docs/aurora/Aurora.png)

# TaskFlow

A local, single-user task manager built with Next.js, React, Tailwind CSS, FastAPI and MySQL. See which days are overloaded, preview changes to deadlines and undo a plan.

[Try the 77-task demo](docs/aurora/README.md) · [Explore the architecture](docs/ARCHITECTURE.md) · [Contribute](CONTRIBUTING.md)

<p align="center">
<a href="https://github.com/One0/taskflow/actions/workflows/ci.yml">
<img
    src="https://github.com/One0/taskflow/actions/workflows/ci.yml/badge.svg?branch=main"
    alt="CI status"
  />
</a>
  <img src="https://img.shields.io/badge/Next.js-16-black" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/Python-3.13-3776AB" alt="Python 3.13" />
  <img src="https://img.shields.io/badge/MySQL-8.4-4479A1" alt="MySQL 8.4" />
  <img src="https://img.shields.io/badge/license-MIT-green" alt="MIT license" />
</p>

## Features

- Plan daily work in Today, review overdue tasks and reschedule with capacity previews.
- Compare seven days in Upcoming, drag tasks or use keyboard controls, and preview Smart Balance suggestions.
- Reopen completed tasks in batches, explore Analytics and navigate with the command palette.
- Detect stale writes with task revisions and keep drafts available after a conflict.
- Create, read, edit and delete tasks, with title, description, priority and due date.
- Three task states, searchable list, status and priority filters, completion dashboard.
- Responsive dark interface, accessible controls, empty/loading/error states.
- Typed API contracts, SQLAlchemy ORM, versioned Alembic migrations and MySQL persistence.
- Interactive OpenAPI documentation and automated backend and frontend tests.
- Optional Docker Compose, GitHub Actions CI and contribution guidelines.

## Quick start — native MySQL (recommended for local development)

**Prerequisites:** Node.js 22.22.2+ within the Node 22 LTS line or Node.js 24.15.0+ within the Node 24 LTS line, npm, Python 3.13, MySQL 8.4 LTS and Git. The backend declares Python 3.12–3.15 compatibility; only Python 3.13 has been tested in the supplied environment. Commands below target macOS/Linux shells. For Windows, use PowerShell equivalents or WSL.

### 1. Create a dedicated database

Connect to your existing MySQL instance as an administrator. This example uses a new database and account; if either already exists, stop and choose unused names or inspect their ownership. Never use your root account in the application. Do not copy the password placeholder literally.

```sql
CREATE DATABASE taskflow CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'taskflow'@'localhost' IDENTIFIED BY 'REPLACE_WITH_STRONG_LOCAL_PASSWORD';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES
ON taskflow.* TO 'taskflow'@'localhost';
```

The local development user has schema migration privileges only within `taskflow`. For a deployed system, separate migration and runtime accounts. If the connection matches a different MySQL host account, create/grant only the required host-specific account; do not use a global wildcard grant. The application does not reconfigure your MySQL server or touch other databases.

### 2. Run the backend

Install uv and ensure Python 3.13 is available.

From the repository root:

```bash
cd backend

uv sync --locked --extra dev --python 3.13

test -f .env || cp .env.example .env
```

Configure the database credentials in `backend/.env`.
Never commit this file.

```bash
uv run --locked alembic upgrade head

uv run --locked uvicorn app.main:app \
  --reload --host 127.0.0.1 --port 8000
```

API documentation: http://127.0.0.1:8000/docs

Health check: http://127.0.0.1:8000/health

### 3. Run the frontend

In a separate terminal:

```bash
cd frontend

test -f .env.local || cp .env.example .env.local

npm ci --strict-peer-deps --engine-strict

npm run dev -- --hostname 127.0.0.1
```

Open http://127.0.0.1:3000. Create your first task and reload the page to verify persistence. The Next.js server forwards `/api/tasks` to the Python API; no CORS configuration is needed for this topology.

## Dependency Management

TaskFlow includes committed dependency lockfiles:

- `backend/uv.lock` — Python dependencies.
- `frontend/package-lock.json` — frontend dependencies.

Use `uv sync --locked` and `npm ci` for reproducible
application dependency installation.

GitHub Actions are pinned to full commit SHAs.
CI also runs dependency vulnerability audits.

Docker base images and all build-time dependencies
are not yet fully pinned.

## Quick start — Docker Compose (optional)

Requires Docker Engine/Desktop and Compose v2. The database is private to the Compose network, so it does not occupy port 3306 on your host.

```bash
cp .env.example .env
# Edit .env and provide two strong, distinct passwords before continuing.
docker compose up --build -d
docker compose ps
```

Open <http://localhost:3000>. API docs: <http://127.0.0.1:8000/docs>.

```bash
docker compose logs -f api
docker compose down
```

The named MySQL volume persists across ordinary shutdowns. **Do not run `docker compose down -v` unless you intend to delete that project's data.** Stop local frontend/API processes first to avoid port conflicts. Do not change initialized MySQL credentials by simply editing Compose variables; rotate the actual database credentials as well.

## Quality checks

### Backend

```bash
cd backend
uv lock --check
uv audit --locked
uv run --locked --extra dev ruff check .

(
  unset TEST_DATABASE_URL
  uv run --locked --extra dev pytest -q -W error \
    --cov=app --cov-branch \
    --cov-report=term-missing \
    --cov-fail-under=80
)
```

### Frontend

```bash
cd frontend
npm ci --strict-peer-deps --engine-strict
npm audit --audit-level=high
npm run lint
npm run typecheck
npm run test:coverage
npm run build
```

The coverage command runs all Vitest tests and reports on application source.
It enforces 95% globally across all four metrics, 90% per library file,
95% for the dashboard, and 100% per API proxy route file. All application
source, including unimported files, is measured.
The suite includes mocked upstream route-handler tests and dashboard regressions.
No running backend or MySQL instance is required for these frontend tests.
Open `frontend/coverage/index.html` from the repository root to inspect uncovered
lines and branches. The generated reports are not committed.

### Browser end-to-end testing (Playwright)

From `frontend/`, with uv and Python 3.13 available:

```bash
npm ci --strict-peer-deps --engine-strict
npx playwright install chromium firefox webkit
npm run test:e2e
npm run test:e2e:report
```

The suite starts isolated Next.js and FastAPI servers on loopback with a
temporary migrated SQLite database; no personal MySQL instance is used.
See [End-to-End Testing](docs/engineering/E2E_TESTING.md) for the test matrix,
isolation model, reporting and limitations.

### Mutation testing

From `frontend/`, run:

```bash
npm run test:mutation
```

StrykerJS measures the effectiveness of the Vitest assertions against the
task library and API proxy mutations. The local and CI mutation-score gate is 98%.
Open `reports/mutation/index.html` for the generated report. See
[Mutation Testing](docs/engineering/MUTATION_TESTING.md) for scope, baseline,
survivor analysis and the reviewed development dependency overrides.

### Continuous integration

The `CI` workflow runs backend SQLite tests, MySQL integration, frontend
coverage/build, cross-browser E2E and mutation testing on pull requests, pushes
to main and manual dispatch. The final `quality-gate` job requires all five
jobs to succeed. Coverage, JUnit, Playwright and mutation reports are
uploaded as run artifacts for 14 days. See
[CI Testing Integration](docs/engineering/CI_TESTING_INTEGRATION.md) for the
gate matrix, artifact paths, local parity commands and branch protection.

### Repository security

```bash
python3 scripts/check_tracked_files.py
python3 -m unittest discover -s scripts/tests -v
actionlint
gitleaks git --redact --log-opts="--all" .
```

See [CI Hardening](docs/CI_HARDENING.md) and
[Verification Report](docs/VERIFICATION.md). See also the
[Frontend Testing Baseline](docs/engineering/FRONTEND_TESTING_BASELINE.md).

## Architecture

```mermaid
flowchart LR
  Browser -->|HTTP same origin| Next[Next.js / React]
  Next -->|REST JSON| API[FastAPI]
  API --> ORM[SQLAlchemy]
  ORM --> DB[(MySQL 8.4)]
  Alembic --> DB
```

| Directory | Purpose |
| --- | --- |
| `frontend/` | UI, typed API client, server-side request proxy |
| `backend/` | API, database models, migrations and tests |
| `.github/` | CI, Dependabot, issue and PR templates |
| `docs/` | Product scope, architecture, API, roadmap and verification |

## API overview

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/health` | Database connectivity |
| GET | `/tasks` | List tasks |
| POST | `/tasks` | Create task |
| GET | `/tasks/{id}` | Read task |
| PUT | `/tasks/{id}` | Replace editable fields |
| DELETE | `/tasks/{id}` | Delete task |

Task responses include a revision. The dashboard supplies it as X-Task-Revision on PUT and DELETE. Stale writes return 409. Legacy requests without this header remain unconditional.

See [API reference](docs/API.md), [architecture](docs/ARCHITECTURE.md) and [product scope](docs/PRODUCT.md).

## Releases

See [GitHub Releases](https://github.com/One0/TaskFlow/releases)
and the [Release Checklist](docs/RELEASE.md).

Official release tags are cryptographically signed.

## Security and scope

TaskFlow v0.2.0 is a **single-user, local-development application with no authentication**. Anyone able to reach it can manage its tasks. Keep it on loopback or a trusted isolated network; do not expose it directly to the internet. This release has no authorization, multi-user isolation, rate limiting, or production backup automation. See [SECURITY.md](SECURITY.md).

## Contributing and license

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), [CHANGELOG.md](CHANGELOG.md) and the [roadmap](docs/ROADMAP.md).

Released under the [MIT License](LICENSE).
