# Kontrak API dan status integrasi

Dokumen ini mencatat kontrak yang diterapkan FastAPI dan klien frontend. OpenAPI
backend (`/openapi.json`, juga tersedia melalui `/docs`) menjadi sumber utama
untuk validasi skema dan status code. TypeScript API client saat ini ditulis
manual; repository belum memiliki generator tipe OpenAPI.

## Alur arsitektur

```text
Browser (Next.js App Router)
  ├─ Supabase Auth (@supabase/ssr) -> sesi cookie/browser
  ├─ src/lib/api/backend.ts -> FastAPI dengan Authorization: Bearer <JWT>
  │                              ├─ verifikasi token ke Supabase Auth
  │                              ├─ PostgREST/Storage memakai JWT user + RLS
  │                              └─ LangGraph -> NineRouter/OpenRouter
  └─ GET/POST /api/chat (server Next.js, khusus chat tamu)
                                 -> pilihan OpenRouter atau NineRouter
```

FastAPI tidak memakai service-role key untuk request pengguna biasa. Data
diambil dengan token pengguna dan dibatasi lagi oleh RLS. Service-role dipakai
loop penjadwal notifikasi latar dan koneksi OAuth lintas pengguna bila
dikonfigurasi. Tabel `integration_connections` tidak memiliki grant untuk
`anon`/`authenticated`. Jangan meneruskan key AI atau service-role ke browser.

## Format error

- Error domain FastAPI memakai `{"detail": "...", "code": "..."}`.
- Validasi FastAPI memakai HTTP 422 dan `detail` berupa daftar error Pydantic.
- Error jaringan, autentikasi, dan respons backend dinormalisasi menjadi
  `ApiError` oleh API client; operasi upload memakai format error yang sama.
- Operasi DELETE yang sukses mengembalikan HTTP 204 tanpa body.
- Chat turn dapat mengembalikan HTTP 201 dengan `error` non-null dan pesan
  assistant yang menyatakan kegagalan AI; HTTP 201 sendiri tidak menjamin model
  berhasil.

Endpoint `/api/v1/*` di bawah memerlukan header `Authorization: Bearer <JWT>`
dan menerapkan isolasi pengguna. Endpoint health dan route chat tamu adalah
pengecualian.

## Endpoint FastAPI

