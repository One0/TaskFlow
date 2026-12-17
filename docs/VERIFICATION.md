# Verification report

## Verified CI baseline

Verification date: 2026-12-17

Baseline commit: `8352e199eb2955379f7d68c0816f853054f90ee1`

| Verification | Result |
|---|---|
| GitHub status checks | 16/16 passed |
| SQLite test job | 27 passed |
| MySQL integration job | 27 passed |
| Statement coverage | 100% |
| Branch coverage | 100% |
| Ruff | Passed |
| Strict pytest warnings policy | Passed |
| ESLint | Zero warnings |
| TypeScript typecheck | Passed |
| Next.js production build | Passed |
| Python dependency audit | No known vulnerabilities reported |
| npm dependency audit | No known vulnerabilities reported |
| CodeQL analysis | Passed |
| Tracked-file policy | Passed |
| Dependabot configuration | Validated |
| Dependency lockfiles | Committed |

The CI baseline was verified after merging pull request #9.

## Verification limitations

- Full manual browser smoke testing requires confirmation.
- Docker Compose application runtime is not yet independently verified.
- Frontend automated behavioral and end-to-end testing is planned.
- Dependency audits and static analysis do not guarantee the absence of vulnerabilities.
- Backend coverage measures the `app` package, not the entire system.
- TaskFlow is intended for local, single-user operation and is not ready for unrestricted public deployment.

## CI evidence

https://github.com/One0/TaskFlow/actions/runs/50104953169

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
