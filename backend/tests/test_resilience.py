"""Tests for application startup and database failure handling."""

import runpy

from fastapi.testclient import TestClient

from app.api import create_app


def test_health_returns_503_when_database_is_unavailable(tmp_path):
    database = tmp_path / "missing-directory" / "test.db"

    app = create_app(f"sqlite:///{database}")

    with TestClient(app) as client:
        response = client.get("/health")

    assert response.status_code == 503
    assert response.json() == {
        "detail": "Database unavailable",
    }


def test_asgi_application_startup(monkeypatch, tmp_path):
    database = tmp_path / "startup.db"

    monkeypatch.setenv(
        "DATABASE_URL",
        f"sqlite:///{database}",
    )

    namespace = runpy.run_module(
        "app.main",
        run_name="__taskflow_test__",
    )

    app = namespace["app"]

    assert app.title == "TaskFlow API"
    assert app.version == "0.1.1"

    with TestClient(app) as client:
        response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
