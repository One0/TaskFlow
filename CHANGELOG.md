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