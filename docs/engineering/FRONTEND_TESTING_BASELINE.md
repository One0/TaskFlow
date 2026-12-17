# Frontend Testing Baseline

## Mission

Mission 011 — The Testing Architect

Scope: TEST-001 through TEST-005, including TEST-FIX-001 through TEST-FIX-005.

## Baseline

- Release: v0.1.1
- Baseline commit: 68bb8f9052035ccd361701178289e0b5873f34e3
- Target branch: feature/frontend-testing

## Objectives

Establish a repeatable frontend testing environment before introducing architectural refactoring or new productivity features.

## Testing Stack

| Tool | Purpose |
|---|---|
| Vitest | Test execution, assertions and mocking |
| V8 coverage provider | Source coverage measurement and thresholds |
| Vite | Test module transformation |
| Vite React plugin | JSX and React integration |
| jsdom | Simulated DOM environment |
| React Testing Library | Component behavior verification |
| DOM Testing Library | DOM queries |
| jest-dom | DOM-specific assertions |
| Testing Library user-event | User interaction simulation |

Exact dependency versions are maintained in package.json and package-lock.json.

## Architecture Review

The existing dashboard combines presentation, task state management, API communication, filtering and completion statistics.

The initial testing foundation preserved the production application architecture.
TEST-004 extracts filtering and global statistics into pure functions in
`frontend/lib/task-selectors.ts` and `frontend/lib/task-statistics.ts`.
The dashboard retains rendering, state and API orchestration.

Filtering preserves input order, combines criteria using AND, and matches title
and description with trimmed, case-insensitive search. Statistics always use
the full task collection and preserve integer rounding and zero for empty input.
Neither function mutates the input collection.

## Initial Test Inventory

| Test ID | Scenario |
|---|---|
| UT-001 | Default task values |
| UT-002 | Supported task statuses |
| UT-003 | Supported task priorities |
| UT-004 | Task input conversion |
| UT-005 | Nullable due date preservation |
| CT-001 | Empty dashboard rendering |
| CT-002 | Backend unavailability handling |
| CT-003 | Keyboard navigation and editor opening |
| CT-004 | Task creation cancellation |
| CT-005 | Whitespace-only title validation |
| CT-006 | Task creation with priority and due date |
| CT-007 | Existing task editing |
| CT-008 | Task completion, reopening and progress |
| CT-009 | Task deletion cancellation |
| CT-010 | Confirmed task deletion |
| CT-011 | Failed save and successful retry |
| CT-012 | Combined search and filtering |
| CT-013 | Task list refresh |
| UT-006 | Empty task collection |
| UT-007 | Blank search, order and immutability |
| UT-008 | Status filtering |
| UT-009 | Priority filtering |
| UT-010 | Trimmed case-insensitive title search |
| UT-011 | Description search |
| UT-012 | Combined filter criteria |
| UT-013 | No matching tasks |
| UT-014 | Empty collection statistics |
| UT-015 | Status counts and immutability |
| UT-016 | One-third progress rounding |
| UT-017 | Two-thirds progress rounding |
| UT-018 | Zero completion |
| UT-019 | Full completion |
| CT-014 | Global statistics remain independent of filtering |
| UT-020 | GET task list request contract |
| UT-021 | POST task creation request contract |
| UT-022 | PUT task update request contract |
| UT-023 | DELETE and 204 response without JSON parsing |
| UT-024 | String API error detail |
| UT-025 | Structured validation error fallback |
| UT-026 | JSON null error fallback |
| UT-027 | Non-JSON HTTP error fallback |
| UT-028 | Network rejection without retry |
| UT-029 | Malformed success response |
| UT-030 | Search phrase across title and description boundary |
| UT-031 | Half-percentage progress rounding |

## User Interaction Testing

The interaction suite uses Testing Library user-event to simulate keyboard and pointer input against the existing dashboard.

Each test follows the Arrange–Act–Assert pattern and uses a separate user-event session.

Test data is generated through a reusable task fixture factory.

