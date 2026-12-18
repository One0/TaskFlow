"""Characterize the public v0.1.1 contract before architectural refactoring."""

import json
from collections.abc import Callable, Iterator
from datetime import datetime
from pathlib import Path

import pytest
from alembic.config import Config
from alembic.runtime.migration import MigrationContext
from alembic.script import ScriptDirectory
from fastapi.testclient import TestClient
from sqlalchemy import Date, DateTime, Integer, String, Text, create_engine, inspect
from sqlalchemy.orm import Session

from app.api import create_app
from app.models import Base, Task


@pytest.fixture
def contract_task(client: TestClient) -> Iterator[dict]:
    response = client.post(
        "/tasks",
        json={
            "title": "Original contract task",
            "description": "Original description",
            "status": "in_progress",
            "priority": "high",
            "due_date": "2027-01-15",
        },
    )
    assert response.status_code == 201
    task = response.json()
    try:
        yield task
    finally:
        cleanup = client.delete(f"/tasks/{task['id']}")
        assert cleanup.status_code in {204, 404}


def test_openapi_contract_matches_verified_snapshot(tmp_path: Path):
    # No database connection or migration is needed to serve the contract.
    database = tmp_path / "openapi.sqlite3"
    snapshot = Path(__file__).parent / "fixtures" / "openapi-v0.1.1.json"
    expected = json.loads(snapshot.read_text(encoding="utf-8"))

    with TestClient(create_app(f"sqlite:///{database}")) as client:
        response = client.get("/openapi.json")
        assert response.status_code == 200
        assert response.json() == expected

    assert not database.exists()


def test_list_orders_by_created_at_then_descending_id(
    client: TestClient, migrated_database_url: str,
):
    # Explicit timestamps make this deterministic even on database engines
    # with second-level DATETIME precision. Insert the older row last so
    # ordering by ID alone cannot accidentally satisfy the assertion.
    engine = create_engine(migrated_database_url)
    created_ids: list[int] = []
    try:
        with Session(engine, expire_on_commit=False) as session:
            inserted: list[Task] = []
            for title, timestamp in [
                ("Newer A", datetime(2026, 12, 18, 12)),
                ("Newer B", datetime(2026, 12, 18, 12)),
                ("Older", datetime(2026, 12, 17, 12)),
            ]:
                row = Task(title=title, created_at=timestamp, updated_at=timestamp)
                session.add(row)
                inserted.append(row)
            session.commit()
            created_ids = [row.id for row in inserted]

        response = client.get("/tasks")
        assert response.status_code == 200
        our_ids = [
            item["id"] for item in response.json() if item["id"] in created_ids
        ]
        assert our_ids == [created_ids[1], created_ids[0], created_ids[2]]
    finally:
        # Only remove the rows created by this test, never a shared table.
        try:
            with Session(engine) as session:
                for task_id in created_ids:
                    row = session.get(Task, task_id)
                    if row is not None:
                        session.delete(row)
                session.commit()
        finally:
            engine.dispose()


def test_put_replaces_editable_fields_with_defaults(client: TestClient, contract_task: dict):
    path = f"/tasks/{contract_task['id']}"
    response = client.put(path, json={"title": "  Replaced  "})
    assert response.status_code == 200
    updated = response.json()

    assert updated == {
        "id": contract_task["id"],
        "title": "Replaced",
        "description": "",
        "status": "todo",
        "priority": "medium",
        "due_date": None,
        "created_at": contract_task["created_at"],
        "updated_at": updated["updated_at"],
    }
    assert updated["updated_at"].endswith("+00:00")
    assert client.get(path).json() == updated


def test_invalid_put_does_not_change_persisted_task(client: TestClient, contract_task: dict):
    path = f"/tasks/{contract_task['id']}"
    response = client.put(path, json={"title": "Must not persist", "status": "invalid"})
    assert response.status_code == 422
    assert client.get(path).json() == contract_task


def test_delete_returns_empty_body_and_task_stays_missing(
    client: TestClient, contract_task: dict,
):
    path = f"/tasks/{contract_task['id']}"
    response = client.delete(path)
    assert response.status_code == 204
    assert response.content == b""
    missing = client.get(path)
    assert missing.status_code == 404
    assert missing.json() == {"detail": "Task not found"}


