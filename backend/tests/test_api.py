import os
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from app.api import create_app


@pytest.fixture
def client(tmp_path, monkeypatch):
    url = os.getenv("TEST_DATABASE_URL") or f"sqlite:///{tmp_path / 'test.db'}"
    monkeypatch.setenv("DATABASE_URL", url)
    config = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
    command.upgrade(config, "head")
    with TestClient(create_app(url)) as test_client:
        yield test_client


@pytest.fixture
def task(client):
    result = client.post("/tasks", json={"title": "  Write tests  ", "priority": "high"})
    assert result.status_code == 201
    item = result.json()
    yield item
    client.delete(f"/tasks/{item['id']}")


def test_health(client):
    assert client.get("/health").json() == {"status": "ok"}


def test_create_read_list(client, task):
    assert task["title"] == "Write tests"
    assert task["status"] == "todo"
    assert task["created_at"].endswith("+00:00")
    assert client.get(f"/tasks/{task['id']}").json() == task
    assert task in client.get("/tasks").json()


def test_update(client, task):
    response = client.put(f"/tasks/{task['id']}", json={
        "title": "Release", "status": "done", "priority": "low", "due_date": "2027-01-15",
    })
    assert response.status_code == 200
    assert response.json()["status"] == "done"
    assert response.json()["due_date"] == "2027-01-15"


def test_delete(client, task):
    path = f"/tasks/{task['id']}"
    assert client.delete(path).status_code == 204
    assert client.get(path).status_code == 404
    assert client.put(path, json={"title": "Missing"}).status_code == 404
    assert client.delete(path).status_code == 404


@pytest.mark.parametrize("payload", [
    {"title": " "}, {"title": "x" * 161}, {"title": "x", "status": "unknown"},
    {"title": "x", "due_date": "invalid"}, {"title": "x", "id": 12},
    {"title": "x", "description": None}, {"title": "x", "priority": "urgent"},
    {"title": "x", "description": "x" * 4001}, {},
])
def test_invalid_task(client, payload):
    assert client.post("/tasks", json=payload).status_code == 422


def test_revision_guards_update_and_delete(client, task):
    path = f"/tasks/{task['id']}"
    old = {"X-Task-Revision": task["revision"]}
    data = {"title": task["title"], "description": "External change"}
    saved = client.put(path, json=data, headers=old).json()
    assert saved["revision"] != task["revision"]
    assert client.put(path, json={"title": "Stale"}, headers=old).status_code == 409
    assert client.delete(path, headers=old).status_code == 409
    assert client.get(path).json() == saved
    fresh = {"X-Task-Revision": saved["revision"]}
    assert client.delete(path, headers=fresh).status_code == 204