Tests verify both observable interface behavior and HTTP request contracts. Network responses are mocked, and real application databases are not required.

## Node.js Compatibility

Supported frontend development runtime versions:

- Node.js 22.22.2 or newer within the Node 22 major version.
- Node.js 24.15.0 or newer within the Node 24 major version.

The supported ranges reflect the engine requirements of jsdom and its dependencies.

Dependency installation must use strict peer dependency and engine validation.

## Test Inventory

- Unit tests: 31 (5 baseline + 9 selectors + 7 statistics + 10 API client).
- Dashboard baseline component tests: 2.
- Dashboard interaction tests: 11.
- Dashboard statistics regression tests: 1.
- Total frontend test cases: 45 (planned until TEST-005 is executed).

Execution results must be recorded after local verification.

These tests use a simulated DOM and do not replace browser-based end-to-end testing.

## Test Isolation

- Unit and component tests do not require MySQL.
- Unit and component tests do not require a running FastAPI server.
- Global fetch is mocked to reject unexpected HTTP requests.
- Each test receives an isolated environment.
- Rendered components, mocks and global stubs are cleaned up.
- Production credentials and personal task data must not be used in tests.

## Running Tests

From the frontend directory:

- `npm ci --strict-peer-deps --engine-strict`
- `npm test`
- `npm run test:coverage`
- `npm run test:unit`
- `npm run test:components`
- `npm run test:watch`

## Coverage Engineering

The exact V8 provider version must match Vitest 5.1.2. Coverage includes TS/TSX
application source in `app`, `components` and `lib`, including untouched files.
Declaration files are excluded; test fixtures and generated files are outside
this source scope. There is no global frontend threshold yet.

Each library file matching `lib/**/*.{ts,tsx}` must meet all four minimums:

| Metric | Per-file threshold |
|---|---:|
| Statements | 80% |
| Branches | 70% |
| Functions | 80% |
| Lines | 80% |

The API client tests complement selector/statistics tests and assert independent
expected wire payloads. The dashboard, Next.js routes and layout are measured,
not gated yet. Server proxy and browser E2E tests remain future work.

`npm run test:coverage` runs the entire existing suite and writes terminal
output plus `coverage/index.html`, `coverage/coverage-summary.json` and
`coverage/lcov.info`. Reports are regenerated and excluded from version control,
ESLint and TypeScript. CI logs retain the terminal report; HTML is generated on
the runner but not uploaded as an artifact in this change. Generate it locally.
A threshold failure or failed test fails the existing required frontend job.
Do not lower thresholds or add coverage ignore directives just to pass CI.

## Quality Gates

The initial testing foundation must preserve:

- Existing ESLint quality checks.
- TypeScript strict type checking.
- Production Next.js build.
- Compatible peer dependency resolution.
- Committed npm lockfile.
- Vitest execution and per-file library coverage thresholds in the existing required frontend CI job.
- Strict Node.js engine validation during CI installation.

## Future Work

- Expand unit and component test coverage, including independent expected API payloads.
- Review uncovered UI and proxy paths using the initial coverage report.
- Introduce isolated Playwright end-to-end tests.
- Extend CI with isolated Playwright tests and downloadable report artifacts.

## Verification Status

- TEST-003 baseline `970c3e8`: maintainer reported 18/18 frontend tests passing locally.
- TEST-004 `d88b417`: first automated Vitest execution passed 33/33 tests in 6 files, in 2.77 s. [CI run](https://github.com/One0/TaskFlow/actions/runs/50182732693).
- TEST-FIX-004 and TEST-FIX-005 `e0e89792cd1dfe53ea39005d6e0cf6f45076467e`: strict Node engine installation, restored documentation, 33/33 frontend tests in 2.70 s, 27 tests in each backend job, 100% backend coverage and all 7 checks passed. [CI run](https://github.com/One0/TaskFlow/actions/runs/50185021161).
- TEST-005: 45 frontend test cases are planned. Coverage percentages and the new threshold result are pending local execution and CI for the new commit. No frontend coverage percentage is claimed in advance.
