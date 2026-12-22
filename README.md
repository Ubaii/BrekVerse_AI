# BrekVerse AI

*Beyond AI. Into Intelligent Action.* — Dikembangkan oleh **Team Brekfamsnnx**.

Platform AI agent untuk produktivitas akademik: mengelola tugas dan deadline, menganalisis dokumen PDF/teks, mengatur jadwal kalender, membuat catatan belajar, dan menjalankan alur agent dengan **human-in-the-loop approval**.

---

## Arsitektur Sistem

```text
Next.js Frontend (App Router + Supabase Auth)
      ↓ (REST + Bearer JWT pengguna)
FastAPI Backend (backend/)
      ↓
LangGraph AI Agent (6 tahap + Human-in-the-Loop)
      ↓
NineRouter / OpenRouter AI Gateway (OpenAI-compatible)
      ↓
External AI Model Providers
```

Data pengguna disimpan di **Supabase (PostgreSQL + Storage)** dengan **Row Level Security (RLS)** aktif di seluruh tabel dan bucket, sehingga setiap request backend meneruskan JWT pengguna agar akses data terisolasi per akun. Untuk pengguna tamu (belum masuk), route server Next.js (`src/app/api/chat/route.ts`) menyediakan OpenRouter Free dan NineRouter jika konfigurasi NineRouter lengkap, dengan batas 10 prompt per browser: setiap 3 prompt aplikasi menawarkan masuk, dan tawaran itu boleh dilewati sampai batas 10 tercapai.

---

## Struktur Repository

- `src/app/` — Frontend Next.js App Router (`(dashboard)/` untuk workspace, `auth/` untuk sign-in/sign-up/forgot-password/reset-password/verify-email/callback, `api/chat/route.ts` untuk chat tamu, dan `api/backend/[...path]/route.ts` sebagai proxy same-origin ke FastAPI).
- `src/components/` — Komponen UI (`ui/`, `sidebar`, `workspace`, `notification-center`, `dashboard`, `tasks`, `calendar`, `notes`, `integrations`, `settings`, serta maskot 3D Three.js `Brexa` yang dimuat terpisah setelah halaman siap).
- `src/features/auth/` — Komponen, hooks (`useAuth`, `useUser`), schemas, services, dan helper autentikasi Supabase.
- `src/lib/` — Klien Supabase (`client`, `server`, `middleware`), klien REST backend (`api/backend.ts` lewat `/api/backend`), preferensi lokal, terjemahan ID/EN (`i18n.ts`), dan helper.
- `supabase/migrations/` — Migrasi SQL berurutan (`0001_initial_schema.sql` hingga `0006_integration_connections.sql`): 12 tabel PostgreSQL, trigger `profiles`, hardening RLS/index, table grants, storage bucket `documents`, tabel notifikasi & preferensi pengingat, serta tabel koneksi OAuth.
- `backend/` — Backend Python FastAPI + LangGraph + PyMuPDF + REST client Supabase + test suite (`pytest`).
- `docs/API_INTEGRATION.md` — peta alur data, kontrak endpoint yang diverifikasi dari FastAPI, integrasi frontend, error, dan fitur yang belum tersedia.

---

## Fitur Terbaru

### Brexa — Asisten Suara (Ngobrol bareng Brexa)
- Dibuka dari sidebar **Ngobrol bareng Brexa**. Sesi suara berjalan di browser memakai Web Speech API (`SpeechRecognition` + `speechSynthesis`) dan dikelola oleh hook `useVoiceSession` di `src/components/chat/use-voice-session.ts`, sehingga tetap hidup saat jendela dialog ditutup/diminimalkan.
- **Menutup jendela tidak mengakhiri sesi.** Saat jendela disembunyikan, muncul indikator melayang di kanan bawah (wajah Brexa mini, status, tombol **Buka** dan **Akhiri**). Sesi hanya berhenti lewat tombol **Akhiri sesi** atau saat halaman ditinggalkan.
- **Navigasi suara**: perintah seperti “Buka tugas”, “Buka Flow Designer”, “Buka sidebar”, “Buka kalender”, dan sejenisnya langsung membuka halaman terkait. “Jelaskan halaman ini” meminta penjelasan singkat tentang halaman aktif.
- **Jawaban berbasis data pengguna**: pertanyaan seperti “Apakah ada tugas hari ini?”, “Ada jadwal besok?”, “Tugas terdekat apa?” dibaca dari backend (`listTasks`, `listCalendarEvents`) memakai JWT pengguna. Jika data kosong, Brexa memeriksa deadline/agenda terdekat dan menyebutkan tanggalnya; pengguna tamu diminta masuk dan Brexa tidak mengarang data.
- **Suara pria**: pemilih suara mengurutkan prioritas ke suara pria berbahasa Indonesia bila tersedia di browser, dengan fallback suara bawaan browser. Pengguna dapat memilih suara lain lewat dropdown.
- **Wajah robot Brexa** (`src/components/chat/brexa-face.tsx`) berupa kanvas 2D ringan: helm, antena, mata berkedip, alis, dan mulut LED/equalizer yang bergerak mengikuti status `idle`, `listening`, `thinking`, `speaking`. Menghormati `prefers-reduced-motion`.
- Pertanyaan umum di luar intent lokal diteruskan ke gateway chat (`POST /api/chat`) dengan konteks halaman aktif. Pesan bisa juga diketik.

