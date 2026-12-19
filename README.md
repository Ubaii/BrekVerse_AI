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
OpenRouter AI Gateway (OpenAI-compatible)
      ↓
External AI Model Providers
```

Data pengguna disimpan di **Supabase (PostgreSQL + Storage)** dengan **Row Level Security (RLS)** aktif di seluruh tabel dan bucket, sehingga setiap request backend meneruskan JWT pengguna agar akses data terisolasi per akun.

---

## Struktur Repository

- `app/` — Frontend Next.js App Router (workspace, login, register, reset kata sandi `/login/atur-ulang-sandi`).
- `components/` — Komponen UI (`shadcn/ui`, `sidebar`, `workspace`, `dashboard`, `tasks`, `calendar`, `notes`, `integrations`, `settings`, serta maskot 3D Three.js `Brexa`).
- `lib/` — Utilitas klien Supabase, preferensi lokal, terjemahan ID/EN (`i18n.ts`), dan helper.
- `supabase/migrations/0001_initial_schema.sql` — Skema 9 tabel PostgreSQL, trigger `profiles`, kebijakan RLS, dan storage bucket `documents`.
- `backend/` — Backend Python FastAPI + LangGraph + PyMuPDF + REST client Supabase + test suite (`pytest`).

---

## 1. Setup Database Supabase

1. Buka dashboard proyek Supabase Anda -> **SQL Editor**.
2. Salin seluruh isi [supabase/migrations/0001_initial_schema.sql](supabase/migrations/0001_initial_schema.sql) lalu jalankan (**Run**).
3. Verifikasi bahwa tabel berikut terbuat dengan RLS aktif:
   - `profiles`, `tasks`, `notes`, `calendar_events`, `conversations`, `messages`, `documents`, `agent_approvals`, `activity_logs`
   - Storage bucket privat `documents` dengan policy per folder `<user_id>/...`.
4. Di Supabase **Project Settings -> API**, salin:
   - **Project URL**
   - **anon public key**
   - *(Opsional)* **service_role key** (jangan pernah taruh di frontend atau file yang di-commit).

---

## 2. Konfigurasi Environment (`.env`)

Template tersedia di `.env.example` (frontend) dan `backend/.env.example` (backend). File `.env.local` dan `backend/.env` sudah masuk `.gitignore`.

### Frontend (`.env.local`)
| Variabel | Sifat | Keterangan |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Publik | Project URL Supabase Anda |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publik (dijaga RLS) | Anon key Supabase |
| `NEXT_PUBLIC_API_BASE_URL` | Publik | URL backend FastAPI (default `http://localhost:8000`) |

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
| `NINEROUTER_BASE_URL` | Non-secret | Base URL NineRouter OpenAI-compatible (default `http://localhost:20128/v1`) |
| `NINEROUTER_API_KEY` | **Private / Secret** | API key NineRouter Anda |
| `NINEROUTER_MODEL` | Non-secret | ID model NineRouter (contoh `gh/gpt-4.1`) |
| `OPENROUTER_BASE_URL` | Non-secret | Base URL OpenRouter fallback (default `https://openrouter.ai/api/v1`) |
| `OPENROUTER_API_KEY` | **Private / Secret** | API key OpenRouter fallback |
| `OPENROUTER_DEFAULT_MODEL` | Non-secret | Model OpenRouter fallback; default `nvidia/nemotron-3-ultra-550b-a55b:free` |
| `OPENROUTER_SITE_URL` | Non-secret | Header `HTTP-Referer` opsional (default `http://localhost:3000`) |
| `OPENROUTER_APP_NAME` | Non-secret | Header `X-Title` opsional (default `BrekVerse AI`) |
| `MAX_UPLOAD_MB` | Non-secret | Batas ukuran unggahan dokumen (default `10`) |

NineRouter digunakan jika variabel `NINEROUTER_*` terisi; jika tidak, backend memakai konfigurasi `OPENROUTER_*` yang lama. Simpan API key di `backend/.env`, jangan di source code atau frontend.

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
