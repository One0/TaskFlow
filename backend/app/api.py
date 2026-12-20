"""Application factory and REST endpoints."""

from collections.abc import Iterator
from contextlib import asynccontextmanager
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException, Response
from sqlalchemy import URL, create_engine, select, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.models import Task
from app.schemas import TaskInput, TaskOutput


def create_app(url: str | URL) -> FastAPI:
    engine = create_engine(url, pool_pre_ping=True)
    sessions = sessionmaker(engine, expire_on_commit=False)

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        try:
            yield
        finally:
            engine.dispose()

    app = FastAPI(title="TaskFlow API", version="0.1.1", lifespan=lifespan)

    def get_db() -> Iterator[Session]:
        with sessions() as session:
            yield session

    def find_task(task_id: int, db: Session) -> Task:
        task = db.get(Task, task_id)
        if task is None:
            raise HTTPException(404, "Task not found")
        return task

    @app.get("/health")
    def health(db: Annotated[Session, Depends(get_db)]):
        try:
            db.execute(text("SELECT 1"))
        except SQLAlchemyError as exc:
            raise HTTPException(503, "Database unavailable") from exc
        return {"status": "ok"}

    @app.get("/tasks", response_model=list[TaskOutput])
    def list_tasks(db: Annotated[Session, Depends(get_db)]):
        return list(db.scalars(select(Task).order_by(Task.created_at.desc(), Task.id.desc())))

    @app.post("/tasks", response_model=TaskOutput, status_code=201)
    def create_task(payload: TaskInput, db: Annotated[Session, Depends(get_db)]):
        task = Task(**payload.model_dump())
        db.add(task)
        db.commit()
        db.refresh(task)
        return task

    @app.get("/tasks/{task_id}", response_model=TaskOutput)
    def get_task(task_id: int, db: Annotated[Session, Depends(get_db)]):
        return find_task(task_id, db)

    def lock_task(task_id: int, db: Session, revision: str | None) -> Task:
        if engine.dialect.name == "sqlite":
            db.execute(text("BEGIN IMMEDIATE"))
        task = db.get(Task, task_id, with_for_update=True)
        if task is None:
            raise HTTPException(404, "Task not found")
        if revision is not None and TaskOutput.model_validate(task).revision != revision:
            raise HTTPException(409, "Task changed. Refresh before continuing.")
        return task

    @app.put("/tasks/{task_id}", response_model=TaskOutput)
    def update_task(task_id: int, payload: TaskInput, db: Annotated[Session, Depends(get_db)],
                    x_task_revision: Annotated[str | None, Header()] = None):
        task = lock_task(task_id, db, x_task_revision)
        for field, value in payload.model_dump().items():
            setattr(task, field, value)
        db.flush()
        db.refresh(task)
        result = TaskOutput.model_validate(task)
        db.commit()
        return result

    @app.delete("/tasks/{task_id}", status_code=204, response_class=Response)
    def delete_task(task_id: int, db: Annotated[Session, Depends(get_db)],
                    x_task_revision: Annotated[str | None, Header()] = None):
        db.delete(lock_task(task_id, db, x_task_revision))
        db.commit()
        return Response(status_code=204)

    return app
