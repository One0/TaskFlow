# Contributing to TaskFlow

Thank you for helping improve TaskFlow. Open an issue for non-trivial changes before implementing them.

1. Fork the repository, clone it and follow the setup in README.
2. Create a focused branch, e.g. `git switch -c feat/task-sorting`.
3. Keep changes small, write tests for backend behavior and update relevant documentation.
4. Run all quality checks listed in README. Verify the frontend manually using `docs/VERIFICATION.md`.
5. Use descriptive Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
6. Push your branch and submit a pull request using the provided template.

Never include credentials, personal task data, generated dependency directories or unrelated formatting changes. Database schema changes require a reviewed Alembic migration. Document breaking API changes and provide migration instructions.

By contributing, you agree that your contributions are licensed under the repository's MIT license. Follow the Code of Conduct.
