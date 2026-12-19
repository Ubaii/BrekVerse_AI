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

Data pengguna disimpan di **Supabase (PostgreSQL + Storage)** dengan **Row Level Security (RLS)** aktif di seluruh tabel dan bucket, sehingga setiap request backend meneruskan JWT pengguna agar akses data terisolasi per akun. Untuk pengguna tamu (belum masuk), route server Next.js (`src/app/api/chat/route.ts`) menyediakan OpenRouter Free dan NineRouter jika konfigurasi NineRouter lengkap, dengan batas 5 prompt.

---

## Struktur Repository

- `src/app/` — Frontend Next.js App Router (`(dashboard)/` untuk workspace, `auth/` untuk sign-in/sign-up/forgot-password/reset-password/verify-email/callback, dan `api/chat/route.ts` untuk chat tamu).
- `src/components/` — Komponen UI (`ui/`, `sidebar`, `workspace`, `dashboard`, `tasks`, `calendar`, `notes`, `integrations`, `settings`, serta maskot 3D Three.js `Brexa`).
- `src/features/auth/` — Komponen, hooks (`useAuth`, `useUser`), schemas, services, dan helper autentikasi Supabase.
- `src/lib/` — Klien Supabase (`client`, `server`, `middleware`), klien REST backend (`api/backend.ts`), preferensi lokal, terjemahan ID/EN (`i18n.ts`), dan helper.
- `supabase/migrations/` — Migrasi SQL berurutan (`0001_initial_schema.sql` hingga `0004_tighten_grants_and_storage.sql`): 9 tabel PostgreSQL, trigger `profiles`, hardening RLS/index, table grants, dan storage bucket `documents`.
- `backend/` — Backend Python FastAPI + LangGraph + PyMuPDF + REST client Supabase + test suite (`pytest`).
- `docs/API_INTEGRATION.md` — peta alur data, kontrak endpoint yang diverifikasi dari FastAPI, integrasi frontend, error, dan fitur yang belum tersedia.

---

## 1. Setup Database Supabase

1. Buka dashboard proyek Supabase Anda -> **SQL Editor**.
2. Jalankan seluruh file migrasi secara berurutan:
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_harden_rls_and_indexes.sql`
   - `supabase/migrations/0003_grant_table_privileges.sql`
   - `supabase/migrations/0004_tighten_grants_and_storage.sql`
3. Verifikasi bahwa tabel berikut terbuat dengan RLS aktif:
   - `profiles`, `tasks`, `notes`, `calendar_events`, `conversations`, `messages`, `documents`, `agent_approvals`, `activity_logs`
   - Storage bucket privat `documents` dengan policy per folder `<user_id>/...`.
4. Di Supabase **Project Settings -> API**, salin:
   - **Project URL**
   - **Publishable key** (helper juga menerima nama legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - *(Opsional)* **service_role key** (jangan pernah taruh di frontend atau file yang di-commit).

---

## 2. Konfigurasi Environment (`.env`)

Template tersedia di `.env.example` (frontend) dan `backend/.env.example` (backend). File `.env.local` dan `backend/.env` sudah masuk `.gitignore`.

### Frontend (`.env.local`)
| Variabel | Sifat | Keterangan |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Publik | Project URL Supabase Anda |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publik (dijaga RLS) | Publishable key Supabase (fallback: `NEXT_PUBLIC_SUPABASE_ANON_KEY`) |
| `NEXT_PUBLIC_API_BASE_URL` | Publik | URL backend FastAPI (default `http://localhost:8000`) |
| `OPENROUTER_API_KEY` | **Private / Secret** | Opsional; dipakai route server `/api/chat` untuk chat tamu (tanpa prefix `NEXT_PUBLIC_`; fallback: `API-KEY-OPENROUTER`) |
| `OPENROUTER_BASE_URL` | Non-secret | Base URL OpenRouter (default `https://openrouter.ai/api/v1`) |
| `OPENROUTER_MODEL` | Non-secret | Opsional; model route `/api/chat` tamu (default `openrouter/free`) |
| `NINEROUTER_BASE_URL` | Non-secret | Base URL NineRouter OpenAI-compatible untuk opsi chat tamu |
| `NINEROUTER_API_KEY` | **Private / Secret** | API key NineRouter; jangan gunakan prefix `NEXT_PUBLIC_` |
| `NINEROUTER_MODEL` | Non-secret | ID model NineRouter, misalnya `gh/gpt-4.1`; ketiga variabel NineRouter wajib diisi bersama |

### Backend (`backend/.env`)
| Variabel | Sifat | Keterangan |
| --- | --- | --- |
| `APP_ENV` | Non-secret | `development` atau `production` |
| `APP_HOST` / `APP_PORT` | Non-secret | Default `0.0.0.0` dan `8000` |
| `CORS_ORIGINS` | Non-secret | Origin frontend (default `http://localhost:3000`) |
| `SUPABASE_URL` | Non-secret | Project URL Supabase Anda |
| `SUPABASE_ANON_KEY` | Publik (server-side) | Dipakai meneruskan request terautentikasi JWT user ke PostgREST/Storage |
| `SUPABASE_SERVICE_ROLE_KEY` | **Private / Secret** | Opsional, khusus tugas admin server |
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

Untuk chat tamu, pilihan NineRouter aktif hanya jika URL, API key, dan model NineRouter semuanya terisi di `.env.local`; jika belum lengkap, pilih OpenRouter Free. Chat setelah login memakai gateway yang dikonfigurasi backend: NineRouter diprioritaskan jika lengkap di `backend/.env`, jika tidak backend memakai `OPENROUTER_*`. Simpan API key hanya di file env server-side, jangan di source code atau variabel `NEXT_PUBLIC_*`.

---

## 3. Menjalankan Aplikasi

### Frontend (Next.js)
```bash
npm install
npm run dev
```
Aplikasi terbuka di `http://localhost:3000`.

### Backend (FastAPI + LangGraph)
Di Windows PowerShell:
```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --reload --host 0.0.0.0 --port 8000
```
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
