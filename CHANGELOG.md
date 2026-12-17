# Changelog

All notable changes are documented here. This project follows Semantic Versioning.

## [0.1.0] - 2026-12-17

### Added

- Responsive personal task dashboard with CRUD, search, filters and completion metrics.
- FastAPI endpoints, typed schemas, MySQL ORM and initial Alembic migration.
- Backend integration tests with SQLite and a MySQL CI service configuration.
- Native development instructions and optional Compose environment.
- GitHub CI, issue templates, PR template, Dependabot and project governance documents.

### Known limitations

- Single-user local application, without authentication.
- Frontend build, MySQL integration and Docker runtime await verification in a dependency-enabled environment.
- Initial dependency lockfiles must be generated before a reproducible release.

## [Unreleased]

### Added

- Automated Python and npm dependency vulnerability audits.
- Backend statement and branch coverage reporting.
- Minimum backend coverage quality gate of 80%.
- Fourteen additional backend tests.
- Automated tracked-file security policy.
- Repository security verification documentation.

### Changed

- Upgraded GitHub Actions to Node.js 24-based versions.
- Pinned external GitHub Actions to full commit SHAs.
- Pinned uv to version 0.13.17 in CI.
- Enforced zero ESLint warnings.
- Enabled strict pytest warning handling.
- Migrated Dependabot configuration from pip to uv.

### Fixed

- Resolved the PostCSS ESLint configuration warning.
- Fixed SQLite connection cleanup in application startup tests.
- Ensured SQLAlchemy engine disposal through application lifespan cleanup.
- Restored compatible ESLint dependencies after evaluating ESLint 10.

### Security

- Disabled GitHub Actions checkout credential persistence.
- Extended gitignore rules to protect private keys and database exports.
- Added repository file protection checks.

## [0.1.1] - 2026-12-17

First official GitHub Release, including CI hardening and repository security improvements.

### Added

- Automated Python and npm dependency vulnerability audits.
- Reproducible application dependency lockfiles.
- Backend statement and branch coverage reporting.
- Fourteen additional backend tests, bringing the total to 27.
- Automated tracked-file security checks.
- Documented release and security verification procedures.

### Changed

- Upgraded GitHub Actions to Node.js 24-based releases.
- Pinned external actions to full commit SHAs.
- Pinned uv to version 0.13.17 in CI.
- Enforced strict ESLint and pytest quality gates.
- Enabled strict npm peer dependency resolution.
- Migrated Dependabot from pip to uv.

### Fixed

- Backend linting and dependency installation failures.
- PostCSS configuration warning.
- SQLite connection cleanup.
- SQLAlchemy application lifespan resource management.
- ESLint dependency compatibility.
- GitHub Actions command formatting.

### Security

- Disabled checkout credential persistence.
- Strengthened branch protection and signed commit requirements.
- Extended private-file and database export protection.
- Added automated dependency audits.

### Known limitations

- Local, single-user application without authentication or authorization.
- ESLint 10 migration remains deferred due to upstream compatibility.
- Docker images and all build-time dependencies are not fully pinned.
- Automated frontend end-to-end testing is planned.