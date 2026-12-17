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