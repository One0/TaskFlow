# Frontend Testing Baseline

## Mission

Mission 011 — The Testing Architect

Scope: TEST-001 through TEST-009, including TEST-FIX-001 through TEST-FIX-005.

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
| Playwright Test 1.66.1 | Chromium browser and real HTTP E2E testing |
| StrykerJS 10.2.0 | Mutation testing of task libraries and the API proxy |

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
| PX-001 | Default upstream and GET collection contract |
| PX-002 | Configured upstream, fixed target and outgoing header allowlist |
| PX-003 | POST body and HTTP 201 |
| PX-004 | PUT body and task ID |
| PX-005 | DELETE and bodyless HTTP 204 |
| PX-006–008 | Upstream 404, 422 and 503 passthrough (3 cases) |
| PX-009–016 | Invalid route parameters rejected without fetch (8 cases) |
| PX-017–019 | Cross-site POST, PUT and DELETE blocked before body read (3 cases) |
| PX-020 | Current cross-site GET policy |
| PX-021 | Current same-site write policy |
| PX-022 | Exact 32,768-byte boundary |
| PX-023 | PUT one byte over limit |
| PX-024 | UTF-8 byte limit rather than string length |
| PX-025 | Empty POST body forwarded for backend validation |
| PX-026 | Ten-second timeout option and simulated abort |
| PX-027 | Generic 502 without internal exception details |
| PX-028 | Upstream response body failure |
| PX-029 | Incoming body read failure without forwarding |
| CT-015 | Initial pending request and disabled controls |
| CT-016 | Failed refresh, retained data and retry |
| CT-017 | Failed toggle, unchanged progress and retry |
| CT-018 | Failed deletion, retained task and retry |
| CT-019 | Clear existing due date and description |
| CT-020 | Pending save, disabled controls and no duplicate write |
| CT-021–022 | Stale initial success/failure after remount (2 cases) |
| CT-023 | Generic message for non-Error rejection |
| CT-024 | Cancel editing without a mutation |
| CT-025 | Home page renders the real dashboard |
| CT-026 | Root layout language and children |
| CT-027 | Root layout metadata |
| UT-032 | Exact user-facing status label mapping |
| UT-033 | Exact user-facing priority label mapping |
| CT-028 | Editing only a selected task; preserve rows and order |
| CT-029 | Toggling only a selected task; preserve other states |
| CT-030 | Delete only a selected task; recalculate global progress |
| CT-031 | Prepend a created task and retain existing rows |
| CT-032 | Correct rendered labels in all task rows |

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

- Domain and API client unit tests: 31 (verified at TEST-005).
- Dashboard baseline, interaction and statistics tests: 14 (verified at TEST-005).
- Route handler tests: 29 (verified at TEST-006).
- Dashboard regression tests: 10 (verified at TEST-006).
- Home page and root layout tests: 3 (verified at TEST-006).
- Advanced regression tests: 7 (2 unit, 5 component; TEST-008).
- Total Vitest cases: 94 in 11 files (TEST-008).
- Playwright E2E cases: 14 in 2 spec files (TEST-007; see E2E testing guide).

The 87-case TEST-006 baseline is verified; TEST-008 expands it to 94 cases.
The E2E suite runs separately.
Component tests use jsdom; route-handler and static layout tests use Node.
Neither replaces browser-based end-to-end testing.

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
- `npm run test:mutation`

For browser testing, see [End-to-End Testing](E2E_TESTING.md).
For mutation testing, see [Mutation Testing](MUTATION_TESTING.md).

## Coverage Engineering

The exact V8 provider version must match Vitest 5.1.2. Coverage includes TS/TSX
application source in `app`, `components` and `lib`, including untouched files.
Declaration files are excluded; test fixtures and generated files are outside
this source scope.

TEST-009 raises the original library minimums (80% statements/functions/lines,
70% branches) and introduces global and critical-file floors based on the
verified TEST-008 evidence. All four metrics are enforced:

