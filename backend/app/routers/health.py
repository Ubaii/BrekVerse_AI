from fastapi import APIRouter, Depends, Response, status

from app.core.config import Settings, get_settings
from app.core.errors import ServiceUnavailableError, UpstreamError
from app.schemas.health import HealthResponse
from app.services.ai_gateway import create_ai_gateway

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


@router.post("/health/ai-gateway")
async def ai_gateway_probe(settings: Settings = Depends(get_settings)) -> dict[str, object]:
    """Memanggil gateway model sekali untuk memastikan API benar-benar dapat digunakan."""
    if settings.is_ninerouter_configured:
        provider = None
        provider_name = "ninerouter"
    elif settings.is_openrouter_configured:
        provider = "openrouter"
        provider_name = "openrouter"
    else:
        return {
            "connected": False,
            "provider": None,
            "model": settings.ai_gateway_model,
            "message": "Gateway AI belum dikonfigurasi.",
        }

    gateway = create_ai_gateway(settings, provider)
    try:
        await gateway.complete(
            [{"role": "user", "content": "Balas dengan satu kata: terhubung"}],
            temperature=0,
        )
    except (ServiceUnavailableError, UpstreamError) as exc:
        return {
            "connected": False,
            "provider": provider_name if provider else "ninerouter",
            "model": settings.ai_gateway_model,
            "message": exc.message,
        }

    return {
        "connected": True,
        "provider": provider_name if provider else "ninerouter",
        "model": settings.ai_gateway_model,
        "message": "Gateway AI berhasil memanggil model.",
    }


@router.get("/favicon.ico", include_in_schema=False)
async def favicon() -> Response:
    """Menghindari 404 di browser saat membuka /health atau /docs."""
    return Response(status_code=status.HTTP_204_NO_CONTENT)
