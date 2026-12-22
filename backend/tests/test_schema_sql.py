from pathlib import Path

MIGRATIONS_DIR = Path(__file__).resolve().parents[2] / "supabase" / "migrations"
SCHEMA_PATH = MIGRATIONS_DIR / "0001_initial_schema.sql"
HARDEN_PATH = MIGRATIONS_DIR / "0002_harden_rls_and_indexes.sql"
GRANTS_PATH = MIGRATIONS_DIR / "0003_grant_table_privileges.sql"
TIGHTEN_PATH = MIGRATIONS_DIR / "0004_tighten_grants_and_storage.sql"
NOTIFICATIONS_PATH = MIGRATIONS_DIR / "0005_notifications.sql"
INTEGRATIONS_PATH = MIGRATIONS_DIR / "0006_integration_connections.sql"

EXPECTED_TABLES = [
    "profiles",
    "tasks",
    "notes",
    "calendar_events",
    "conversations",
    "messages",
    "documents",
    "agent_approvals",
    "activity_logs",
]


def test_supabase_migration_defines_all_tables_rls_and_bucket() -> None:
    assert SCHEMA_PATH.exists(), "Migration file 0001_initial_schema.sql harus ada."
    assert HARDEN_PATH.exists(), "Migration file 0002_harden_rls_and_indexes.sql harus ada."
    assert GRANTS_PATH.exists(), "Migration file 0003_grant_table_privileges.sql harus ada."
    assert TIGHTEN_PATH.exists(), "Migration file 0004_tighten_grants_and_storage.sql harus ada."
    sql = SCHEMA_PATH.read_text(encoding="utf-8").lower()
    harden_sql = HARDEN_PATH.read_text(encoding="utf-8").lower()
    grants_sql = GRANTS_PATH.read_text(encoding="utf-8").lower()
    tighten_sql = TIGHTEN_PATH.read_text(encoding="utf-8").lower()

    for table in EXPECTED_TABLES:
        assert f"create table if not exists public.{table}" in sql
        assert f"alter table public.{table} enable row level security;" in sql
        assert f"public.{table}" in grants_sql
        assert f"public.{table}" in tighten_sql

    assert "(select auth.uid())" in sql
    assert "set search_path = ''" in sql
    assert "revoke all on function public.handle_new_user() from public, anon, authenticated;" in sql
    assert "idx_calendar_events_task_id" in sql
    assert "idx_documents_conversation_id" in sql
    assert "idx_agent_approvals_conversation_id" in sql
    assert "insert into storage.buckets" in sql
    assert "'documents'" in sql
    assert "(storage.foldername(name))[1] = (select auth.uid())::text" in sql

    assert "(select auth.uid())" in harden_sql
    assert "revoke all on function public.handle_new_user() from public, anon, authenticated;" in harden_sql
    assert "idx_calendar_events_task_id" in harden_sql
    assert "idx_documents_conversation_id" in harden_sql
    assert "idx_agent_approvals_conversation_id" in harden_sql

    assert "grant select, insert, update, delete on table" in grants_sql
    assert "to authenticated" in grants_sql

    assert "revoke all on table" in tighten_sql
    assert "from public, anon" in tighten_sql
    assert "allowed_mime_types" in tighten_sql


def test_notifications_migration_has_rls_grants_and_constraints() -> None:
    assert NOTIFICATIONS_PATH.exists(), "Migration file 0005 harus ada."
    sql = NOTIFICATIONS_PATH.read_text(encoding="utf-8").lower()
    for table in ("notifications", "notification_preferences"):
        assert f"create table if not exists public.{table}" in sql
        assert f"alter table public.{table} enable row level security;" in sql
        assert f"grant select, insert, update, delete on table" in sql
        assert f"public.{table}" in sql
    assert "(select auth.uid()) = user_id" in sql
    assert "dedupe_key" in sql
    assert "unique (user_id, dedupe_key)" in sql
    assert "reminder_minutes between 5 and 10080" in sql
    assert "grant all privileges on table" in sql
    assert "to service_role" in sql
    assert "whatsapp" not in sql


def test_integration_connections_migration_is_service_role_only() -> None:
    assert INTEGRATIONS_PATH.exists(), "Migration file 0006 harus ada."
    sql = INTEGRATIONS_PATH.read_text(encoding="utf-8").lower()
    assert "create table if not exists public.integration_connections" in sql
    assert "alter table public.integration_connections enable row level security;" in sql
    assert "revoke all on table public.integration_connections from public, anon, authenticated;" in sql
    assert "grant all privileges on table public.integration_connections to service_role;" in sql
    assert "unique (user_id, provider)" in sql
    assert "create policy" not in sql