| Method & URL | Auth | Request | Response sukses | Frontend function / feature |
| --- | --- | --- | --- | --- |
| `GET /health` | Tidak | — | `HealthStatus`: status/env, konfigurasi Supabase dan AI, status konfigurasi tiap gateway, model, kesiapan LangGraph, jumlah integrasi | `fetchBackendHealth`; status layanan dashboard dan opsi model |
| `GET /api/v1/dashboard/summary` | Ya | — | `DashboardSummary`: hitungan task/dokumen/approval, breakdown status dan prioritas, 7 hari completion, aktivitas terbaru, waktu pembuatan | `fetchDashboardSummary`; dashboard |
| `GET /api/v1/tasks?status=` | Ya | Query `status`: `todo`, `in_progress`, `done` (opsional) | `TaskItem[]` | `listTasks`; tugas dan dashboard |
| `POST /api/v1/tasks` | Ya | `{title, description?, course?, due_at?, priority?, status?, source?}` | `TaskItem` (201); `due_at` ISO datetime/null | `createTask`; form tugas |
| `PATCH /api/v1/tasks/{task_id}` | Ya | Field `TaskUpdate` opsional: `title`, `description`, `course`, `due_at`, `priority`, `status` | `TaskItem` | `updateTask`; tandai status / edit field yang didukung client |
| `DELETE /api/v1/tasks/{task_id}` | Ya | — | 204 | `deleteTask`; tugas |
| `GET /api/v1/notes?q=` | Ya | Query pencarian opsional, maksimal 100 karakter | `NoteItem[]` | `listNotes`; daftar dan pencarian catatan |
| `POST /api/v1/notes` | Ya | `{title, content?, course?, tags?}` | `NoteItem` (201) | `createNote`; editor catatan |
| `PATCH /api/v1/notes/{note_id}` | Ya | Field `NoteUpdate` opsional | `NoteItem` | `updateNote`; editor catatan |
| `DELETE /api/v1/notes/{note_id}` | Ya | — | 204 | `deleteNote`; catatan |
| `GET /api/v1/calendar/events?from=&to=` | Ya | ISO datetime opsional; event yang bersinggungan dengan rentang disertakan | `CalendarEventItem[]` | `listCalendarEvents`; kalender |
| `POST /api/v1/calendar/events` | Ya | `{title, description?, starts_at, ends_at, all_day?, location?, source?, task_id?}` | `CalendarEventItem` (201) | `createCalendarEvent`; form agenda |
| `PATCH /api/v1/calendar/events/{event_id}` | Ya | Field `CalendarEventUpdatePayload` opsional; rentang waktu tetap divalidasi | `CalendarEventItem` | `updateCalendarEvent`; edit judul/waktu agenda pada UI kalender |
| `DELETE /api/v1/calendar/events/{event_id}` | Ya | — | 204 | `deleteCalendarEvent`; kalender |
| `GET /api/v1/documents` | Ya | — | `DocumentItem[]`, termasuk teks hasil ekstraksi jika tersedia | `listDocuments`; tersedia di client, belum ada layar daftar dokumen |
| `POST /api/v1/documents/upload` | Ya | `multipart/form-data`: `file` dan `conversation_id?`; PDF, TXT, MD, CSV; ukuran mengikuti `MAX_UPLOAD_MB` | `DocumentItem` termasuk `extracted_text` (201) | `uploadDocument`; lampiran chat |
| `DELETE /api/v1/documents/{document_id}` | Ya | — | 204; objek Storage ikut dihapus | `deleteDocument`; tersedia di client, belum ada kontrol penghapusan di UI |
| `GET /api/v1/conversations` | Ya | — | `ConversationItem[]` | `listConversations`; pemilih riwayat chat |
| `POST /api/v1/conversations` | Ya | `{title?}` | `ConversationItem` (201) | `createConversation`; chat |
| `GET /api/v1/conversations/{conversation_id}/messages` | Ya | — | `ChatMessageItem[]` dalam urutan waktu | `listConversationMessages`; pemilih riwayat chat |
| `POST /api/v1/conversations/{conversation_id}/messages` | Ya | `{content, document_ids?, provider?}`; maksimal 10.000 karakter dan 5 dokumen; provider opsional `openrouter` atau `ninerouter` | `ChatTurnResponse` (201): pesan user/assistant, trace, pending approvals, `error?` | `sendConversationMessage`; chat LangGraph |
| `GET /api/v1/approvals?status=&conversation_id=` | Ya | Filter opsional `status` dan `conversation_id` | `ApprovalItem[]` | `listApprovals`; dashboard dan riwayat chat |
| `POST /api/v1/approvals/{approval_id}/decision` | Ya | `{decision: "approve" \| "reject"}` | `ApprovalItem`; permintaan keputusan ulang menghasilkan 409 | `decideApproval`; tombol persetujuan di chat/dashboard |
| `GET /api/v1/notifications?unread_only=&limit=` | Ya | Query opsional `unread_only`, `limit` 1–100 | `NotificationItem[]` | `listNotifications`; pusat notifikasi |
| `GET /api/v1/notifications/unread-count` | Ya | — | `{count}` | `unreadCount`; lonceng notifikasi |
| `POST /api/v1/notifications/sync` | Ya | — | `NotificationSyncOut`: notifikasi, jumlah belum dibaca, waktu sinkronisasi | `syncNotifications`; polling 60 detik saat halaman terbuka; membuat pengingat deadline tugas & agenda secara idempoten |
| `POST /api/v1/notifications/read-all` | Ya | — | `{updated}` | `markAllNotificationsRead` |
| `PATCH /api/v1/notifications/{id}/read` | Ya | — | `NotificationItem` | `markNotificationRead` |
| `DELETE /api/v1/notifications/{id}` | Ya | — | 204 | `deleteNotification` |
| `GET /api/v1/notifications/preferences` | Ya | — | `NotificationPreferencesOut`: `browser_enabled`, `in_app_enabled`, `reminder_minutes`, `updated_at` | `getNotificationPreferences`; Pengaturan > Notifikasi |
| `PUT /api/v1/notifications/preferences` | Ya | `{browser_enabled, in_app_enabled, reminder_minutes}`; `reminder_minutes` 5–10080 | `NotificationPreferencesOut` | `saveNotificationPreferences` |
| `POST /api/v1/notifications/scheduler/run` | Header `X-Cron-Secret` | — | `{users, notifications}`; 401 bila secret tidak cocok | Dipicu cron eksternal atau loop lifespan backend |
| `GET /api/v1/integrations/status` | Opsional | Bearer JWT bila tersedia | `{items: [{id, name, available, connected, detail}]}` status nyata konfigurasi server dan koneksi akun untuk Google Calendar, Gmail, Notion | `fetchIntegrationsStatus`; halaman Integrasi dan Pengaturan > Integrasi |
| `POST /api/v1/integrations/{provider}/connect` | Ya | `provider`: `google_calendar`, `gmail`, `notion`; butuh kredensial OAuth + `SUPABASE_SERVICE_ROLE_KEY` | `{authorize_url}`; 503 bila belum dikonfigurasi, 404 untuk provider tak dikenal | `connectIntegration`; tombol Hubungkan |
| `GET /api/v1/integrations/{provider}/callback` | State HMAC | Query `code`, `state` dari penyedia | Redirect 302 ke `<FRONTEND_URL>/integrations?integration=connected\|error&provider=...` | Menyimpan token terenkripsi di server (tabel `integration_connections`) |
| `DELETE /api/v1/integrations/{provider}` | Ya | `provider`: `google_calendar`, `gmail`, `notion` | 204; token dihapus dan token Google dicabut bila memungkinkan | `disconnectIntegration`; tombol Putuskan |

