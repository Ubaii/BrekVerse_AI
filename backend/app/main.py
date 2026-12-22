import asyncio
import logging
from contextlib import asynccontextmanager, suppress
from typing import AsyncIterator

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
    integrations,
    notes,
    notifications,
    tasks,
)
from app.services.notifications import run_scheduler_cycle

logger = logging.getLogger(__name__)


async def _notification_scheduler_loop(settings: Settings) -> None:
    while True:
        try:
            await run_scheduler_cycle(settings)
        except asyncio.CancelledError:
            raise
        except Exception as exc:  # noqa: BLE001 - penjadwal tidak boleh mematikan server
            logger.warning("Siklus penjadwal notifikasi gagal: %s", type(exc).__name__)
        await asyncio.sleep(settings.notification_poll_seconds)


def create_app(custom_settings: Settings | None = None) -> FastAPI:
    """Membuat instance FastAPI BrekVerse AI lengkap dengan CORS dan router."""
    settings = custom_settings or get_settings()

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        task: asyncio.Task[None] | None = None
        if (
            settings.notification_scheduler_enabled
            and settings.is_supabase_admin_configured
        ):
            task = asyncio.create_task(_notification_scheduler_loop(settings))
        try:
            yield
        finally:
            if task is not None:
                task.cancel()
                with suppress(asyncio.CancelledError):
                    await task

    app = FastAPI(
        title="BrekVerse AI Backend",
        version="0.1.0",
        description="Backend FastAPI + LangGraph + Supabase untuk BrekVerse AI.",
        lifespan=lifespan,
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
    app.include_router(notifications.router)
    app.include_router(integrations.router)

    return app


app = create_app()