| Coverage scope | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| All measured application source | 95% | 95% | 95% | 95% |
| Each library file | 90% | 90% | 90% | 90% |
| Dashboard | 95% | 95% | 95% | 95% |
| Each API proxy route file | 100% | 100% | 100% | 100% |

Global coverage includes the files covered by glob thresholds. The API client
tests complement selector/statistics tests and assert independent wire payloads.
The home page and root layout remain included in global coverage and have
dedicated component tests.

`npm run test:coverage` runs the entire Vitest suite and writes terminal
output plus `coverage/index.html`, `coverage/coverage-summary.json` and
`coverage/lcov.info`. Reports are regenerated and excluded from version control,
ESLint and TypeScript. The frontend CI job verifies and uploads them, including
available reports after a failure. A threshold violation fails the job.
Do not lower thresholds or add coverage ignore directives just to pass CI.

## Component and Security Regression Testing

TEST-006 exercises the real exported GET, POST, PUT and DELETE functions in
`app/api/tasks/[[...path]]/route.ts` with real NextRequest/Response objects
and mocked upstream fetch calls. A per-file Vitest Node environment avoids
using a simulated browser for server-side logic. Environment overrides are
restored after each case. The tests pass resolved route parameters directly;
they do not exercise Next.js routing, browser normalization or real HTTP.

Security regression tests assert the existing contract:

- Reject invalid IDs and multi-segment paths with 404, without calling upstream.
- Deny writes whose Sec-Fetch-Site value is cross-site, before reading the body.
- Preserve the existing GET and same-site write policy.
- Use only the configured upstream and a fixed tasks path; do not forward
  arbitrary request headers or query strings.
- Reject POST/PUT bodies above 32,768 UTF-8 bytes after reading the body.
- Set a ten-second AbortSignal timeout and redirect:error. Simulate an abort
  with an already-aborted signal; no live delay or redirect is exercised.
- Preserve upstream response status/body, handle 204 without a body, and
  return a generic 502 for fetch/body-read failures.

These are characterization/regression tests, not a penetration test or a
claim of production security. Missing Sec-Fetch-Site and same-site writes
are permitted by the current code. Fetch metadata is not authentication,
authorization or a complete CSRF defense. The body is buffered before the
size check, so the limit is not a streaming resource-exhaustion defense.
The configured API_ORIGIN must be trusted; upstream error bodies are passed
through as-is. Revisit these controls, method/path semantics and deployment
limits in the application-hardening mission. Backend validation and browser
E2E are separate layers. Never use real credentials or personal databases
in these tests.

Dashboard regressions cover refresh/toggle/delete failures, retries, pending
states, clearing nullable fields, cancellation and settling an initial request
after unmount. Native date-picker behavior is not simulated; only the input
value-change contract is tested. The app-shell suite renders the actual home
page and statically renders the root layout, checking metadata separately.

## Quality Gates

The initial testing foundation must preserve:

- Existing ESLint quality checks.
- TypeScript strict type checking.
- Production Next.js build.
- Compatible peer dependency resolution.
- Committed npm lockfile.
- Vitest execution, global and per-critical-file coverage thresholds in the existing frontend CI job.
- Isolated Playwright Chromium and Stryker mutation jobs, plus a final aggregate gate.
- Strict Node.js engine validation during CI installation.

## Future Work

- Expand unit and component test coverage, including independent expected API payloads.
- Review remaining UI defensive branch and equivalent mutant as behavior evolves.
- Expand Playwright E2E tests beyond Chromium and the isolated SQLite backend.
- Expand mutation scope after measuring a representative baseline for UI code.

## Verification Status