Schema lengkap untuk resource utama:

- Task: `TaskItem` sesuai `TaskOut`; title maksimal 200, deskripsi 5.000,
  priority `low|medium|high`, status `todo|in_progress|done`.
- Note: `NoteItem` sesuai `NoteOut`; title maksimal 200, content maksimal
  50.000 karakter, hingga 20 tags.
- Calendar: `CalendarEventItem` sesuai `CalendarEventOut`; waktu ISO datetime
  dinormalisasi ke UTC (datetime tanpa offset dianggap UTC), dengan
  `ends_at >= starts_at`.
- Document: `DocumentItem` sesuai `DocumentOut`; ekstraksi maksimal 50.000
  karakter.
- Message: `ChatMessageItem` sesuai `MessageOut`; role `user|assistant|system|tool`.
- Approval: `ApprovalItem` sesuai `ApprovalOut`; status
  `pending|approved|rejected|executed|failed|expired`.

## Route Next.js untuk chat tamu

`GET /api/chat` hanya mengembalikan status ketersediaan gateway dan ID model
NineRouter yang dikonfigurasi; API key tidak pernah dikirim ke browser.
`POST /api/chat` menerima
`{messages: [{role: "user"|"assistant", content: string}], provider?}`, dengan
`provider` bernilai `auto`, `openrouter`, atau `ninerouter` (default `auto`).
Sukses mengembalikan
`{reply, remainingFreePrompts, shouldSuggestSignIn, provider}`; error
mengembalikan `{error, ...}`. Route membatasi jumlah/panjang pesan dan memberi
maksimum sepuluh prompt untuk tamu menggunakan cookie bertanda tangan
(`brekverse-chat-trial`, HMAC). Setiap tiga prompt (`shouldSuggestSignIn`)
aplikasi menawarkan masuk; tawaran itu boleh dilewati, dan setelah sepuluh
prompt masuk diperlukan. `GET /api/chat` juga mengembalikan
`freePromptLimit` dan `remainingFreePrompts` agar sisa jatah tamu terbaca saat
halaman dibuka. Pada mode
`auto` (dan bila provider pilihan gagal/timeout), route mencoba NineRouter
lebih dulu lalu fallback ke OpenRouter; urutan ini sama dengan backend.
NineRouter tersedia jika `NINEROUTER_BASE_URL`, `NINEROUTER_API_KEY`, dan
`NINEROUTER_MODEL` lengkap; OpenRouter memakai konfigurasi `OPENROUTER_*`.
Semua API key hanya dibaca di server.

Pemeriksaan origin `POST /api/chat` memakai header `Sec-Fetch-Site` bila ada,
lalu membandingkan `Origin` dengan origin dari `Host` dan `x-forwarded-host` /
`x-forwarded-proto`. Ini menjaga tamu yang membuka aplikasi dari HP lewat IP
LAN, tunnel, atau reverse proxy agar tidak menerima 403 "Permintaan tidak
diizinkan".

## Route Next.js untuk akses Gmail dari login Google

Login Google meminta scope `gmail.readonly` dan `gmail.send`. Token Google
disimpan Supabase pada sesi (`provider_token`) dan hanya dibaca di server.

