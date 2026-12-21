# Verification Report

## v0.2.0 · Aurora

[PR #14](https://github.com/One0/TaskFlow/pull/14) merged as bd5282141352bfaef7ae3f3fc0ef598441579e2c.

### Acceptance record

The following checks cover the release candidate on 2026-12-21, before this documentation update.
The tested Git tree was `a1c443cb9eb7e31d06e3f8ee085bfd0e96d3d8f8`.

| Evidence | Result |
| --- | --- |
| Maintainer on macOS | QA-001 through QA-012 and MySQL persistence reported passed |
| Local backend | Python 3.13.18, locked sync, Ruff and 28 pytest tests passed |
| Local frontend | ESLint, TypeScript, 255 Vitest tests across 36 files and production build passed |
| Frontend coverage | 100% statements, branches, functions and lines in the measured scope |
| Repository | Tracked-file policy, 5 policy tests and whitespace checks passed |
| Dependency review | Local uv and npm audits reported no known vulnerabilities |
| Isolated production E2E | 49 Chromium cases and 1 emulated touch smoke test passed on disposable SQLite |

An initial E2E run imported an older editable backend package. The rerun explicitly loaded this
candidate's API. CI runs the complete browser matrix, MySQL integration and mutation checks.
Local installation reported deprecated ESLint 9 and a blocked optional fsevents install script.
The audit command in uv was marked experimental.

See the [Aurora release](https://github.com/One0/TaskFlow/releases/tag/v0.2.0) for the release PR,
exact merge commit, CI links, signature checks and release assets. The release page becomes
available after publication. This application remains local and single-user.

## Historical verification · v0.1.1

The results below cover v0.1.1 only. For Aurora, see the [acceptance record](#acceptance-record).

| Property | Value |
|---|---|
| Product | TaskFlow |
| Target release | v0.1.1 |
| Verification date | 2026-12-17 |
| Verified commit | 93bcabcd2bad24ed4983d773dbe394d715d861f6 |
| Pull request | #11 |
| Local platform | macOS |
| Python | 3.13.18 |
| Next.js | 16.5.3 |
| CI platform | Linux |

### Automated Verification

| Quality Gate | Result |
|---|---|
| GitHub status checks | 7/7 passed |
| SQLite test job | 27/27 passed |
| MySQL integration job | 27/27 passed |
| Backend statement coverage | 100% |
| Backend branch coverage | 100% |
| Statements covered | 124/124 |
| Branches covered | 8/8 |
| Ruff | Passed |
| Strict pytest warnings policy | Passed |
| Python dependency audit | No known vulnerabilities reported in 37 packages |
| npm dependency audit | No known vulnerabilities reported |
| Strict npm peer dependencies | Passed |
| ESLint | Zero warnings |
| TypeScript typecheck | Passed |
| Next.js production build | Passed |
| CodeQL | No new alerts reported for changed code |
| Tracked-file policy | Passed |
| Python dependency lockfile | Validated |
| npm dependency lockfile | Validated |

### Version Consistency

The backend, frontend, API, UI, version-dependent tests, product documentation and application lockfile metadata have been aligned with version 0.1.1.

The version alignment was verified against the committed source files.

### Manual Smoke Test Results

The following scenarios were executed locally and reported as passed by the maintainer.

| Scenario | Result |
|---|---|
| Backend and frontend startup | PASS |
| Health endpoint returns HTTP 200 | PASS |
| Task creation with priority and due date | PASS |
| Task editing | PASS |
| In Progress status | PASS |
| Task completion | PASS |
| Task reopening | PASS |
| Search and filtering | PASS |
| Completion statistics | PASS |
| Persistence after page refresh | PASS |
| Task deletion | PASS |
| Backend unavailability handling | PASS |
| Responsive layout and keyboard navigation | PASS |
| Persistence after application restart | PASS |

**Result: 14/14 manual smoke test scenarios passed.**

### Repository Security

- Protected main branch with signed commit requirements.
- Full-SHA pinning of external GitHub Actions.
- Read-only workflow contents permissions.
- Disabled checkout credential persistence.
- Automated dependency vulnerability audits.
- Automated tracked-file security policy.
- Local Gitleaks history scan reported no detected secrets.
- Local Gitleaks staged documentation scan reported no detected secrets.
- Local Actionlint validation reported no errors.

Final staged changes and repository security settings must be reviewed before publication.

### CI Evidence

Release preparation baseline:

https://github.com/One0/TaskFlow/actions/runs/50138155093

CI hardening baseline:

https://github.com/One0/TaskFlow/actions/runs/50104953169

Post-merge verification must be completed against the final release commit before creating the signed release tag.

## Repeating Manual Verification

Use a dedicated development database.

1. Open the dashboard and verify the empty state.
2. Create a task with high priority and a due date.
3. Edit its description and status.
4. Verify search and filtering.
5. Mark the task completed and check progress metrics.
6. Reopen the task.
7. Refresh the browser and verify persistence.
8. Delete the task and verify that it remains deleted.
9. Check responsive layout and keyboard navigation.
10. Stop and restart the API to verify error handling.
11. Restart the application and verify saved data.

## Verification Limitations

- Backend coverage measures the application package, not the entire system.
- Manual smoke tests do not replace automated frontend end-to-end testing.
- Docker Compose application runtime is not independently verified.
- Dependency audits and static analysis do not guarantee the absence of vulnerabilities.
- TaskFlow does not implement authentication or authorization.
- Unrestricted public deployment is not supported.

## Automated MySQL Integration

Local integration tests must use an isolated test schema and dedicated database account.

Never configure TEST_DATABASE_URL to point to a personal, production or unrelated application database. The test suite performs migrations and writes to the selected schema.