def test_application_factories_use_independent_databases(
    tmp_path: Path, migrate_database: Callable[[str], None],
):
    # Always isolate two local SQLite files, even in the MySQL CI job.
    # This proves factory/session isolation independent of TEST_DATABASE_URL.
    url_a = f"sqlite:///{tmp_path / 'a.sqlite3'}"
    url_b = f"sqlite:///{tmp_path / 'b.sqlite3'}"
    migrate_database(url_a)
    app_a = create_app(url_a)
    migrate_database(url_b)
    app_b = create_app(url_b)

    with TestClient(app_a) as a:
        with TestClient(app_b) as b:
            assert a.get("/tasks").json() == []
            assert b.get("/tasks").json() == []
            first = a.post("/tasks", json={"title": "Only A"})
            assert first.status_code == 201
            assert b.get("/tasks").json() == []
            second = b.post("/tasks", json={"title": "Only B"})
            assert second.status_code == 201
            assert a.get("/tasks").json() == [first.json()]
            assert b.get("/tasks").json() == [second.json()]
        # Shutting down B must not invalidate A's database or session factory.
        assert a.get("/tasks").json() == [first.json()]

    with TestClient(create_app(url_a)) as reopened:
        assert reopened.get("/tasks").json() == [first.json()]


def test_application_startup_does_not_create_task_tables(tmp_path: Path):
    url = f"sqlite:///{tmp_path / 'unmigrated.sqlite3'}"
    with TestClient(create_app(url)) as client:
        assert client.get("/health").json() == {"status": "ok"}

    engine = create_engine(url)
    try:
        assert inspect(engine).get_table_names() == []
    finally:
        engine.dispose()


def test_migration_and_model_preserve_task_schema(migrated_database_url: str):
    """Check portable schema invariants on both SQLite and MySQL."""
    config = Config(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
    expected_head = ("0001_tasks",)
    assert tuple(ScriptDirectory.from_config(config).get_heads()) == expected_head

    expected_columns = {
        "id": (Integer, False),
        "title": (String, False),
        "description": (Text, False),
        "status": (String, False),
        "priority": (String, False),
        "due_date": (Date, True),
        "created_at": (DateTime, False),
        "updated_at": (DateTime, False),
    }
    expected_indexes = {
        "ix_tasks_status": ["status"],
        "ix_tasks_due_date": ["due_date"],
    }
    expected_lengths = {"title": 160, "status": 16, "priority": 8}
    expected_checks = {"task_status", "task_priority"}

    model = Base.metadata.tables["tasks"]
    assert set(model.columns.keys()) == set(expected_columns)
    assert [column.name for column in model.primary_key.columns] == ["id"]
    for name, (_, nullable) in expected_columns.items():
        assert model.columns[name].nullable is nullable
    for name, length in expected_lengths.items():
        assert model.columns[name].type.length == length
    assert {
        index.name: [column.name for column in index.columns]
        for index in model.indexes
    } == expected_indexes
    assert expected_checks <= {constraint.name for constraint in model.constraints}

    engine = create_engine(migrated_database_url)
    try:
        with engine.connect() as connection:
            assert MigrationContext.configure(connection).get_current_heads() == expected_head
            db = inspect(connection)
            columns = {column["name"]: column for column in db.get_columns("tasks")}
            assert set(columns) == set(expected_columns)
            for name, (sql_type, nullable) in expected_columns.items():
                assert isinstance(columns[name]["type"], sql_type), name
                assert columns[name]["nullable"] is nullable, name
            for name, length in expected_lengths.items():
                assert columns[name]["type"].length == length
            assert db.get_pk_constraint("tasks")["constrained_columns"] == ["id"]
            indexes = {index["name"]: index["column_names"] for index in db.get_indexes("tasks")}
            assert {name: indexes[name] for name in expected_indexes} == expected_indexes
            assert expected_checks <= {
                check["name"] for check in db.get_check_constraints("tasks")
            }
    finally:
        engine.dispose()
