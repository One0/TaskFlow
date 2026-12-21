# CI Testing Integration & Final Quality Gate — TEST-009

Mission 011 — The Testing Architect. Base: PR #12, eighth signed commit
`7d14ed1f3c973faefa1f8a380868723d674b4ba4`, verified on GitHub.

## Architecture

```mermaid
flowchart TD
    Event[Pull request / main push / manual dispatch]
    Event --> B[backend]
    Event --> DB[mysql-integration]
    Event --> F[frontend]
    Event --> E[playwright]
    Event --> M[mutation]
    B --> G[quality-gate]
    DB --> G
    F --> G
    E --> G
    M --> G
    G --> R[All five results must be success]
```

The existing three job identifiers, trigger events, concurrency cancellation,
Node 22/Python 3.13, uv 0.13.17, npm/uv lockfiles and audit semantics are
preserved. Two independent test jobs run in parallel on separate GitHub-hosted
Ubuntu runners. The final job has no checkout and no token permissions.
It always evaluates all prerequisite results when scheduled, rejects every
non-success value (including skipped or cancelled), writes a summary table,
and exits nonzero on any failure. A cancelled workflow cannot approve a PR.
CodeQL is separate from this workflow and must be checked separately.

| Job | Required controls | Verified TEST-008 baseline |
|---|---|---|
| backend | Tracked-file policy + 5 policy regression cases; uv locked audit/install, Ruff, pytest -W error, branch coverage ≥80% | 27/27, 100% |
| mysql-integration | Disposable MySQL 8.4 service; locked Python install, pytest -W error | 27/27 (same suite on MySQL) |
| frontend | Locked npm audit/install; lint, typecheck, coverage, production build | 94/94 |
| playwright | Locked dependencies, Chromium, Firefox and WebKit + OS libraries, isolated FastAPI/Next.js/SQLite, no retries | 14/14 on macOS, 9.7 s |
| mutation | Locked dependencies, Stryker per-test coverage; mutation score ≥98% | 162/163, 99.39% |
| quality-gate | All five jobs must finish successfully | New in TEST-009 |

