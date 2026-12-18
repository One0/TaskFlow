# Mission 012 — Architecture Foundation

## ARC-001: Architecture assessment and incremental refactoring plan

Status: proposed for maintainer review; documentation only.
Baseline: `main` at commit `18f426285578e8efc4ac2a256d4efc36a8eb2450`,
tree `8eae33711a9242d05e0a5b1026cc7f5bb4b4d7df`, verified 2026-12-18.
The 89 tracked files in the local assessment snapshot match this tree.
The application remains v0.1.1. No source code, lockfiles, runtime contracts or
database schema are changed by ARC-001.

## 1. Context and goals

TaskFlow is a small, native-MySQL-first single-user task manager. The existing
monorepo and deployment topology are suitable; Mission 012 is about clearer
module responsibilities, not distributed systems. The product roadmap still
proposes sorting, overdue indicators and tags for v0.2.0. Authentication,
authorization, project separation and public deployment remain outside this
mission. No new feature or dependency is required to complete the refactor.

## 2. Verified baseline

[Post-merge CI #41](https://github.com/One0/TaskFlow/actions/runs/50396150284)
passed all six CI jobs on main after PR #12 was merged. Three CodeQL analyses
and three Dependabot checks also succeeded. The merge commit has a valid
GitHub-verified cryptographic signature.

| Suite | Verified baseline |
| --- | ---: |
| Backend SQLite | 27/27; 100% combined coverage |
| Backend MySQL 8.4 | 27/27 |
| Frontend Vitest | 94/94 (11 files) |
| Frontend statements / branches | 99.34% / 99.16% |
| Frontend functions / lines | 100% / 100% |
| Playwright Chromium | 14/14 |
| Repository policy | 5/5 |
| Stryker, four modules | 162/163; 99.39% |
| Main check runs | 12/12 |

There are 140 distinct cases and 167 case executions counting the database
matrix. Baseline values are historical CI evidence, not a local execution of
the new architecture. All five report artifact uploads succeeded. Artifact
archives were not independently inspected. Existing floors remain mandatory:
backend 80%, frontend 95% globally, library 90% per file, dashboard 95% per
file, proxy 100% per file, mutation score 98%. All four frontend coverage metrics
are enforced. One equivalent mutant remains in the current mutation scope.

## 3. Current architecture

```mermaid
flowchart TD
    B[Browser dashboard] --> C[Client API in lib/tasks.ts]
    B --> D[Pure selectors and statistics]
    C --> P[Next.js task API proxy]
    P --> F[FastAPI create_app and handlers]
    F --> S[SQLAlchemy sessions and task model]
    S --> M[(MySQL 8.4)]
    A[Alembic] --> M
```

| Finding | Evidence | Risk | Proposed action |
| --- | --- | --- | --- |
| ARC-R01 | backend/app/api.py creates engine/session factory, manages lifespan, validates missing tasks, routes and CRUD | Medium: feature additions mix HTTP and persistence | Separate app assembly, request dependencies and routers; introduce concrete persistence functions only as needed |
| ARC-R02 | frontend/components/dashboard.tsx owns ten state values, request orchestration, editing, controls and render | Medium: new filters and UI states become harder to review | Extract presentational components; extract a controller hook separately |
| ARC-R03 | frontend/lib/tasks.ts combines domain types, labels/defaults, conversion and fetch | Medium: package boundary unclear | Introduce typed domain and client modules; preserve existing exports for tests and consumers |
| ARC-R04 | Vitest include and Stryker mutate globs are path-based | High: moving code can silently reduce measured scope if config is not updated | Keep new files under existing measured roots or update gates and negative checks immediately |
| ARC-R05 | App factory imports models and schemas, migrations import Base | Medium: moving ORM definitions can break migration metadata | Keep app.models and app.schemas stable; verify metadata and migrations unchanged |
| ARC-R06 | Next.js proxy checks numeric route, explicit cross-site writes, size and upstream redirect/timeout | High: inadvertent regression can weaken a security boundary | Keep proxy unchanged; retain 100% coverage and mutation coverage |
| ARC-R07 | Client-side filtering and full collection query | Low now, higher at scale | Preserve current behavior; address pagination in its roadmap phase |
| ARC-R08 | CodeQL is separate from required aggregate testing gate | Medium: passing tests do not guarantee security analysis | Preserve CodeQL; consider requiring its check independently, with maintainer approval |

Existing safeguards include request-scoped sessions, pool_pre_ping, explicit
response schemas and cleanup in FastAPI lifespan; test mocking and isolated
E2E SQLite; MySQL CI; pinned actions; and protected main. These are strengths,
not reasons to rewrite the application.

## 4. Proposed target architecture

Use a pragmatic modular monolith, not generic base repositories, a DI
framework, event buses, microservices or a state management library.

```mermaid
flowchart TD
    Page[Next.js page] --> Dash[Dashboard composition]
    Dash --> Hook[Task dashboard controller hook]
    Dash --> View[Task list, editor, filters, progress]
    Hook --> Domain[Task types, selectors, statistics]
    Hook --> Client[Typed task API client]
    Client --> Proxy[Same-origin API proxy]
    Proxy --> Route[FastAPI task router]
    Route --> Service[Task use cases]
    Service --> Repo[Concrete SQLAlchemy persistence]
    Repo --> Db[(MySQL or isolated SQLite)]
    Factory[App factory and lifespan] --> Route
    Factory --> Session[Request-scoped session dependency]
    Session --> Repo
```

Suggested directory structure (not yet implemented):

```text
backend/
  app/
    api.py                  # stable create_app(url), assembly and lifespan
    config.py               # existing database configuration
    main.py                 # stable ASGI entry point
    db.py                   # session dependency factory
    models.py               # unchanged ORM, enums, Base metadata
    schemas.py              # unchanged Pydantic contracts
    routes/
      __init__.py
      health.py
      tasks.py
    services/
      __init__.py
      tasks.py              # task use cases and transaction ownership
    repositories/
      __init__.py
      tasks.py              # concrete Session-based operations
frontend/
  app/                      # same routes and API proxy
  components/
    dashboard.tsx           # stable entry component, composition
    tasks/
      task-editor.tsx
      task-filters.tsx
      task-list.tsx
      task-card.tsx
      task-progress.tsx
      use-task-dashboard.ts # controller hook, covered by existing include
  lib/
    tasks.ts                # stable compatibility exports
    task-types.ts           # task types, labels and defaults
    task-api.ts             # typed fetch adapter
    task-selectors.ts       # pure functions, preserve behavior
    task-statistics.ts
```

Backend responsibilities: routers map HTTP errors and schemas; service owns
write commits; repositories accept the request Session and do not commit.
The app factory creates an engine/session factory bound to its supplied URL,
provides dependencies, includes routers and disposes the engine at shutdown.
No module-global database session, implicit schema creation or production
database access in tests. Use concrete functions unless an interface has an
actual second implementation or clear testability benefit.

Frontend responsibilities: dashboard composes views; controller owns loading,
busy/error/notice, editing, request coordination and state changes; pure
selectors/statistics own calculations; presentational components take typed
props. The API client remains same-origin. Re-export existing types, constants,
conversion and API functions from lib/tasks.ts until callers intentionally
migrate. Preserve existing labels, semantic HTML, accessible names and styling.

## 5. Contract invariants and test plan

ARC-002 records the characterization suite and versioned OpenAPI baseline in
[Contract Testing](CONTRACT_TESTING.md). Its implementation and preparation
results are documented separately from the original architecture proposal.

| Invariant | Required evidence |
| --- | --- |
| GET /health returns 200 or 503, unchanged body | Backend health and resilience tests |
| Task routes/methods, status codes and JSON shape unchanged | Existing API tests plus normalized OpenAPI contract comparison |
| GET /tasks sorted created_at DESC, then id DESC | Characterization case including deterministic timestamp tie |
| PUT replaces all editable fields; omitted optional fields reset | Characterization case and existing nullable-field E2E |
| Title trimming, schema constraints, UTC timestamps, nullable date preserved | Schema tests and explicit assertions |
| No migration or database schema changes | Git diff, migration head verification using disposable DB, metadata comparison |
| Factories can use distinct database URLs without state leakage | Two independent temporary SQLite instances |
| UI task CRUD, errors, keyboard, filters, progress remain stable | Existing Vitest and Playwright tests |
| Unimported production files remain measured | V8 source includes and a negative gap test |
| Mutation scope does not shrink | Review old and new mutation paths and report file inventory |
| Proxy rejects invalid paths, explicit cross-site writes and oversized payloads | Existing route-handler and real HTTP tests |
| Existing dependency locks and version unchanged | Lock checks and source diff |

OpenAPI comparison should normalize known irrelevant ordering only; do not strip
security, schema, status codes, defaults or operation identifiers without an
explicit documented justification. The next stage should first capture the
verified baseline contract, then compare the refactored application.

Preserve order of writes and response refresh semantics. A repository does not
own commit; if rollback semantics are changed, characterize existing failure
behavior and cover the intentional fix separately. No accidental network or
database access in frontend unit tests. Do not bind test runs to a developer
MySQL database; the E2E launcher and CI MySQL service are isolated.

## 6. Proposed ADRs

- ADR-007 — Modular monolith with small concrete modules. Reject microservices:
  no independent deployment/scaling need; reject generic abstractions without
  real variation. Trade-off: more files, clearer dependencies.
- ADR-008 — Application factory remains the composition root. Extract session
  provider and routers while retaining `app.api.create_app(url)` and
  `app.main:app` imports. Trade-off: dependency wiring must be tested for
  isolation and cleanup.
- ADR-009 — Explicit transaction ownership. Service commits writes; repository
  performs persistence operations using a caller-owned session. Keep public
  API, response mapping and errors stable. Trade-off: additional orchestration
  tests; avoid duplicating validation or introducing speculative interfaces.
- ADR-010 — Feature-local UI components and controller hook. Retain pure
  selectors and statistics and public task exports. Trade-off: prop interfaces
  require care; preserve aria labels and disabled-state behavior.
- ADR-011 — Coverage and mutation scope are architecture invariants. Each
  source move includes test/quality config review; no exclusions or gate
  reductions to obtain a passing build. Mutation 99.39% is baseline evidence,
  not a promised invariant if the number of mutants changes.

These are proposed decisions, not a statement that the target structure is
already implemented. Update the main architecture document when reviewed and
implemented.

## 7. Incremental delivery plan

| Stage | Deliverable | Acceptance |
| --- | --- | --- |
| ARC-001 | Architecture audit and proposed decisions | Current tree confirmed, plan reviewed; documentation only |
| ARC-002 | Contract characterization tests | Existing suites preserved; ordering, PUT defaults, factory isolation and OpenAPI snapshot tests pass |
| ARC-003 | Backend app assembly, session provider and routers | Stable factory/imports, routes, errors and lifespan; SQLite/MySQL pass |
| ARC-004 | Concrete task persistence and service boundary | Transactions and response contracts unchanged; direct service/persistence tests where useful |
| ARC-005 | UI decomposition | Presentational components preserve visible DOM, accessible names and interaction scenarios |
| ARC-006 | Controller hook and typed API/domain separation | Existing exports stable; async behavior, mutation and coverage gates preserved |
| ARC-007 | Final architecture verification and documentation | All tests/gates on PR and main, dependency boundaries reviewed, signed merge and artifacts verified |

Each stage is independently reviewable and has one signed commit or clearly
explained split if needed. No stage is merged or declared passed until real
execution and signatures are verified. No feature or database migration work
is part of this mission. Sorting and overdue work follows only after foundation
validation; tags require a separate design and migration decision.

## 8. Verification and rollback

From repository root, before creating a commit:

```bash
git diff --check
git diff --cached --check
python3 scripts/check_tracked_files.py
python3 -m unittest discover -s scripts/tests -v
actionlint
gitleaks git --staged --redact .
```

For implementation stages run the locked backend tests with SQLite, frontend
lint/typecheck/coverage/build, mutation and Playwright using the commands in
[CI testing integration](CI_TESTING_INTEGRATION.md). MySQL integration is
verified in CI (never point TEST_DATABASE_URL at personal or production data).
Review all ten PR checks including CodeQL and all five report artifacts before
merging. Main CI must pass after merge. Do not disable required status checks.
Use a normal signed revert commit through PR for rollback of a merged change;
never force-push protected main. Source moves and tests should land together.

## 9. Definition of done

- [ ] Maintainer accepts proposed ADRs and scope.
- [ ] ARC-002 contract baseline captured and verified.
- [ ] ARC-003/004 backend responsibilities separated without contract drift.
- [ ] ARC-005/006 frontend responsibilities separated without UI regressions.
- [ ] Existing and added tests pass; coverage and mutation gates unchanged or
      deliberately strengthened; all code remains within measured scopes.
- [ ] No changes to versions, production dependencies, schema or public APIs.
- [ ] Architecture docs describe the implemented structure, not planned code.
- [ ] Signed commits, PR review, main CI and security checks verified.

Known residual limitations: single-user/local-only scope, Chromium-only E2E,
mutation scope limited to selected business/API modules, no full-history
secret-scan claim from the prior staged/snapshot scans. CodeQL is separate
from the aggregate quality gate. Coverage is not a security guarantee.
