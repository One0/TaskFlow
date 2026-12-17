"""ASGI entry point."""

from app.api import create_app
from app.config import database_url

app = create_app(database_url())