| Method & URL | Auth | Response sukses | Keterangan |
| --- | --- | --- | --- |
| `GET /api/google/gmail` | Sesi Supabase dengan `provider_token` | `{connected: true, email, messages_total, has_refresh_token}` | Memanggil `gmail.googleapis.com/gmail/v1/users/me/profile` dengan token sesi. 401 bila belum ada token Google, 403 bila token tidak punya izin Gmail, 502/504 bila Gmail API gagal. Token tidak pernah dikembalikan ke pemanggil. |

Helper `getGoogleProviderSession()` di `src/lib/google/provider-session.ts`
dipakai route server untuk membaca token tersebut.

Semua panggilan data dari browser memakai proxy same-origin
`/api/backend/[...path]` di Next.js. Proxy meneruskan request ke URL
`BACKEND_URL` (fallback `NEXT_PUBLIC_API_BASE_URL`, lalu
`http://localhost:8000`) di sisi server, sehingga browser pengguna tidak perlu
bisa menjangkau `localhost` backend. Respons error 503/504 dari proxy
menunjukkan backend belum dapat dihubungi atau timeout.

## Auth dan cakupan fitur

- Daftar/masuk/keluar, pemulihan password, callback PKCE, dan pemantauan sesi
  menggunakan Supabase Auth melalui `src/features/auth/` dan klien Supabase.
  Tidak ada endpoint auth FastAPI terpisah.
- Halaman masuk/daftar (dan dialog auth di workspace) menyediakan **Masuk dengan
  Google** lewat `signInWithOAuth` Supabase. Tombol ini memakai PKCE dan
  mengembalikan pengguna ke `/auth/callback`, yang menukar `code` menjadi sesi
  cookie lalu mengarahkan ke `next` internal (allowlist halaman). Agar aktif,
  provider Google harus diaktifkan di dashboard Supabase dengan Client ID/Secret
  OAuth Google dan redirect URI `${SUPABASE_URL}/auth/v1/callback`; tanpa itu
  Supabase membalas 400 `provider is not enabled`.
- `src/proxy.ts` memperbarui sesi Supabase. Workspace sengaja dapat dibuka
  sebagai tamu; endpoint data FastAPI tetap mewajibkan JWT. Ini bukan jaminan
  proteksi route berbasis server untuk halaman workspace.
- Dashboard, tasks, notes, calendar, chat, dokumen chat, approval, notifikasi,
  dan pengaturan notifikasi memakai data backend nyata. Google Calendar, Gmail,
  dan Notion dapat dihubungkan lewat OAuth resmi (token disimpan server-side di
  `integration_connections`), tetapi sinkronisasi jadwal, fitur email agent,
  dan ekspor catatan Notion belum diaktifkan; nilai `source` bukan bukti
  koneksi eksternal.
- Dokumen dapat diunggah, dilihat dari metadata/teks hasil ekstraksi melalui
  API, dan dipakai sebagai konteks chat. Belum ada route unduh konten mentah.

## Pengembangan lokal

- Frontend: `BACKEND_URL=http://localhost:8000` (default; dipakai proxy
  `/api/backend`) dan `npm run dev` di port 3000.
- Backend: `CORS_ORIGINS=http://localhost:3000` (default) dan Uvicorn di port
  8000. Jalankan migrasi `0005_notifications.sql` dan
  `0006_integration_connections.sql` agar endpoint notifikasi, preferensi
  pengingat, dan koneksi OAuth memiliki tabel dengan RLS. Untuk OAuth lokal,
  isi `BACKEND_PUBLIC_URL=http://localhost:8000`,
  `FRONTEND_URL=http://localhost:3000`, serta kredensial `GOOGLE_*`/`NOTION_*`
  dan `SUPABASE_SERVICE_ROLE_KEY`.
- Salin nilai konfigurasi non-secret ke `.env.local` dan `backend/.env`.
  Gunakan publishable/anon key Supabase di frontend; simpan key AI serta
  service-role key hanya pada environment server-side.
- NineRouter dipilih hanya jika `NINEROUTER_BASE_URL`, `NINEROUTER_API_KEY`,
  dan `NINEROUTER_MODEL` semuanya diisi; konfigurasi parsial memakai
  OpenRouter secara utuh.
- Jalankan urutan migrasi yang ada pada README utama sebelum memakai endpoint
  yang menyimpan data.
