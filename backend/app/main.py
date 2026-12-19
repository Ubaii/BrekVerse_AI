from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import Settings, get_settings
from app.core.errors import register_exception_handlers
from app.routers import (
    approvals,
    calendar,
    chat,
    dashboard,
    documents,
    health,
    notes,
    tasks,
)


def create_app(custom_settings: Settings | None = None) -> FastAPI:
    """Membuat instance FastAPI BrekVerse AI lengkap dengan CORS dan router."""
    settings = custom_settings or get_settings()

    app = FastAPI(
        title="BrekVerse AI Backend",
        version="0.1.0",
        description="Backend FastAPI + LangGraph + Supabase untuk BrekVerse AI.",
    )

    if custom_settings is not None:
        app.dependency_overrides[get_settings] = lambda: settings

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list or ["http://localhost:3000"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)

    app.include_router(health.router)
    app.include_router(dashboard.router)
    app.include_router(tasks.router)
    app.include_router(notes.router)
    app.include_router(calendar.router)
    app.include_router(documents.router)
    app.include_router(chat.router)
    app.include_router(approvals.router)

    return app


app = create_app()
