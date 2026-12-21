"""Run from backend with uv run --locked python ../docs/aurora/demo.py."""
import os
import sys
import json
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from tempfile import TemporaryDirectory

root = Path(__file__).resolve().parents[2] / "backend"
sys.path.insert(0, str(root))
os.chdir(root)


def run(directory):
    url = f"sqlite:///{directory}/preview.sqlite3"
    os.environ["DATABASE_URL"] = url
    from alembic import command
    from alembic.config import Config
    from sqlalchemy import create_engine
    from sqlalchemy.orm import Session
    import uvicorn
    from app.api import create_app
    from app.models import Task
    from app.schemas import TaskInput

    command.upgrade(Config("alembic.ini"), "head")
    today = date.today()
    monday = today + timedelta(days=7 - today.weekday())
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    records = json.loads(Path(__file__).with_name("tasks.json").read_text())
    with Session(create_engine(url)) as db:
        for i, row in enumerate(records):
            offset = row.pop("offset")
            due = (today if offset <= 0 else monday) + timedelta(days=offset)
            age = i % 9 if row["status"] == "done" else 0
            stamp = now - timedelta(days=age, minutes=i)
            task = TaskInput(**row, due_date=due)
            db.add(Task(**task.model_dump(), updated_at=stamp,
                        created_at=stamp - timedelta(days=2)))
        db.commit()
    print(f"Demo · {len(records)} tasks · Upcoming week of {monday}", flush=True)
    uvicorn.run(create_app(url), host="127.0.0.1", port=8137)


if __name__ == "__main__":
    with TemporaryDirectory(prefix="aurora-") as directory:
        run(directory)
