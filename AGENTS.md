<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

# AGENTS.md — BrekVerse AI

Panduan kerja untuk seluruh AI coding agent (Claude Code, GitHub Copilot, Codex, Cursor, dan sejenisnya) yang berkontribusi pada repository ini.

**BrekVerse AI** — *Beyond AI. Into Intelligent Action.*
Dikembangkan oleh **Team Brekfamsnnx**.

---

## 0. Fakta Repository (baca sebelum menulis kode)

Bagian ini menjelaskan kondisi nyata repository, bukan target. Jangan tertukar dengan visi produk di bawah.

- Repo ini berisi **frontend Next.js App Router** (TypeScript, Tailwind CSS v4, shadcn/ui `components/ui/*`, lucide-react, Three.js) serta **backend FastAPI + LangGraph** di `backend/` dan **migrasi skema Supabase** di `supabase/migrations/0001_initial_schema.sql` dan `0002_harden_rls_and_indexes.sql`.
- Test suite backend tersedia di `backend/tests/` (`pytest`).
- Halaman workspace frontend (`chat`, `dashboard`, `tasks`, `calendar`, `notes`, `settings/model`) sudah terhubung ke endpoint REST backend melalui `lib/api/backend.ts` (menggunakan JWT Supabase Auth), sementara `integrations` masih menampilkan status belum terhubung dan seluruh halaman tetap menampilkan empty state jujur saat pengguna belum masuk atau backend/env (`NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_*`, `OPENROUTER_*`) belum berjalan.
- Integrasi eksternal (Google Calendar, Gmail, WhatsApp, Notion) belum diimplementasikan.
- Jangan membuat asumsi tentang file, endpoint, tabel, environment variable, atau konfigurasi yang tidak bisa diverifikasi di repo. Periksa dulu dengan membaca file.
- Sebelum menambah dependency baru, periksa `package.json` atau `backend/requirements.txt` dan gunakan yang sudah terpasang bila memungkinkan.
- Halaman yang tampilannya sudah ada tetapi belum punya data backend wajib menampilkannya secara jujur (lihat §7) — jangan isi dengan data palsu.

---

## 1. Project Overview

BrekVerse AI adalah platform **AI agent** untuk produktivitas akademik: mengelola tugas dan deadline, menganalisis dokumen, mengatur jadwal, mencatat, dan mengotomatisasi pekerjaan melalui interaksi manusia–AI.

BrekVerse AI **bukan sekadar chatbot**. Target sistem adalah agent yang mampu memahami instruksi, menyusun rencana, memakai tools, mengeksekusi tugas, dan meminta persetujuan pengguna sebelum tindakan penting.

---

## 2. Technology Stack

### Frontend (sudah ada)
- Next.js (App Router) + React
- TypeScript
- Tailwind CSS v4
- shadcn/ui + Base UI (`@base-ui/react`)
- Lucide Icons

### Backend (target, belum ada di repo)
- Python + FastAPI, REST API
- PostgreSQL atau Supabase

### AI System (target)
- **LangGraph** — agent orchestration (planning, tool calling, state, approval).
- **OpenRouter** — AI Gateway saja (model default `nvidia/nemotron-3-ultra-550b-a55b:free`).
- OpenAI-compatible API untuk komunikasi ke model.
- Model mengikuti provider/model yang dikonfigurasi di OpenRouter.

### Document Processing (target)
- PyMuPDF dan library pemrosesan dokumen Python.

### Integrasi Eksternal (target bertahap)
- Google Calendar.
- Gmail, WhatsApp, Notion sebagai rencana lanjutan.

### Visualisasi opsional
- Three.js / React Three Fiber (hanya jika benar-benar dibutuhkan).

---

## 3. Arsitektur Sistem

```
Next.js Frontend
      ↓ (REST, terautentikasi)
FastAPI Backend
      ↓
LangGraph AI Agent
      ↓
OpenRouter AI Gateway
      ↓
External AI Model Providers
```

Backend bertanggung jawab atas: autentikasi & otorisasi, operasi database, pemrosesan dokumen, task management, calendar management, tool execution, human approval, dan integrasi API.

