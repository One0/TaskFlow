# Security policy

## Supported versions

The latest 0.1.x release is the intended maintenance line. This early project has no guaranteed response SLA.

## Reporting a vulnerability

Use GitHub's private vulnerability reporting feature (repository Security tab) if the maintainer has enabled it. Otherwise ask the maintainer for a private reporting channel without publishing exploit details. Include the affected version, reproducible steps, impact and suggested mitigation. Never include real credentials or task data.

## Threat model and limitations

TaskFlow is a single-user local tool. It intentionally lacks authentication and authorization; the API is accessible to anyone who can reach it. Default local and Compose instructions bind the web/API ports to loopback. The database is not published by Compose. The API uses input validation and SQLAlchemy parameterization; the frontend uses React text rendering, fixed proxy paths and a server-only upstream address. These measures are not a complete security boundary. The proxy includes basic cross-site and body-size checks, not a complete CSRF or denial-of-service defense. Do not expose the application publicly without adding access controls, TLS, request limits, operational monitoring and tested backups.

- Keep environment files out of Git and rotate leaked secrets immediately.
- Use a dedicated schema and least-privilege database credentials; separate runtime and migrations outside development.
- Review dependency alerts and apply verified security fixes.
- Enable branch protection and private vulnerability reporting after publication.
