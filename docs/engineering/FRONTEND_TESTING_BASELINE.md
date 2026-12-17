# Frontend Testing Baseline

## Mission

Mission 011 — The Testing Architect

Scope: TEST-001, TEST-002 and TEST-003.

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

The initial testing foundation intentionally preserves the production application architecture.

Future refactoring must be protected by regression tests.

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

- Unit tests: 5.
- Dashboard baseline component tests: 2.
- Dashboard interaction tests: 11.
- Total frontend test cases: 18.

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

- `npm ci --strict-peer-deps`
- `npm test`
- `npm run test:unit`
- `npm run test:components`
- `npm run test:watch`

## Quality Gates

The initial testing foundation must preserve:

- Existing ESLint quality checks.
- TypeScript strict type checking.
- Production Next.js build.
- Compatible peer dependency resolution.
- Committed npm lockfile.

## Future Work

- Extract task selectors and statistics.
- Expand unit and component test coverage.
- Introduce user interaction testing.
- Add frontend coverage reporting.
- Introduce isolated Playwright end-to-end tests.
- Integrate frontend tests into GitHub Actions.

## Verification Status

Local verification is required before committing this testing foundation.

This document defines the test strategy and inventory; it does not claim that unexecuted tests have passed.