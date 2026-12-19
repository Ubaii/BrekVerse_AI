from fastapi import APIRouter, Depends, Response, status

from app.core.config import Settings, get_settings
from app.schemas.health import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
async def health_check(
    settings: Settings = Depends(get_settings),
) -> HealthResponse:
    """Melaporkan status nyata layanan backend tanpa menyamar sebagai terhubung."""
    return HealthResponse(
        status="ok",
        app_env=settings.app_env,
        supabase_configured=settings.is_supabase_configured,
        ai_gateway_configured=settings.is_ai_gateway_configured,
        ninerouter_configured=settings.is_ninerouter_configured,
        openrouter_configured=settings.is_openrouter_configured,
        ai_model=settings.ai_gateway_model,
        langgraph_ready=True,
        integrations_connected=0,
    )


@router.get("/favicon.ico", include_in_schema=False)
async def favicon() -> Response:
    """Menghindari 404 di browser saat membuka /health atau /docs."""
    return Response(status_code=status.HTTP_204_NO_CONTENT)
