# Changelog

All notable changes to TaskFlow are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.2.0] - 2026-12-21

### Release highlights

- Plan work across Today and Upcoming, preview Smart Balance suggestions and undo changes.
- Explore the [sample workspace](docs/aurora/README.md) and review activity in Completed and Analytics.

### Fixed

- Preserve international text entry in workspace search and respect AltGraph.
- Restore the Upcoming Smart balance card and interactive seven-day comparison.

- Reject outdated dashboard updates and deletes while retaining editor drafts on conflict.
- Align command labels with their accessible names.

### Added

- Return a task revision and accept an optional X-Task-Revision write precondition.
- Exercise production builds, accessibility, browser compatibility and conflict recovery in CI.

- Improve field, checkbox and keyboard focus contrast in the adaptive workspace.
- Navigate with a tablet rail, phone dock and searchable command palette.
- Keep editor focus, confirm discarded changes and undo a task status change after checking the latest record.
- Inspect upcoming workload from Today and follow system reduced-motion settings.

- Inspect Analytics metrics, priorities and dates, edit weekly capacity and use Smart Balance with preview and undo.
- Open weekly planning from Overview or Today and create a task for a selected day.

- View global progress, in-progress and overdue counts, status distribution and seven-day workload against daily capacity in Analytics.

- Show workspace progress, seven local update days and all-date priority counts in Completed.
- Confirm a visible selection, retry unconfirmed status changes and undo the last confirmed reopen operation.

- Browse completed tasks by local update day, filter history and reopen individual tasks with their original deadlines.

- Open a day from the workload chart with keyboard focus and test week navigation, drag confirmation and mobile undo.

- Preview proposed dates, adjust selections and retry or undo confirmed plan changes.

- Calculate deterministic Smart Balance proposals for eligible tasks within the selected seven days.

- Drag the Move control to another day or activate it with keyboard or touch. Confirm the date before saving.

- Navigate upcoming weeks and create tasks on any day, including empty days.

- Show seven days of unfiltered Upcoming workload with a daily limit and overload warnings.

- Group upcoming open tasks by due date, starting tomorrow. Sort within
  days, add a task for a selected date and move tasks between groups by
  editing or rescheduling. Keep full upcoming counts while filtering.

- See daily progress in Today and filter the list with status counts.
  New tasks in Today start with an editable local due date. Open drafts
  keep their date across midnight. Empty days, filtered lists and failed
  loads have separate recovery actions.

- Compare open tasks before and after a seven-day plan in Overdue Review.
  Apply dates explicitly, inspect each result, retry unconfirmed changes
  and undo confirmed writes from the latest plan in the current page.

- Suggest dates in Overdue Review for the next seven calendar days.
  Set a daily limit, optionally skip weekends and adjust individual rows.
  Preserve manual dates and show which tasks have no available slot.

- Review overdue tasks oldest first, draft multiple dates and compare the
  proposed changes with original deadlines before discarding the local draft.
  No task data is written during review.

- Reschedule a task from its deadline badge. Preview other open tasks for
  today, tomorrow, a week ahead or a custom date, or remove the deadline.
  Keep the draft after failed saves and detect stale dates before writing.

- Toggle Due Now from any workspace view to focus on open tasks due today
  or earlier. Preserve filters, sorting and the previous destination.
- Add an optional F shortcut, separate empty states and regression tests
  for local midnight, keyboard handling and confirmed task changes.

- Show local calendar deadlines with icons, text and exact dates. Open
  overdue tasks show the number of days late. Completing a task clears
  the warning and preserves its due date.
- Verify deadline changes across midnight, daylight saving transitions,
  leap years, mobile edits, completion and reopening.

- Sort the visible task list by creation time, due date, priority, title
  or status in either direction. Default order restores the current
  collection order. Undated tasks stay last for both due-date directions.
- Regression tests for equal keys, calendar days, sub-millisecond creation
  times, combined filters and mobile editing while a sort is active.

- Aurora V3 workspace navigation with six task views, live counts,
  priority shortcuts, an accessible mobile menu and a local-day rollover.
- Regression tests for calendar boundaries, keyboard navigation, draft
  retention and status synchronization across task views.

- Vitest-based frontend testing infrastructure.
- React Testing Library and jsdom integration.
- Initial unit tests for task defaults and input conversion.
- Dashboard component tests for empty and error states.
- Frontend test execution and watch-mode scripts.
- Network request mocking for isolated frontend tests.
- Frontend testing baseline documentation.
- Testing Library user-event integration.
- Reusable task fixture factory for frontend tests.
- Eleven dashboard interaction regression tests covering
  CRUD, keyboard input, validation, filters and error recovery.
- Fourteen unit tests for task selectors and statistics.
- Dashboard regression test for global statistics under active filters.
- Automatic Vitest execution in the existing frontend CI job.
- V8 frontend coverage reports in terminal, HTML, JSON summary and LCOV formats.
- Ten API client contract and error-handling tests with mocked fetch.
- Two additional domain boundary tests for filtering and progress rounding.
- Twenty-nine route-handler regression tests for path validation, request boundaries,
  upstream response handling and failure isolation.
- Ten dashboard regression tests for failed operations, pending states, retries,
  nullable fields, stale requests and cancellation.
- Three app-shell tests covering the home page and root layout.
- Introduced the initial 14 Chromium browser and HTTP cases, then added workspace regressions and cross-browser smoke tests.
- Disposable SQLite backend launcher using the existing FastAPI app and Alembic migrations.
- HTML and JUnit E2E reports, with failure traces, screenshots and videos.
- StrykerJS mutation testing of task libraries and the API proxy, with terminal,
  HTML and JSON reports and a 98% local mutation-score gate.