**Penting:** OpenRouter **hanya** gateway model. Jangan menaruh logika agent, planning, tool calling, atau approval di OpenRouter maupun di frontend. Semua itu milik backend (LangGraph). Frontend hanya memanggil API backend dan menampilkan state.

---

## 4. Fitur Inti (target pengembangan)

### AI Assistant
Chat, riwayat percakapan, voice input, smart search, brainstorming, pemilihan model.

### AI Agent
Memahami intent, dekomposisi tugas, perencanaan workflow, tool calling, eksekusi berurutan, monitoring, human-in-the-loop approval, laporan hasil eksekusi.

### Academic Workspace
Manajemen tugas & assignment, pelacakan deadline, study planner, kalender, catatan, dashboard produktivitas.

### Document Intelligence
Upload dokumen, baca PDF, ekstraksi informasi, ringkasan, ekstraksi deadline tugas, tanya-jawab berbasis dokumen.

### Integrations
Google Calendar, Gmail, WhatsApp, Notion — **bertahap**. Jangan menandai integrasi "selesai" tanpa implementasi nyata dan kredensial yang benar.

### Dashboard
Sidebar navigation, antarmuka AI Assistant, maskot AI, panel integrasi, Today's Tasks, statistik produktivitas, dark mode, layout responsif.

---

## 5. Aturan Pengembangan AI Agent

Setiap alur agent mengikuti siklus:

1. **Understand** — pahami instruksi pengguna.
2. **Analyze** — analisis kebutuhan dan konteks.
3. **Plan** — susun langkah pengerjaan.
4. **Execute** — jalankan tools yang diizinkan.
5. **Verify** — periksa hasil eksekusi.
6. **Report** — tampilkan hasil ke pengguna.

**Human-in-the-Loop Approval wajib** untuk tindakan penting: mengubah/menghapus data, mengirim pesan (email/WhatsApp), membuat event eksternal, atau tindakan lain yang berdampak di luar aplikasi. Jangan pernah menjalankan tindakan sensitif tanpa otorisasi eksplisit pengguna pada saat itu.

Agent harus berhenti dan melaporkan kegagalan, bukan mengarang hasil. Jika tool gagal, jelaskan kegagalan dan langkah berikutnya.

---

## 6. Coding Standards

- Frontend **TypeScript** konsisten. Hindari `any`; jika terpaksa, sertakan alasan di komentar.
- Backend memakai **Python type hints** (dan Pydantic untuk schema API).
- Arsitektur modular: pisahkan business logic dari presentation. Komponen UI tidak boleh berisi logika bisnis.
- Reuse komponen yang sudah ada di `components/ui` sebelum membuat baru. Jangan menduplikasi komponen.
- Error handling eksplisit: jangan menelan error tanpa feedback ke pengguna.
- Validasi seluruh input pengguna di sisi klien **dan** server.
- Rahasia hanya di environment variables; jangan pernah hardcode kredensial.
- Penamaan file dan variabel konsisten dengan konvensi yang sudah dipakai repo (`kebab-case` untuk file komponen, nama komponen `PascalCase`).
- Kode harus mudah dibaca dan dirawat: nama jelas, fungsi kecil, tanpa abstraksi spekulatif.

### Konvensi repo ini
- Alias import: gunakan path relatif yang sudah dipakai; jangan menambah alias tanpa konfigurasi.
- Komponen interaktif memakai `"use client"` di baris pertama.
- Styling: Tailwind utility untuk komponen shadcn; CSS Module untuk komponen dengan state visual kompleks (contoh: `components/sidebar.module.css`).
- Ikon: `lucide-react` untuk ikon baru; SVG inline hanya bila perlu kontrol stroke khusus.

---

## 7. UI/UX Guidelines & Anti-Slop

### Karakteristik desain
- Modern AI dashboard, **dark, netral, hampir hitam** (gaya ChatGPT), bukan biru-neon.
- Panel menyatu: sidebar dan area chat berada pada satu permukaan gelap dengan pemisah tipis, **bukan** kartu-kartu mengambang terpisah.
- Border 1px tipis (`#1f1f1f`–`#2f2f2f`), radius 10–18px, tanpa tumpukan shadow.
- Tipografi jelas, spacing konsisten, layout responsif.
- Aksen hanya untuk status/aksi utama — bukan dekorasi.
- Minimalis tapi premium. Hindari kesan template AI generik.

