# Verification report

## Authoring environment results

| Check | Result |
| --- | --- |
| Backend API and migration tests, Python 3.13 / SQLite | PASS — 13 tests |
| TypeScript syntax transpilation (global TypeScript, no dependency resolution) | PASS — 6 source files |
| Frontend dependency installation and production build | NOT RUN — npm registry unavailable |
| Frontend lint and full TypeScript typecheck | NOT RUN — dependencies unavailable |
| MySQL 8.4 integration tests | NOT RUN locally — no MySQL service or PyMySQL |
| Docker Compose build and runtime | NOT RUN — Docker unavailable |
| GitHub Actions | CONFIGURED, not executed in this environment |

No CI status or production readiness is claimed. The CI workflow is configured to exercise MySQL, backend checks, and frontend checks on GitHub. Results must be reviewed before release. Dependency lockfiles are absent because package registries are inaccessible; see README.

## Manual browser smoke test

With both servers running and a dedicated development database:

1. Open the dashboard and verify empty state (if no tasks exist) and zero progress.
2. Create `Review PR` with High priority and a date. Verify the total and To Do counts.
3. Edit it to In Progress and add a description. Refresh the page and verify persistence.
4. Search by title and description, then test matching and nonmatching filters.
5. Mark it done using the checkbox. Confirm the progress percentage updates.
6. Reopen the task; verify completion counts decrease.
7. Delete it after confirmation and refresh. Confirm it remains deleted.
8. Check keyboard navigation, focus indicators, narrow viewport and error messages.
9. Stop the API, use Refresh and confirm a useful error appears. Restart the API and retry.
10. Restart the stack normally, without removing volumes; confirm saved tasks remain.

## Automated MySQL integration (optional locally)

Create a separate `taskflow_test` schema and a dedicated account with schema-scoped migration/CRUD privileges, then run `TEST_DATABASE_URL` with that database only. The test suite migrates and writes to the selected schema. Do not use any existing application or production database.
