-- BrekVerse AI — Tighten table privileges and documents storage bucket restrictions

-- Pastikan anon & public tidak punya privilege pada tabel privat pengguna
revoke all on table
  public.profiles,
  public.tasks,
  public.notes,
  public.calendar_events,
  public.conversations,
  public.messages,
  public.documents,
  public.agent_approvals,
  public.activity_logs
from public, anon;

-- Cabut privilege berlebihan (truncate/references/trigger) dari authenticated,
-- sisakan hanya DML yang dibatasi oleh RLS.
revoke truncate, references, trigger on table
  public.profiles,
  public.tasks,
  public.notes,
  public.calendar_events,
  public.conversations,
  public.messages,
  public.documents,
  public.agent_approvals,
  public.activity_logs
from authenticated;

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

-- Perketat bucket privat documents agar hanya menerima tipe dokumen yang didukung
update storage.buckets
set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = array[
    'application/pdf',
    'text/plain',
    'text/markdown',
    'text/csv'
  ]
where id = 'documents';