### Anti-slop (wajib)
Dilarang, kecuali diminta eksplisit:
- Gradient ungu/biru, glow berlebihan, blob blur, glassmorphism, noise overlay.
- Emoji di heading/label UI, badge "✨ AI Powered", copy marketing berlebihan ("Elevate your workflow", "Supercharge productivity").
- Data palsu: statistik karangan, nama pengguna dummy, logo klien, testimoni, angka produktivitas fiktif.
- Status integrasi palsu (mis. "Google Calendar: Connected" padahal belum ada kode).
- Lorem ipsum dan teks placeholder yang tidak menjelaskan apa pun.
- Tombol/link yang tidak melakukan apa pun tanpa penjelasan.
- Animasi yang tidak menyampaikan state.
- Halaman kosong tanpa empty state yang jujur.

### Aturan UI
- Copy UI memakai bahasa Indonesia yang konkret dan singkat.
- Setiap kontrol harus punya accessible name (`aria-label` untuk tombol ikon).
- Pertahankan konsistensi visual yang sudah ada. Perubahan desain besar butuh persetujuan pengguna.
- Jika fitur belum terhubung ke backend, tampilkan status "belum terhubung" secara jelas — jangan menyamar sebagai fitur jadi.

---

## 8. Development Workflow

**Sebelum mengubah kode**
1. Periksa struktur repo (`git status`, baca file terkait).
2. Baca dokumentasi yang tersedia (termasuk `node_modules/next/dist/docs/` untuk API Next.js versi ini).
3. Identifikasi dependency dan teknologi yang benar-benar dipakai.
4. Pahami implementasi yang ada; jangan menimpa pekerjaan yang belum di-commit tanpa memeriksanya.
5. Tentukan file yang akan diubah dan alasannya.

**Saat mengembangkan**
1. Ikuti arsitektur dan konvensi repo.
2. Gunakan komponen/fungsi yang sudah ada bila sesuai.
3. Jangan membuat implementasi duplikat.
4. Jangan menghapus fitur yang berjalan tanpa alasan kuat.
5. Jangan mengarang API, endpoint, env var, atau konfigurasi.
6. Jangan mengklaim fitur selesai sebelum benar-benar diimplementasikan dan diuji.

**Setelah mengubah kode**
- Jalankan `npm run lint`.
- Jalankan type check (`npx tsc --noEmit`).
- Jalankan unit test bila tersedia.
- Jalankan `npm run build`.
- Periksa error/warning dan perubahan Git (`git diff`).
- Untuk perubahan UI, buka halamannya di browser dan lihat hasil render, bukan hanya membaca kode.
- Laporkan file yang diubah, perintah yang dijalankan, dan hasilnya.

---

## 9. Security Guidelines

- Jangan pernah mengekspos API key, token, atau secret (termasuk di `NEXT_PUBLIC_*`).
- Jangan menyimpan secrets di repository; gunakan `.env` yang tidak di-commit.
- Validasi file upload: tipe, ukuran, dan isi.
- Akses dokumen dibatasi berdasarkan kepemilikan pengguna.
- Semua endpoint backend dilindungi autentikasi; terapkan rate limiting bila perlu.
- Tool execution dibatasi permission per pengguna/agent.
- Jangan memberi AI akses bebas ke file lokal atau shell host.
- Minta konfirmasi untuk tindakan berisiko atau destruktif.

---

## 10. Larangan & Prioritas

- Jangan mengimplementasikan semua fitur sekaligus. Prioritaskan MVP lalu iterasi.
- Jangan mengganti technology stack tanpa alasan teknis kuat.
- Jangan merusak implementasi yang sudah berjalan.
- Jangan menambah dependency hanya untuk hal sepele yang bisa diselesaikan dengan yang sudah ada.
- Utamakan kualitas, keamanan, maintainability, dan scalability.

Jika ada instruksi yang ambigu atau informasi yang belum jelas, periksa repository terlebih dahulu; jika masih ambigu, tanyakan ke pengguna sebelum mengambil keputusan besar.

Tujuan dokumen ini: memastikan semua AI coding agent memahami identitas, arsitektur, aturan coding, keamanan, dan arah pengembangan BrekVerse AI secara konsisten.