The baseline CI run [50387263309](https://github.com/One0/TaskFlow/actions/runs/50387263309)
passed all three then-existing CI jobs and four CodeQL checks. Playwright and
Stryker were previously local only; their new GitHub results are pending.

## Enforced frontend floors

| Scope | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| Global application source | 95% | 95% | 95% | 95% |
| Each library file | 90% | 90% | 90% | 90% |
| Dashboard | 95% | 95% | 95% | 95% |
| Each API proxy route file | 100% | 100% | 100% | 100% |

The TEST-008 actual global metrics were 99.34% statements, 99.16% branches,
100% functions and lines. The API proxy has 100% on all metrics, the dashboard
98.71% branches, and every library file 100%. The original per-library floor
of 80% / 70% branches is strengthened, not removed; no source is excluded.
The 98% mutation gate remains unchanged, with the equivalent null/undefined
mutant retained. Backend coverage floor remains 80% including branches.

## Artifacts

The five test jobs check for the expected nonempty report files before
succeeding. On failure, a separate upload step attempts to preserve any
available reports; no report may exist if setup failed before tests. A
warning for missing failure evidence does not erase the original error.
Missing artifacts are errors when preceding steps succeeded. Cancelled runs
do not upload. Artifact upload errors fail otherwise successful jobs. Names contain the workflow attempt to avoid replacing older evidence on
rerun. Retention is 14 days (subject to repository limits).

| Artifact name prefix | Generated files |
|---|---|
| backend-reports | coverage.xml, htmlcov/index.html, test-results/junit.xml |
| mysql-integration-report | test-results/mysql-junit.xml |
| frontend-coverage | coverage/index.html, coverage-summary.json, lcov.info |
| playwright-reports | playwright-report/index.html, test-results/junit.xml, screenshots/traces/video on failure |
| mutation-reports | reports/mutation/index.html and mutation.json |

Open Actions → CI → selected run → Artifacts. Extract the archive in a local
temporary directory to inspect HTML and JSON; use `npx playwright show-trace`
with an extracted failure trace. Reports can include test payloads and source;
use only synthetic data. No arbitrary workspace, environment, databases,
credentials or hidden files are uploaded. Report directories are Git-ignored,
excluded from build contexts, and rejected by the tracked-file policy even
when force-added. Generated artifacts are not committed.

## Workflow security and reproducibility

- Read-only `contents` workflow permissions; empty permissions for the gate.
  Checkout credentials are not persisted. No secrets passed to E2E or mutation.
- No `pull_request_target`, deployment, repository write permission, or
  user-controlled expressions interpolated into shell commands. Gate results
  are passed via fixed environment variables and compared as quoted strings.
- Every external action is pinned to a full commit SHA. New upload action:
  `actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9`
  ([v7.0.2](https://github.com/actions/upload-artifact/releases/tag/v7.0.2)).
  Its inputs were reviewed against the pinned action metadata.
- E2E uses a fresh loopback SQLite database, real migrations and one worker,
  not MySQL/production credentials. The separate MySQL job retains its
  disposable service. Mutation remains scoped to four source files.
- Cache only the npm download cache via setup-node, not node_modules or reports.
  Each runner does a locked strict install. Existing security overrides,
  production dependency versions, API contracts and database schema are unchanged.
- CodeQL and dependency audits are complementary controls, not proof of security.
  Gitleaks remains a manual staged/history check; the tracked-file policy is a
  path policy, not a content scanner. No branch protection or secret permissions
  were edited by this source change.
- OS runner images, runtime patch selections and MySQL image tag can drift;
  container digest pinning, wider E2E browser coverage and ESLint migration
  are independent follow-ups.

## Local verification and publishing

From the repository root:

```bash
python3 scripts/check_tracked_files.py
python3 -m unittest discover -s scripts/tests -v
actionlint
git diff --cached --check
gitleaks git --staged --redact .
```

Backend, with an isolated SQLite test database:

```bash
cd backend
uv lock --check
uv audit --locked
uv sync --locked --extra dev --python 3.13
uv run --locked --extra dev ruff check .
env -u TEST_DATABASE_URL uv run --locked --extra dev pytest -q -W error \
  --cov=app --cov-branch --cov-report=term-missing --cov-fail-under=80 \
  --cov-report=xml:coverage.xml --cov-report=html:htmlcov \
  --junitxml=test-results/junit.xml
cd ..
```

Frontend:

```bash
cd frontend
npm ci --strict-peer-deps --engine-strict
npm audit --audit-level=high
npm audit --omit=dev
npm run lint
npm run typecheck
npm run test:coverage
npm run build
npm run test:mutation
npx playwright install chromium firefox webkit
npm run test:e2e
cd ..
```

Linux CI additionally installs browser OS dependencies with the local
Playwright CLI (`npm exec --no -- playwright install --with-deps chromium firefox webkit`).
The canonical workflow is `.github/workflows/ci.yml`. Local tests and static
validation cannot reproduce a hosted CI run or its artifact service.

## Preparation verification (2026-12-18)

- Strict frontend install and full/production npm audits: zero known
  vulnerabilities; locked uv audit: zero known vulnerabilities in 37 packages.
- Vitest: 94/94 with the new coverage floors; actual global coverage remains
  99.34% statements, 99.16% branches, 100% functions and lines. A controlled
  negative run omitted the API proxy test file and correctly exited nonzero
  with both global and route-specific coverage failures; all source/tests
  remained unchanged.
- Backend SQLite: 27/27, 100% coverage; XML, HTML and JUnit verified nonempty.
  Prior MySQL 27/27 was verified on TEST-008 CI; no new local MySQL run.
- Stryker with CI=true: 162/163 killed (99.39%), one equivalent survivor,
  no timeouts, uncovered mutants or errors; HTML/JSON verified nonempty.
- Playwright: standard browser download in the preparation environment returned
  HTTP 403. All 14 cases then passed in 17.8 s using an auxiliary Chromium
  158.0.8127.0 binary, temporary executable override and video disabled.
  Standard config is unchanged; the maintainer's preceding standard macOS run
  was 14/14. Managed Linux browser download, failure video and artifact
  upload must still be verified by the new GitHub workflow.
- ESLint, TypeScript, production build, Ruff, tracked-file policy, 5 policy
  tests and actionlint passed. The Bash aggregate gate was exercised against
  21 synthetic result combinations: success, failure, cancellation, skip and
  empty result for each job. Gitleaks 8.30.1 passed for the staged patch (not
  the complete remote history). No hosted CI or repository ruleset changes
  were made during preparation.

## Required-check activation and merge checklist

1. Confirm PR #12 targets main and the ninth commit is SSH-verified.
2. Wait for all six CI jobs plus the four existing CodeQL checks. Inspect
   the actual test step output, artifact files and quality-gate summary.
3. In repository Settings → Rules → Rulesets → Protect main (or the existing
   protection interface), keep signed commits, pull requests, existing
   required checks and CodeQL requirements. Add the newly observed
   `quality-gate` check as required, using the exact label GitHub displays.
   Optionally require the two independent new jobs as well. Do not disable
   existing protections or add bypass actors. Requires repository admin access;
   the change is intentionally not automated by PR code.
4. Review the final diff, refresh the PR description and confirm no unexpected
   files, secret findings, open security/regression concerns or conflicts.
5. Merge only after all required checks are green and review is complete.
   Verify the merge and main-branch CI before declaring Mission 011 complete.

The workflow implementation is not itself a successful GitHub run. Do not
claim the ninth commit, artifact upload, branch protection activation or
final merge has succeeded until observed.