- TEST-003 baseline `970c3e8`: maintainer reported 18/18 frontend tests passing locally.
- TEST-004 `d88b417`: first automated Vitest execution passed 33/33 tests in 6 files, in 2.77 s. [CI run](https://github.com/One0/TaskFlow/actions/runs/50182732693).
- TEST-FIX-004 and TEST-FIX-005 `e0e89792cd1dfe53ea39005d6e0cf6f45076467e`: strict Node engine installation, restored documentation, 33/33 frontend tests in 2.70 s, 27 tests in each backend job, 100% backend coverage and all 7 checks passed. [CI run](https://github.com/One0/TaskFlow/actions/runs/50185021161).
- TEST-005 `5ce336611bee42233ab469f58e639505d146e5ec`: 45/45 frontend tests in 7 files, 4.37 s in CI; both backend jobs passed 27 tests, all 7 checks passed. All three library modules achieved 100% in all four coverage metrics. [CI run](https://github.com/One0/TaskFlow/actions/runs/50187826402).

| TEST-005 scope | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| All measured application source | 86.27% | 75% | 94.11% | 83.19% |
| Dashboard | 96.03% | 89.74% | 100% | 95.58% |
| API route handler | 0% | 0% | 0% | 0% |
| Each of the three library modules | 100% | 100% | 100% | 100% |

The maintainer's local JSON summary matched the CI terminal report. Of 30
uncovered branches, 22 were in the route handler and 8 in the dashboard.
The layout and page were unexecuted (zero branches to measure).

- TEST-006 `258cd5f3281871dfb76d80a7b73b67b824e7c4fe`: 87/87 Vitest
  tests in 11 files, all frontend gates passed, 27 backend tests with 100%
  coverage. Attempt 1 failed at the MySQL job's GitHub checkout, before tests;
  attempt 2 passed all 27 MySQL tests and all seven checks.
  [CI run, attempt 2](https://github.com/One0/TaskFlow/actions/runs/50376829725/attempts/2).

| TEST-006 scope | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| All measured application source | 99.34% | 97.50% | 100% | 100% |
| Dashboard | 99% | 96.15% | 100% | 100% |
| API route handler | 100% | 100% | 100% | 100% |
| Home page and root layout | 100% | 100% | 100% | 100% |
| Each library module | 100% | 100% | 100% | 100% |

- TEST-007: 14/14 cases passed in 18.1 s during package preparation with
  Playwright 1.66.1, Chromium 158.0.8127.0 and real Next.js/FastAPI/SQLite.
  The official Playwright Chromium download returned HTTP 403 in that
  environment, so an auxiliary Chromium binary and temporary verification
  configuration (video disabled) were used. The committed configuration
  requires the managed Chromium installation. The maintainer subsequently
  reported the standard macOS run: 14/14 cases in 9.4 s, with clean server
  shutdown. The seventh signed commit `fc63d6b6d6d3d2fc4fbb81151e5be962b6db7fee`
  matched the package exactly. All seven GitHub checks passed, including 87
  Vitest cases, unchanged V8 coverage, 27 backend cases (100%) and 27 MySQL
  cases. [CI run](https://github.com/One0/TaskFlow/actions/runs/50381298568).
  E2E was not yet enforced in CI at TEST-007.

- TEST-008: verified eighth signed commit
  `7d14ed1f3c973faefa1f8a380868723d674b4ba4` matched all 13 packaged files.
  Maintainer standard macOS run: 94/94 Vitest, 14/14 Playwright in 9.7 s,
  162/163 killed mutants (99.39%) in 48 s, zero known npm vulnerabilities.
  All seven GitHub checks passed; frontend 94/94, backend 27/27 with 100%
  coverage, MySQL 27/27. Frontend coverage: 99.34% statements, 99.16%
  branches (119/120), 100% functions and lines.
  [CI run](https://github.com/One0/TaskFlow/actions/runs/50387263309).
  [Mutation Testing](MUTATION_TESTING.md) explains the equivalent mutant.

- TEST-009: integrates E2E, mutation, report verification/upload and aggregate
  quality gate into CI; introduces the stricter floors above and five
  repository-policy regression test cases. The new GitHub workflow and rule
  settings must be verified after the ninth signed commit is pushed. See
  [CI Testing Integration](CI_TESTING_INTEGRATION.md).
