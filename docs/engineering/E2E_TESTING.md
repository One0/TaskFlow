# End-to-End Testing — TEST-007

## Purpose

Verify user-visible behavior and HTTP boundaries using the real Next.js
development server, the real FastAPI application and an isolated SQLite
database initialized by the existing Alembic migrations. This complements
Vitest/Testing Library, direct route-handler tests and MySQL integration tests.

## Architecture and isolation

```mermaid
flowchart LR
  Browser[Chromium / Playwright] --> Next[Next.js on 127.0.0.1:3037]
  Next --> API[FastAPI on 127.0.0.1:8037]
  API --> ORM[SQLAlchemy]
  ORM --> DB[(Temporary SQLite database)]
```

- Playwright owns both loopback web servers; it never reuses a running server.
- The backend launcher sets its database URL to a newly created temporary
  SQLite file before applying Alembic migrations. It never uses the developer's
  MySQL credentials, database name, or existing DATABASE_URL.
- The frontend process receives a fixed loopback API_ORIGIN for the test run.
- Each test gets a new browser context. A single worker owns the temporary
  database, which is emptied through the API before each case.
- Do not use a remote base URL, reuse existing servers, override the worker
  count, or run two suites concurrently on the same ports.
- Normal termination removes the temporary directory. A forced kill may leave
  a disposable temporary directory, never a project-tracked database.
- E2E-008 deliberately intercepts initial browser API requests to test error
  presentation deterministically, then removes interception and verifies the
  actual refresh response. All other cases use the real local HTTP chain.
- No production credentials, real task data, Docker, or running MySQL
  instance are required.

## Installation and execution

Prerequisites: the existing supported Node.js/npm versions, uv and Python 3.13.
From the repository root:

```bash
cd frontend
npm ci --strict-peer-deps --engine-strict
npx playwright install chromium
npm run test:e2e
```

On a fresh Linux CI runner, install browser system dependencies with
`npx playwright install --with-deps chromium` instead. The backend launcher uses
`uv run --locked --extra dev --python 3.13` to install the existing locked
Python dependencies if necessary. Neither dependency installation nor the
browser download is required for subsequent offline runs with populated caches.

Extras:

```bash
npm run test:e2e:headed
npm run test:e2e:report
npx playwright test --list
npx playwright test --grep E2E-002
```

The standard configuration uses Playwright-managed Chromium. The runner starts
both development servers, executes the selected cases and stops the servers.

## Test matrix

| ID | Scenario | Evidence |
|---|---|---|
| E2E-001 | Empty dashboard | Title, empty state and zero progress |
| E2E-002 | Create and reload | Trimmed title, fields, persisted API response and UI |
| E2E-003 | Edit | Existing ID, changed title/priority and cleared optional fields |
| E2E-004 | Complete and reopen | Browser checkbox, persistence and progress |
| E2E-005 | Delete | Dismissed and accepted native browser confirm, storage state |
| E2E-006 | Search and filters | Combined filters and global progress |
| E2E-007 | Validation and cancel | Disabled blank-title save and no persisted task |
| E2E-008 | Failure recovery | Intercepted 503, live 200 refresh and cleared alert |
| E2E-009 | Responsive/keyboard | 390px viewport, no horizontal overflow, Enter opens editor |
| E2E-010 | API validation | Real FastAPI rejects invalid schema; no mutation |
| E2E-011 | Fetch Metadata | Cross-site POST/PUT/DELETE rejected; no mutation |
| E2E-012 | Proxy boundaries | Invalid path and oversized body rejected |
| E2E-013 | Text rendering | HTML-like task title remains literal text |
| E2E-014 | Security headers | Next.js response hardening and API no-store |

The suite contains **14 cases**: ten browser-driven tests and four direct HTTP
tests using Playwright's APIRequestContext. Vitest excludes the E2E directory.

## Reporting and quality gates

Reports are generated in `frontend/playwright-report/` (HTML) and
`frontend/test-results/` (JUnit XML, failure traces/screenshots/videos).
Generated outputs are ignored by Git, Docker build context, ESLint and TypeScript.
The report and traces can contain test payloads; use synthetic data only.

The suite is separate from the 94-case Vitest coverage gate. TEST-009 adds
the `playwright` CI job: locked Node/Python dependencies, Chromium with OS
dependencies, the existing Playwright configuration, and an attempt-scoped
HTML/JUnit/failure artifact. The job must succeed for the aggregate quality
gate to pass. No retries or alternate browsers are configured in CI.
See [CI Testing Integration](CI_TESTING_INTEGRATION.md).

The maintainer's standard macOS TEST-008 run passed all 14 cases in 9.7 s.
The first managed Linux Chromium CI run remains pending until TEST-009
is pushed.

## Scope limits

- Chromium desktop engine only; E2E-009 emulates a phone viewport, not a physical
  phone or Mobile Safari. Keyboard coverage is not a full accessibility audit.
- SQLite verifies browser-to-database CRUD and migrations, not MySQL-specific
  behavior or compatibility. The existing MySQL integration job remains required.
- The Next.js development server is used; `npm run build` is a separate gate.
  This does not verify a production container or deployment.
- Explicit Fetch Metadata headers in APIRequestContext are contract tests, not
  a real cross-origin navigation/CSRF exploit simulation.
- Literal text rendering is a targeted regression check, not an XSS audit.
- The simulated 503 is not a real outage, timeout, or load test.
- No retries mask failures. Keep tests independent and deterministic.
