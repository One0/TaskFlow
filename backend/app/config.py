"""Database configuration. Credentials are never hard-coded."""

import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import URL

load_dotenv(Path(__file__).resolve().parents[1] / ".env")


def database_url() -> str | URL:
    if url := os.getenv("DATABASE_URL"):
        return url
    password = os.getenv("DB_PASSWORD")
    if not password:
        raise RuntimeError("Set DB_PASSWORD or DATABASE_URL in backend/.env")
    return URL.create(
        "mysql+pymysql",
        username=os.getenv("DB_USER", "taskflow"),
        password=password,
        host=os.getenv("DB_HOST", "127.0.0.1"),
        port=int(os.getenv("DB_PORT", "3306")),
        database=os.getenv("DB_NAME", "taskflow"),
        query={"charset": "utf8mb4"},
    )
