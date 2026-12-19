from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    app_env: str
    supabase_configured: bool
    ai_gateway_configured: bool
    ninerouter_configured: bool
    openrouter_configured: bool
    ai_model: str
    langgraph_ready: bool
    integrations_connected: int = 0
