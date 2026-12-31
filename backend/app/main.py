"""FastAPI application assembly."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import CORS_ORIGINS
from app.db import Base, engine
from app.models import *  # noqa: F401,F403 — ensure all tables are registered
from app.routers import admin, auth, collections, comparisons, dashboard, search, users


def create_app() -> FastAPI:
    Base.metadata.create_all(bind=engine)

    app = FastAPI(
        title="ResearchLens API",
        version="0.2.0",
        description="Modular REST API for ResearchLens — Sprint 2 Core Features",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(auth.router)
    app.include_router(users.router)
    app.include_router(admin.router)
    app.include_router(collections.router)
    app.include_router(comparisons.router)
    app.include_router(search.router)
    app.include_router(dashboard.router)

    @app.get("/api/health", tags=["health"])
    def health():
        return {"status": "ok"}

    return app


app = create_app()