### Flow Designer
- Halaman `/flow` (sidebar **Flow Designer**) untuk menggambar flowchart, use case diagram, dan diagram alur lain langsung di browser tanpa dependency baru.
- Node yang tersedia: Mulai/Selesai, Proses, Keputusan, Input/Output, Aktor, Use Case, Database, dan Catatan. Tool: **Pilih & geser** (seret node, snap 10px) dan **Hubungkan** (klik dua node untuk panah berlabel).
- Fitur pendukung: template siap pakai (flowchart alur belajar, use case belajar, kanvas kosong — konfirmasi sebelum mengganti), panel properti untuk judul/label node/label hubungan, duplikat node, hapus item terpilih (`Delete`), batal pilih (`Esc`), undo/redo, autosave ke `localStorage` browser, dan tombol simpan manual.
- **Ekspor PNG**: merender diagram ke PNG resolusi 2× dengan latar gelap atau terang, judul diagram, dan crop otomatis ke area konten. **Ekspor/Impor JSON** menyimpan dan memuat ulang diagram (divalidasi dengan `parseFlowDocument`).
- Batasan: diagram tersimpan di browser perangkat ini (bukan di akun Supabase) dan belum punya sinkronisasi lintas perangkat.

---

## 1. Setup Database Supabase

1. Buka dashboard proyek Supabase Anda -> **SQL Editor**.
2. Jalankan seluruh file migrasi secara berurutan:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_harden_rls_and_indexes.sql`
   - `supabase/migrations/0003_grant_table_privileges.sql`
   - `supabase/migrations/0004_tighten_grants_and_storage.sql`
   - `supabase/migrations/0005_notifications.sql`
   - `supabase/migrations/0006_integration_connections.sql`
3. Verifikasi bahwa tabel berikut terbuat dengan RLS aktif:
   - `profiles`, `tasks`, `notes`, `calendar_events`, `conversations`, `messages`, `documents`, `agent_approvals`, `activity_logs`, `notifications`, `notification_preferences`, `integration_connections`
   - Storage bucket privat `documents` dengan policy per folder `<user_id>/...`.
4. Di Supabase **Project Settings -> API**, salin:
   - **Project URL**
   - **Publishable key** (helper juga menerima nama legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - *(Opsional)* **service_role key** (jangan pernah taruh di frontend atau file yang di-commit).
5. *(Opsional)* Aktifkan **Masuk dengan Google** di Supabase:
   - Supabase **Authentication -> Sign In / Providers -> Google**: aktifkan provider, lalu isi **Client ID** dan **Client Secret** dari Google Cloud Console.
   - Google Cloud Console -> **APIs & Services -> Credentials -> OAuth client ID (Web application)**. Tambahkan **Authorized redirect URI**:
     `https://<project-ref>.supabase.co/auth/v1/callback`
   - Supabase **Authentication -> URL Configuration**: isi **Site URL** dan tambahkan **Redirect URLs** untuk `${FRONTEND_URL}/auth/callback` (lokal: `http://localhost:3000/auth/callback`).
   - Tanpa langkah ini, tombol **Masuk dengan Google** di halaman masuk/daftar menampilkan pesan bahwa provider Google belum diaktifkan.
   - Login Google meminta izin `gmail.readonly` dan `gmail.send`. Tambahkan kedua scope itu di **Google Cloud Console -> APIs & Services -> OAuth consent screen -> Scopes**, dan aktifkan **Gmail API** di project yang sama. Scope Gmail termasuk *restricted*: untuk dipakai pengguna umum, aplikasi harus lolos verifikasi Google; selama status *testing*, hanya akun uji yang bisa memberi izin.
   - Token Google hasil login disimpan di sesi Supabase (`provider_token`) dan hanya dibaca route server Next.js. `GET /api/google/gmail` memakai token itu untuk memanggil `gmail.googleapis.com/.../profile` dan mengembalikan status koneksi tanpa membocorkan token.

---

## 2. Konfigurasi Environment (`.env`)