- Seven new regression tests for exact display labels and multi-task isolation.
- Dedicated Playwright and Stryker CI jobs and an aggregate all-jobs quality gate.
- Attempt-scoped CI report artifacts for coverage, JUnit, browser failures
  and mutation reports, with a 14-day retention period.
- Five regression cases for the repository tracked-file policy.

### Changed

- Split the dashboard into a workspace hook and controlled views. Apply the
  95% per-file dashboard thresholds to every extracted module. See the
  [Mission 012 plan](docs/engineering/PRODUCTIVITY_ENGINE.md).

- Aligned supported Node.js versions with the frontend
  testing dependencies and jsdom engine requirements.
- Updated frontend testing documentation and prerequisites.
- Extracted pure task filtering and statistics functions from the dashboard.
- Enabled strict Node.js engine validation during CI installation.
- Enforced per-file coverage thresholds for frontend library modules in CI.
- Excluded generated coverage reports from Git, ESLint and TypeScript checks.
- Recorded verified TEST-005 coverage and documented the current limits of
  the API route handler's security controls.
- Recorded the verified TEST-006 baseline and successful MySQL CI rerun.
- Excluded generated Playwright reports and test artifacts from Git, Docker,
  ESLint and TypeScript; existing CI and Vitest gates remain unchanged.
- Recorded the verified TEST-007 CI and maintainer-reported managed Chromium run.
- Excluded generated mutation reports and sandboxes from Git and build/lint inputs.
- Scoped development dependency overrides for Stryker's vulnerable minimatch
  and qs transitive dependencies; production dependency versions unchanged.
- Enforced 95% global frontend coverage, 90% per library file, 95% dashboard
  and 100% per API proxy route file; retained the 98% mutation and 80% backend gates.
- Reject generated reports and mutation sandboxes even when force-added.
- Documented the optional revision header for updates and deletes in the [API reference](docs/API.md#conditional-writes).
- Recorded the eighth signed commit's verified CI and reported macOS tests.

## [0.1.1] - 2026-12-17

First official GitHub Release, including CI hardening, repository security improvements and release preparation.

### Added

- Inspect Analytics metrics, priorities and dates, edit weekly capacity and use Smart Balance with preview and undo.
- Open weekly planning from Overview or Today and create a task for a selected day.

- Automated Python and npm dependency vulnerability audits.
- Committed Python and npm dependency lockfiles.
- Backend statement and branch coverage reporting.
- Minimum backend coverage quality gate of 80%.
- Fourteen additional backend tests, bringing the total to 27.
- Automated tracked-file security policy.
- Repository security verification documentation.
- Documented signed release process.
- Manual browser smoke test verification report.

### Changed

- Upgraded GitHub Actions to Node.js 24-based releases.
- Pinned external GitHub Actions to full commit SHAs.
- Pinned uv to version 0.13.17 in CI.
- Enforced zero ESLint warnings.
- Enabled strict pytest warning handling.
- Enabled strict npm peer dependency resolution.
- Migrated Dependabot configuration from pip to uv.
- Updated installation instructions to use locked dependencies.
- Aligned backend, frontend, API, UI and package versions with 0.1.1.

### Fixed

- Backend linting and dependency installation failures.
- PostCSS ESLint configuration warning.
- SQLite connection cleanup in application startup tests.
- SQLAlchemy engine disposal during application shutdown.
- ESLint dependency compatibility.
- GitHub Actions multiline command formatting.
- Workflow trailing whitespace.
- Outdated installation and verification documentation.

### Security

- Disabled GitHub Actions checkout credential persistence.
- Strengthened branch protection and signed commit requirements.
- Extended gitignore rules to protect private keys and database exports.
- Added repository file protection checks.
- Established dependency auditing and secret-scanning procedures.

### Verification

- 27 backend test cases passed in both SQLite and MySQL CI jobs.
- 100% backend statement and branch coverage.
- All 14 manual browser smoke test scenarios passed.
- Frontend lint, TypeScript checks and production build passed.
- Dependency audits reported no known vulnerabilities.
- CodeQL analysis passed.

### Known limitations

- Local, single-user application without authentication or authorization.
- ESLint 10 migration remains deferred due to upstream plugin compatibility.
- The uv audit command remains experimental.
- Docker images and all build-time dependencies are not fully pinned.
- Docker Compose runtime verification remains a follow-up task.
- Comprehensive automated frontend testing is planned.

## [0.1.0] - 2026-12-17

Historical initial project tag, created before CI stabilization and hardening. No official GitHub Release was published for this version.

### Added

- Inspect Analytics metrics, priorities and dates, edit weekly capacity and use Smart Balance with preview and undo.
- Open weekly planning from Overview or Today and create a task for a selected day.

- Responsive personal task dashboard with CRUD, search, filters and completion metrics.
- FastAPI endpoints, typed schemas, MySQL ORM and initial Alembic migration.
- Backend integration tests with SQLite and a MySQL CI service configuration.
- Native development instructions and optional Compose environment.
- GitHub CI, issue templates, PR template, Dependabot and project governance documents.

### Known limitations

- Single-user local application, without authentication.
- Frontend build, MySQL integration and Docker runtime await verification in a dependency-enabled environment.
- Initial dependency lockfiles must be generated before a reproducible release.

[Unreleased]: https://github.com/One0/TaskFlow/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/One0/TaskFlow/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/One0/TaskFlow/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/One0/TaskFlow/tree/v0.1.0
