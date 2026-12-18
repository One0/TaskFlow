# CI hardening

## Required checks

The existing `backend`, `mysql-integration`, and `frontend` job identifiers are retained. TEST-009 adds `playwright`, `mutation`, and `quality-gate`. See [CI Testing Integration](engineering/CI_TESTING_INTEGRATION.md). The workflow has read-only contents permissions, disables checkout credential persistence, and pins external actions to reviewed full commit SHAs. Python uses uv 0.13.17; its lockfile must be current. Node 22 remains the application runtime; action runners use Node 24.

## Local verification

Run in the repository root with a clean development environment. Never point `TEST_DATABASE_URL` at a production or personal database. The MySQL CI service is disposable.

```sh
python3 scripts/check_tracked_files.py
python3 -m unittest discover -s scripts/tests -v
(
  cd backend &&
  unset TEST_DATABASE_URL &&
  uv lock --check &&
  uv audit --locked &&
  uv sync --locked --extra dev --python 3.13 &&
  uv run --locked --extra dev ruff check . &&
  uv run --locked --extra dev pytest -q \
    -W error \
    --cov=app \
    --cov-branch \
    --cov-report=term-missing \
    --cov-fail-under=80
)
(cd frontend && npm audit --audit-level=high && npm ci --no-audit --strict-peer-deps --engine-strict && npm run lint && npm run typecheck && npm run test:coverage && npm run build && npm run test:mutation && npm run test:e2e)
```

The initial coverage threshold is 80% combined statement and branch coverage of `app`. Measure the baseline; add targeted tests if it is below the gate. Do not silently lower the threshold or omit source modules to make CI pass. MySQL integration tests are a separate required job.

Python auditing uses uv's network-dependent native audit of locked dependencies. npm auditing fails on high or critical findings; lower-severity findings remain visible and should be triaged. No scanner proves absence of vulnerabilities. Do not bypass an audit failure without a documented, scoped, reviewed exception and remediation plan.

## Local verification baseline

Verification date: 2026-12-17

| Quality control | Result |
|---|---|
| Python | 3.13.18 |
| Backend tests | 27 passed |
| Statement coverage | 100% |
| Branch coverage | 100% |
| Statements covered | 124/124 |
| Branches covered | 8/8 |
| Ruff | Passed |
| Strict pytest warnings policy | Passed |
| Python dependency audit | No known vulnerabilities in 37 packages |
| SQLite resource cleanup | Passed |
| Frontend production build | Passed |
| npm dependency audit | No known vulnerabilities |
| Local commit signatures | Verified |

The SQLite connection cleanup issue was resolved by using a temporary file-based database in the application startup test and ensuring SQLAlchemy engine disposal through a finally block.

ESLint 10 migration was evaluated and reverted because of incompatible peer dependency declarations in upstream plugins. The compatible ESLint 9 dependency tree is retained temporarily.

These results represent local verification and do not replace GitHub Actions verification or a comprehensive application security audit.

## Secrets and settings review (manual release gate)

- Inspect the final diff and lockfiles. Do not commit credentials, private keys, or database exports.
- Install Gitleaks from a trusted source (e.g. Homebrew), record its version, and run `gitleaks git --redact --log-opts="--all" .` from the repository root. Scan staged changes before committing with `gitleaks git --staged --redact .`. Review findings in private; never publish raw secrets in logs. Rotate any confirmed exposed credential before remediation of history.
- Confirm GitHub secret scanning, push protection and private vulnerability reporting are enabled if available; check open alerts manually. The filename policy does not scan file contents or history.
- Verify `Protect main` remains active and requires signed commits, PRs and the existing required checks, with no bypass actors. After the first successful TEST-009 run, add the new aggregate `quality-gate` check (and optionally the separate Playwright/mutation checks) to the ruleset; retain CodeQL requirements. Do not remove existing protections or merge before checking the new result. Workflow YAML cannot edit repository rulesets by itself.
- Check CodeQL/Dependabot results; assess any major dependency upgrades separately. Dependabot uses the uv ecosystem to keep `uv.lock` aligned.
- The MySQL service credentials in CI are intentionally disposable. Application secrets must be set outside Git. Do not expose TaskFlow publicly without authentication and authorization.

## Scope

This change does not pin the MySQL container digest, the OS runner image, or every build tool dependency. It does not harden production Docker images or replace a security audit. Those are follow-up items. CI results and local scans must be recorded before release; this document does not assert that they passed.