Template tersedia di `.env.example` (frontend) dan `backend/.env.example` (backend). File `.env.local` dan `backend/.env` sudah masuk `.gitignore`.

### Frontend (`.env.local`)
| Variabel | Sifat | Keterangan |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Publik | Project URL Supabase Anda |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publik (dijaga RLS) | Publishable key Supabase (fallback: `NEXT_PUBLIC_SUPABASE_ANON_KEY`) |
| `BACKEND_URL` | Non-secret (server-side) | URL backend FastAPI yang dihubungi proxy `/api/backend`. Isi dengan URL publik backend saat deployment; default lokal `http://localhost:8000`. |
| `NEXT_PUBLIC_API_BASE_URL` | Fallback server-side | Dipakai proxy `/api/backend` bila `BACKEND_URL` kosong (default `http://localhost:8000`). Browser tidak lagi memanggil URL ini secara langsung. |
| `OPENROUTER_API_KEY` | **Private / Secret** | Opsional; dipakai route server `/api/chat` untuk chat tamu (tanpa prefix `NEXT_PUBLIC_`; fallback: `API-KEY-OPENROUTER`) |
| `OPENROUTER_BASE_URL` | Non-secret | Base URL OpenRouter (default `https://openrouter.ai/api/v1`) |
| `OPENROUTER_MODEL` | Non-secret | Opsional; model route `/api/chat` tamu (default `openrouter/free`) |
| `NINEROUTER_BASE_URL` | Non-secret | Base URL NineRouter OpenAI-compatible untuk opsi chat tamu |
| `NINEROUTER_API_KEY` | **Private / Secret** | API key NineRouter; jangan gunakan prefix `NEXT_PUBLIC_` |
| `NINEROUTER_MODEL` | Non-secret | ID model NineRouter, misalnya `gh/gpt-4.1`; ketiga variabel NineRouter wajib diisi bersama |
| `CHAT_ALLOWED_ORIGINS` | Non-secret | Opsional; daftar origin dipisah koma yang boleh memanggil `/api/chat`, untuk akses dari HP lewat IP LAN atau tunnel yang tidak meneruskan `Host` asli |

### Backend (`backend/.env`)
| Variabel | Sifat | Keterangan |
| --- | --- | --- |
| `APP_ENV` | Non-secret | `development` atau `production` |
| `APP_HOST` / `APP_PORT` | Non-secret | Default `0.0.0.0` dan `8000` |
| `CORS_ORIGINS` | Non-secret | Origin frontend (default `http://localhost:3000`) |
| `SUPABASE_URL` | Non-secret | Project URL Supabase Anda |
| `SUPABASE_ANON_KEY` | Publik (server-side) | Dipakai meneruskan request terautentikasi JWT user ke PostgREST/Storage |
| `SUPABASE_SERVICE_ROLE_KEY` | **Private / Secret** | Opsional, untuk penjadwal notifikasi latar lintas pengguna dan tugas admin server |
| `SUPABASE_STORAGE_BUCKET` | Non-secret | Default `documents` |
| `NINEROUTER_BASE_URL` | Non-secret | Base URL NineRouter OpenAI-compatible; kosongkan untuk memakai OpenRouter |
| `NINEROUTER_API_KEY` | **Private / Secret** | API key NineRouter Anda |
| `NINEROUTER_MODEL` | Non-secret | ID model NineRouter (contoh `gh/gpt-4.1`); ketiga variabel NineRouter wajib diisi bersama |
| `OPENROUTER_BASE_URL` | Non-secret | Base URL OpenRouter fallback (default `https://openrouter.ai/api/v1`) |
| `OPENROUTER_API_KEY` | **Private / Secret** | API key OpenRouter fallback |
| `OPENROUTER_DEFAULT_MODEL` | Non-secret | Model OpenRouter fallback; default `nvidia/nemotron-3-ultra-550b-a55b:free` |
| `OPENROUTER_SITE_URL` | Non-secret | Header `HTTP-Referer` opsional (default `http://localhost:3000`) |
| `OPENROUTER_APP_NAME` | Non-secret | Header `X-Title` opsional (default `BrekVerse AI`) |
| `MAX_UPLOAD_MB` | Non-secret | Batas ukuran unggahan dokumen (default `10`) |
| `NOTIFICATION_SCHEDULER_ENABLED` | Non-secret | Aktifkan loop penjadwal notifikasi saat server hidup (default `true`). Hanya berjalan bila `SUPABASE_SERVICE_ROLE_KEY` terisi. |
| `NOTIFICATION_POLL_SECONDS` | Non-secret | Jeda loop penjadwal dalam detik (default `60`) |
| `NOTIFICATION_TIMEZONE` | Non-secret | Zona waktu format pesan pengingat (default `Asia/Jakarta`) |
| `NOTIFICATION_DISPATCH_SECRET` | **Private / Secret** | Opsional; header `X-Cron-Secret` untuk memicu `POST /api/v1/notifications/scheduler/run` dari cron eksternal |
| `FRONTEND_URL` | Non-secret | URL publik frontend untuk redirect setelah callback OAuth (default: origin pertama `CORS_ORIGINS`) |
| `BACKEND_PUBLIC_URL` | Non-secret | URL publik backend agar `redirect_uri` OAuth sama persis dengan yang didaftarkan di Google/Notion (fallback: URL request) |
| `GOOGLE_CLIENT_ID` | Non-secret | OAuth client ID Google untuk Google Calendar dan Gmail |
| `GOOGLE_CLIENT_SECRET` | **Private / Secret** | OAuth client secret Google |
| `NOTION_CLIENT_ID` | Non-secret | OAuth client ID Notion |
| `NOTION_CLIENT_SECRET` | **Private / Secret** | OAuth client secret Notion |
| `INTEGRATION_STATE_SECRET` | **Private / Secret** | Opsional; secret HMAC state OAuth (fallback ke `SUPABASE_SERVICE_ROLE_KEY`) |

