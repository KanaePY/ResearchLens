"""Thin entrypoint so `uvicorn main:app` keeps working cleanly."""

from app.main import app

__all__ = ["app"]
