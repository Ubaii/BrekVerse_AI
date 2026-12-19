-- BrekVerse AI — Grant schema and table DML privileges for Supabase Data API
-- RLS policies tetap membatasi akses baris per auth.uid() untuk role authenticated.

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on table
  public.profiles,
  public.tasks,
  public.notes,
  public.calendar_events,
  public.conversations,
  public.messages,
  public.documents,
  public.agent_approvals,
  public.activity_logs
to authenticated;

grant all privileges on table
  public.profiles,
  public.tasks,
  public.notes,
  public.calendar_events,
  public.conversations,
  public.messages,
  public.documents,
  public.agent_approvals,
  public.activity_logs
to service_role;
