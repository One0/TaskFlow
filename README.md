<p align="center"><img src="frontend/public/logo.svg" width="72" alt="TaskFlow logo" /></p>

<h1 align="center">TaskFlow</h1>
<p align="center"><strong>Make progress visible.</strong></p>
<p align="center">A minimal full-stack personal task manager built with Next.js, React, Tailwind CSS, FastAPI and MySQL.</p>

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

- Create, read, edit and delete tasks, with title, description, priority and due date.
- Three task states, searchable list, status and priority filters, completion dashboard.
- Responsive dark interface, accessible controls, empty/loading/error states.
- Typed API contracts, SQLAlchemy ORM, versioned Alembic migrations and MySQL persistence.
- Interactive OpenAPI documentation and automated backend tests.
- Optional Docker Compose, GitHub Actions CI and contribution guidelines.

## Quick start — native MySQL (recommended for local development)

**Prerequisites:** Node.js 22+ (Node 22 or 24 LTS recommended), npm, Python 3.13, MySQL 8.4 LTS and Git. The backend declares Python 3.12–3.15 compatibility; only Python 3.13 has been tested in the supplied environment. Commands below target macOS/Linux shells. For Windows, use PowerShell equivalents or WSL.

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

From the repository root:

```bash
cd backend
python3.13 -m venv .venv
source .venv/bin/activate
python -m pip install -e '.[dev]'
cp .env.example .env
```

Edit `backend/.env` and set `DB_PASSWORD` to the password from step 1. Adjust `DB_PORT` if your instance is not on port 3306. Passwords are escaped automatically by SQLAlchemy when using individual DB variables. A `DATABASE_URL` can override these settings (URL-encode special characters when using a URL).

```bash
python -m alembic upgrade head
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

API documentation: <http://127.0.0.1:8000/docs>  
Health check: <http://127.0.0.1:8000/health>

### 3. Run the frontend

In a second terminal, from the repository root:

```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev -- --hostname 127.0.0.1
```

Open <http://localhost:3000>. Create your first task and reload the page to verify persistence. The Next.js server forwards `/api/tasks` to the Python API; no CORS configuration is needed for this topology.

**Dependency locking:** the initial archive contains version ranges and no npm lockfile because the npm registry was inaccessible in the authoring environment. After `npm install`, review and commit `frontend/package-lock.json`. Subsequent installs should use `npm ci`. Python dependencies are also range-based; for reproducible deployment, generate and review a Python lockfile using your preferred package manager. See [verification](docs/VERIFICATION.md).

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

```bash
# Backend, in its activated virtual environment
cd backend
ruff check .
pytest -q
# Frontend, in a separate terminal at the repository root
cd frontend
npm run lint
npm run typecheck
npm run build
```

The default backend tests use temporary SQLite databases and execute real Alembic migrations. CI also runs the same tests against a dedicated MySQL 8.4 service. Never set `TEST_DATABASE_URL` to a production or personal database. Tests create, change and delete test tasks.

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

See [API reference](docs/API.md), [architecture](docs/ARCHITECTURE.md) and [product scope](docs/PRODUCT.md).

## Publish to GitHub

Create an **empty** repository named `taskflow` in your account (without adding an initial README or license). Generate the npm lockfile as described above, then from the repository root:

```bash
git init -b main
git add .
git status
git diff --cached --stat
git commit -m "feat: initialize TaskFlow full-stack task manager"
git remote add origin git@github.com:YOUR_USERNAME/taskflow.git
git push -u origin main
```

Verify the staged files before committing; no `.env`, passwords, database dumps or dependency folders should be included. If your Git SSH signing is configured, use `git commit -S` or automatic signing. Check the Actions tab before tagging a release. See [release checklist](docs/RELEASE.md).

## Security and scope

TaskFlow v0.1.0 is a **single-user, local-development application with no authentication**. Anyone able to reach it can manage its tasks. Keep it on loopback or a trusted isolated network; do not expose it directly to the internet. This release has no authorization, multi-user isolation, rate limiting, or production backup automation. See [SECURITY.md](SECURITY.md).

## Contributing and license

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), [CHANGELOG.md](CHANGELOG.md) and the [roadmap](docs/ROADMAP.md).

Released under the [MIT License](LICENSE).
