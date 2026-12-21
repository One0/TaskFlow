# API reference

Base URL in native development: `http://127.0.0.1:8000`. Interactive OpenAPI: `/docs`. Browser-facing API: `/api/tasks` through the Next.js server.

## Create a task

```bash
curl -i http://127.0.0.1:8000/tasks \
  -H 'Content-Type: application/json' \
  -d '{"title":"Review pull request","description":"Check the tests","priority":"high","status":"todo","due_date":"2027-01-15"}'
```

Returns 201 with all editable fields, integer `id`, and ISO 8601 UTC `created_at` / `updated_at` timestamps. The title is mandatory; description defaults to an empty string, priority to `medium`, status to `todo` and due_date to null.

## Read and update

```bash
curl http://127.0.0.1:8000/tasks
curl http://127.0.0.1:8000/tasks/1
curl -X PUT http://127.0.0.1:8000/tasks/1 \
  -H 'Content-Type: application/json' \
  -d '{"title":"Review pull request","description":"Check the tests","priority":"high","status":"done","due_date":"2027-01-15"}'
```

Replace `1` with an existing ID. PUT replaces all editable fields: omitted optional fields revert to defaults. GET returns all tasks ordered by creation time descending, then ID descending.

## Conditional writes

The dashboard passes the task response field `revision` in the
`X-Task-Revision` header for PUT and DELETE through the Next.js proxy.
Keep the token from the snapshot being edited. Do not send it as a body field.
The server compares it under a row lock on MySQL or an immediate transaction
on SQLite. A stale token returns 409. Preserve the draft, refresh and reconcile
before retrying. Missing tasks return 404. The examples without headers are
legacy unconditional writes. The token grants no access rights. Batch operations
commit per task. Deploy the backend before the UI.

## Delete

```bash
curl -i -X DELETE http://127.0.0.1:8000/tasks/1
```

Returns 204 without a response body. Missing items return 404. Invalid payloads return 422 with validation details. Health returns 200 with `{"status":"ok"}` or 503 if the database is unavailable. The frontend proxy may return 502 for unreachable upstream, 403 for explicitly cross-site writes, or 413 for bodies over its configured limit. Other unexpected API errors return a server error.