### Menghubungkan integrasi
- **Google Calendar & Gmail**: isi `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `BACKEND_PUBLIC_URL`, dan `FRONTEND_URL` di `backend/.env`. Daftarkan redirect URI `${BACKEND_PUBLIC_URL}/api/v1/integrations/google_calendar/callback` dan `${BACKEND_PUBLIC_URL}/api/v1/integrations/gmail/callback` di Google Cloud Console. Scope yang diminta hanya baca (`calendar.readonly`, `gmail.readonly`) ditambah `openid email` untuk label akun.
- **Notion**: isi `NOTION_CLIENT_ID`, `NOTION_CLIENT_SECRET`, dan `SUPABASE_SERVICE_ROLE_KEY`, lalu daftarkan `${BACKEND_PUBLIC_URL}/api/v1/integrations/notion/callback`.
- Token OAuth disimpan di tabel `integration_connections` yang hanya bisa diakses `service_role` (tanpa policy/grant untuk `anon`/`authenticated`). Tombol **Putuskan** menghapus token dari server dan mencoba mencabut token Google.
- Koneksi akun sudah berfungsi (status "Terhubung" setelah izin diberikan). Sinkronisasi jadwal Google Calendar, fitur email agent Gmail, dan ekspor catatan Notion belum diaktifkan.

Baik untuk chat tamu maupun setelah login, mode **Otomatis** mencoba NineRouter lebih dulu (bila URL, API key, dan model terisi), lalu fallback ke OpenRouter ketika gateway gagal/timeout. Semua API key hanya dibaca di server. Agar chat pengguna di deployment mana pun berjalan, isi `BACKEND_URL` dengan URL publik FastAPI dan pastikan `CORS_ORIGINS` backend memuat domain frontend.

Pengingat deadline tugas dan agenda dibuat backend ke tabel `notifications` saat aplikasi terbuka (sinkronisasi klien tiap 60 detik) atau oleh penjadwal latar bila `SUPABASE_SERVICE_ROLE_KEY` dan `NOTIFICATION_SCHEDULER_ENABLED=true` terisi. Pengingat ditampilkan di aplikasi web dan notifikasi browser.

---

## 3. Menjalankan Aplikasi

### Frontend (Next.js)
```bash
npm install
npm run dev
```
Aplikasi terbuka di `http://localhost:3000`.

### Backend (FastAPI + LangGraph)
Frontend dan backend harus berjalan bersamaan di dua terminal. Jika hanya `npm run dev` yang aktif, unggah dokumen, tugas, kalender, dan catatan akan gagal dengan pesan "Server backend belum dapat dihubungi".

Di Windows PowerShell:
```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
npm run dev:backend
```
`npm run dev:backend` menjalankan Uvicorn di `http://localhost:8000` (setara dengan `backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload --host 0.0.0.0 --port 8000`). Pastikan `BACKEND_URL=http://localhost:8000` ada di `.env.local`.
Dokumentasi OpenAPI tersedia di `http://localhost:8000/docs` dan status layanan di `http://localhost:8000/health`.

---

## 4. Pengujian & Verifikasi

### Backend Test Suite (`pytest`)
```powershell
backend\.venv\Scripts\pytest.exe -c backend\pytest.ini backend\tests -v
```

### Frontend Quality Checks
```powershell
npm.cmd run lint
npx.cmd tsc --noEmit
npm.cmd run build
```
