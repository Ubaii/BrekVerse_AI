import { useCallback } from "react";
import { useAppPreferences, type AppLanguage } from "./preferences";

const ENGLISH_COPY: Record<string, string> = {
  "Chat baru": "New chat",
  Tugas: "Tasks",
  Kalender: "Calendar",
  Catatan: "Notes",
  Integrasi: "Integrations",
  Pengaturan: "Settings",
  "Buka navigasi": "Open navigation",
  "Tutup navigasi": "Close navigation",
  "Pesan untuk BrekVerse AI": "Message BrekVerse AI",
  "Kirim pesan": "Send message",
  "Lampirkan file": "Attach file",
  "Tambah foto atau buka kamera": "Add a photo or open the camera",
  "Pilih dokumen": "Choose a document",
  "Pilih atau ambil foto": "Choose or take a photo",
  "Maksimal 5 lampiran.": "Maximum of 5 attachments.",
  "jenis file belum didukung.": "file type is not supported.",
  "ukuran file maksimal 10 MB.": "file size must not exceed 10 MB.",
  "Pilih file yang didukung.": "Choose a supported file.",
  "Tanya Brexa": "Ask Brexa",
  "Halo, mau mulai dari mana?": "Hello, where would you like to start?",
  "Geser Brexa dengan mouse, atau sentuh untuk melihat reaksinya":
    "Drag Brexa with your mouse, or tap to see its reaction",
  "Good morning": "Good morning",
  "Good afternoon": "Good afternoon",
  "Good evening": "Good evening",
  "Selamat pagi": "Good morning",
  "Selamat siang": "Good afternoon",
  "Selamat sore": "Good evening",
  "Selamat malam": "Good evening",
  "Rekam voice note": "Record a voice note",
  "Hentikan rekaman": "Stop recording",
  "Putar voice note": "Play voice note",
  "Mulai obrolan suara": "Start voice chat",
  "Ngobrol bersama Brexa": "Talk with Brexa",
  "Ngobrol bareng Brexa": "Talk with Brexa",
  "Asisten suara BrekVerse AI": "BrekVerse AI voice assistant",
  "Siap ngobrol": "Ready to talk",
  Mendengarkan: "Listening",
  "Sedang berpikir": "Thinking",
  "Brexa sedang berbicara": "Brexa is speaking",
  "Riwayat obrolan suara": "Voice conversation",
  "Tanya atau beri perintah ke Brexa": "Ask or give Brexa a command",
  "Pesan untuk Brexa": "Message Brexa",
  "Pilih suara Brexa": "Choose Brexa's voice",
  "Suara Brexa": "Brexa's voice",
  "Bahasa Indonesia — Ardi Neural": "Indonesian — Ardi Neural",
  "English — Guy Neural (aksen Amerika)":
    "English — Guy Neural (American accent)",
  "suara pria": "male voice",
  "suara pilihan browser": "browser voice",
  "Suara bawaan browser": "Browser default voice",
  "Browser memilih suara pria jika tersedia; kamu bisa memilih suara lain dari daftar.":
    "The browser prefers a male voice when available; choose another voice from the list if you like.",
  "“Buka sidebar”, “Buka tugas”, atau tanyakan sesuatu. Kamu juga bisa bilang “Jelaskan ini” untuk membahas halaman yang sedang dibuka.":
    "Say “Open navigation”, “Open tasks”, or ask a question. You can also say “Explain this” to discuss the current page.",
  "Akhiri sesi": "End session",
  "Mulai bicara": "Start speaking",
  Berhenti: "Stop",
  "Hentikan obrolan suara": "Stop voice chat",
  "Browser ini belum mendukung pengenalan suara. Kamu tetap bisa mengetik.":
    "This browser does not support speech recognition. You can still type.",
  "Mikrofon tidak bisa dimulai. Coba tekan tombol mikrofon lagi.":
    "Could not start the microphone. Try the microphone button again.",
  "Izin mikrofon ditolak. Izinkan mikrofon di browser untuk ngobrol suara.":
    "Microphone permission was denied. Allow microphone access in your browser to use voice chat.",
  "Mikrofon mengalami kendala. Coba mulai ngobrol lagi.":
    "The microphone encountered an issue. Try starting voice chat again.",
  "Chat teks terhubung ke OpenRouter. Mode suara belum aktif dan rekamannya tetap lokal.":
    "Text chat is connected to OpenRouter. Voice mode is not active and recordings stay local.",
  "Orb Brexa, pratinjau mode suara": "Brexa orb, voice mode preview",
  "Mikrofon belum tersedia": "Microphone is not available yet",
  Tutup: "Close",
  "Merekam voice note. Tekan tombol stop untuk menyimpan di sesi ini.":
    "Recording a voice note. Press stop to keep it in this session.",
  "Perekaman suara tidak didukung di browser ini.":
    "Voice recording is not supported in this browser.",
  "Rekaman gagal. Periksa mikrofon dan coba lagi.":
    "Recording failed. Check your microphone and try again.",
  "Rekaman kosong. Coba rekam lagi.": "The recording is empty. Try again.",
  "Izin mikrofon ditolak. Izinkan akses mikrofon untuk merekam.":
    "Microphone permission was denied. Allow microphone access to record.",
  "Mikrofon tidak dapat diakses. Periksa izin browser dan coba lagi.":
    "The microphone is unavailable. Check your browser permissions and try again.",
  "Voice note hanya tersedia di sesi ini. Rekaman tidak dikirim ke OpenRouter.":
    "Voice notes are only available in this session. Recordings are not sent to OpenRouter.",
  "Chat teks dikirim ke OpenRouter. Kamu bisa mencoba 10 prompt tanpa login; setelah itu masuk untuk melanjutkan. Lampiran dan voice note tetap lokal.":
    "Text chat is sent to OpenRouter. You can try 10 prompts without signing in; then sign in to continue. Attachments and voice notes stay local.",
  "Chat teks memakai mode gateway yang dipilih. Kamu bisa mencoba 10 prompt tanpa login; setelah itu masuk untuk melanjutkan. Lampiran dan voice note tetap lokal.":
    "Text chat uses the selected gateway. You can try 10 prompts without signing in; then sign in to continue. Attachments and voice notes stay local.",
  "Mode chat": "Chat mode",
  "Mode AI": "AI mode",
  "OpenRouter Free": "OpenRouter Free",
  Otomatis: "Automatic",
  "Pilihan model chat": "Chat model choice",
  "Pilihan ini tersimpan di perangkat ini dan digunakan saat mengirim chat.":
    "This choice is saved on this device and used when sending chats.",
  "Otomatis mencoba NineRouter lebih dulu lalu OpenRouter sebagai cadangan, untuk chat tamu maupun setelah masuk.":
    "Automatic tries NineRouter first and falls back to OpenRouter, for guest and signed-in chat.",
  "Chat tamu memakai konfigurasi .env.local; chat setelah masuk memakai konfigurasi backend/.env. Opsi NineRouter aktif setelah URL, API key, dan model tersedia.":
    "Guest chat uses .env.local; signed-in chat uses backend/.env. NineRouter is enabled once its URL, API key, and model are configured.",
  "Status opsi chat tamu tidak dapat diperiksa.":
    "Could not check guest chat options.",
  "Pilih mode chat di halaman Model AI.":
    "Choose a chat mode on the AI Model settings page.",
  "Pilih gateway chat dan periksa koneksi model. Kunci API tetap disimpan di server.":
    "Choose a chat gateway and check its connection. API keys stay on the server.",
  "Frontend tidak menyimpan kunci API dan tidak memanggil penyedia model secara langsung. Chat setelah masuk melewati backend; chat tamu melewati route server dengan gateway yang dipilih.":
    "The frontend does not store API keys or call model providers directly. Signed-in chat goes through the backend; guest chat uses the selected gateway through a server route.",
  "Konfigurasi belum lengkap": "Configuration incomplete",
  "Status NineRouter tidak dapat diperiksa.":
    "Could not check NineRouter status.",
  "File dan foto bisa dilampirkan untuk pratinjau lokal, belum untuk dianalisis AI.":
    "Files and photos can be attached for a local preview, but cannot yet be analyzed by AI.",
  "Enter menambah baris. Ctrl + Enter mengirim pesan.":
    "Enter adds a new line. Ctrl + Enter sends the message.",
  "hanya pratinjau lokal": "local preview only",
  "Lampiran tetap lokal. Tulis pesan teks untuk mengirim ke OpenRouter.":
    "Attachments stay local. Enter a text message to send it to OpenRouter.",
  "Lampiran tetap lokal; hanya teks yang dikirim ke OpenRouter.":
    "Attachments stay local; only text is sent to OpenRouter.",
  "Brexa sedang mengetik...": "Brexa is typing...",
  "Mengirim pesan": "Sending message",
  "Tidak dapat menghubungi server chat. Periksa koneksi lalu coba lagi.":
    "Could not reach the chat server. Check your connection and try again.",
  "API OpenRouter belum dikonfigurasi. Isi OPENROUTER_API_KEY di .env.local.":
    "OpenRouter is not configured. Set OPENROUTER_API_KEY in .env.local.",
  "Belum ada API key gateway. Isi OPENROUTER_API_KEY atau NINEROUTER_API_KEY di .env.local.":
    "No AI gateway API key is configured. Set OPENROUTER_API_KEY or NINEROUTER_API_KEY in .env.local.",
  "OpenRouter belum dikonfigurasi. Isi OPENROUTER_API_KEY di .env.local.":
    "OpenRouter is not configured. Set OPENROUTER_API_KEY in .env.local.",
  "NineRouter belum dikonfigurasi. Isi NINEROUTER_BASE_URL, NINEROUTER_API_KEY, dan NINEROUTER_MODEL di .env.local.":
    "NineRouter is not configured. Set NINEROUTER_BASE_URL, NINEROUTER_API_KEY, and NINEROUTER_MODEL in .env.local.",
  "Mode gateway AI tidak valid.": "Invalid AI gateway mode.",
  "Gateway AI gagal memproses pesan. Coba lagi.":
    "The AI gateway could not process the message. Try again.",
  "Gateway AI tidak mengirim jawaban teks.":
    "The AI gateway did not return a text response.",
  "API key NineRouter tidak valid atau tidak diizinkan.":
    "The NineRouter API key is invalid or not authorized.",
  "Saldo atau batas penggunaan NineRouter tidak mencukupi.":
    "NineRouter credits or usage limits are insufficient.",
  "Model NineRouter tidak tersedia untuk akun ini.":
    "The NineRouter model is unavailable for this account.",
  "Batas permintaan NineRouter tercapai. Coba lagi nanti.":
    "NineRouter rate limit reached. Try again later.",
  "NineRouter gagal memproses pesan. Coba lagi.":
    "NineRouter could not process the message. Try again.",
  "NineRouter terlalu lama merespons. Coba lagi.":
    "NineRouter took too long to respond. Try again.",
  "Tidak dapat menghubungi NineRouter. Coba lagi.":
    "Could not reach NineRouter. Try again.",
  "NineRouter mengirim respons yang tidak valid.":
    "NineRouter returned an invalid response.",
  "NineRouter tidak mengirim jawaban yang valid.":
    "NineRouter did not return a valid answer.",
  "NineRouter tidak mengirim jawaban teks.":
    "NineRouter did not return a text response.",
  "Supabase belum dikonfigurasi. Isi URL dan publishable key di .env.local.":
    "Supabase is not configured. Set its URL and publishable key in .env.local.",
  "Masuk ke akun terlebih dahulu untuk memakai chat AI.":
    "Sign in first to use AI chat.",
  "Batas 10 prompt gratis sudah habis. Masuk untuk melanjutkan.":
    "You have used all 10 free prompts. Sign in to continue.",
  "Kamu sudah memakai": "You have used",
  "dari 10 prompt gratis. Masuk agar riwayat chat tersimpan.":
    "of 10 free prompts. Sign in to keep your chat history.",
  "dari 10 prompt gratis untuk tamu.": "of 10 free prompts as a guest.",
  Sisa: "Remaining:",
  "Masuk untuk melanjutkan": "Sign in to continue",
  "API key OpenRouter tidak valid atau tidak diizinkan.":
    "The OpenRouter API key is invalid or not authorized.",
  "Saldo atau batas penggunaan OpenRouter tidak mencukupi.":
    "OpenRouter credits or usage limits are insufficient.",
  "Model OpenRouter tidak tersedia untuk akun ini.":
    "The OpenRouter model is unavailable for this account.",
  "Batas permintaan OpenRouter tercapai. Coba lagi nanti.":
    "OpenRouter rate limit reached. Try again later.",
  "OpenRouter gagal memproses pesan. Coba lagi.":
    "OpenRouter could not process the message. Try again.",
  "OpenRouter terlalu lama merespons. Coba lagi.":
    "OpenRouter took too long to respond. Try again.",
  "Tidak dapat menghubungi OpenRouter. Coba lagi.":
    "Could not reach OpenRouter. Try again.",
  "OpenRouter tidak mengirim jawaban teks.":
    "OpenRouter did not return a text response.",
  "Belum terhubung": "Not connected",
  Dashboard: "Dashboard",
  "Buka chat": "Open chat",
  "Ringkasan akademik": "Academic overview",
  "Status fitur dan ketersediaan data akun.": "Feature status and account data availability.",
  Pratinjau: "Preview",
  "Navigasi dashboard": "Dashboard navigation",
  "Menu dashboard": "Dashboard menu",
  Ringkasan: "Overview",
  "Status fitur": "Feature status",
  "Belum ada data": "No data yet",
  "Daftar tugas belum tersimpan": "No tasks have been saved",
  Jadwal: "Schedule",
  "Belum ada agenda": "No events yet",
  "Kalender belum tersambung": "Calendar is not connected",
  Dokumen: "Documents",
  "Pemrosesan belum aktif": "Processing is not available",
  "Belum tersedia": "Not available",
  "Layanan eksternal belum aktif": "External services are not available",
  "Aktivitas terbaru": "Recent activity",
  "Perubahan dan pekerjaan terakhir": "Recent changes and work",
  "Belum ada aktivitas yang tersimpan.": "No activity has been saved yet.",
  "Mulai dari chat": "Start with chat",
  "Tugas perlu perhatian": "Tasks needing attention",
  "Daftar prioritas dan deadline": "Priorities and due dates",
  "Tugas belum tersedia karena penyimpanan belum terhubung.":
    "Tasks are unavailable because storage is not connected.",
  "Lihat semua tugas": "View all tasks",
  Agenda: "Agenda",
  "Tugas dan jadwal berikutnya": "Upcoming tasks and schedule",
  "Kalender belum terhubung ke data tugas.": "The calendar is not connected to task data.",
  "Buka kalender": "Open calendar",
  "Koneksi layanan": "Service connections",
  "Status integrasi eksternal": "External integration status",
  "Lihat integrasi": "View integrations",
  "Ruang belajar BrekVerse": "BrekVerse study space",
  "Ilustrasi dekoratif; belum menampilkan data akun.": "Decorative illustration; no account data is shown.",
  "Ruang kerja akademik": "Academic workspace",
  "Pantau daftar tugas, status pengerjaan, dan deadline.":
    "Track assignments, completion status, and due dates.",
  "Penyimpanan belum terhubung": "Storage is not connected",
  "Ringkasan tugas": "Task summary",
  "Total tugas": "Total tasks",
  "Belum selesai": "Incomplete",
  "Deadline terdekat": "Next due date",
  "Status": "Status",
  "Ketersediaan fitur": "Feature availability",
  "Daftar tugas belum dapat dimuat atau disimpan karena backend tugas belum terhubung.":
    "Tasks cannot be loaded or saved because the task backend is not connected.",
  "Status penyimpanan": "Storage status",
  "Pengingat": "Reminders",
  "Pengingat deadline akan muncul setelah tugas tersimpan dan notifikasi tersedia.":
    "Due-date reminders will appear when tasks are saved and notifications are available.",
  "Nama tugas": "Task name",
  "Ruang untuk menyimpan catatan kuliah dan ide belajar.":
    "A place to keep class notes and study ideas.",
  "Daftar catatan": "Notes list",
  "Catatan belum dimuat": "Notes are not loaded",
  "Pembuatan catatan tersedia setelah backend tersambung.":
    "Creating notes will be available when the backend is connected.",
  "Buat catatan": "Create a note",
  "Cari catatan": "Search notes",
  "Cari judul atau isi catatan": "Search note titles or content",
  "Pencarian tersedia setelah penyimpanan terhubung.":
    "Search will be available once storage is connected.",
  "Backend catatan belum tersedia, jadi catatan belum dapat dimuat atau disimpan.":
    "The notes backend is unavailable, so notes cannot be loaded or saved.",
  "Editor catatan": "Notes editor",
  "Pilih catatan untuk melihat atau mengubah isinya.":
    "Select a note to view or edit its content.",
  "Penyimpanan catatan belum tersedia.":
    "Note storage is not available yet.",
  "Judul catatan": "Note title",
  "Isi catatan": "Note content",
  "Catatan belum dikirim atau disimpan. Fitur akan aktif setelah backend tersedia.":
    "Notes have not been sent or saved. This feature will be available when the backend is ready.",
  "Daftar tugas dan deadline akan ditampilkan di sini.":
    "Your tasks and due dates will appear here.",
  "Semua tugas": "All tasks",
  "Tugas belum tersimpan di aplikasi.": "No tasks have been saved in the app.",
  "Tambah tugas": "Add task",
  "Pembuatan tugas tersedia setelah backend tersambung.":
    "Task creation will be available once the backend is connected.",
  "Belum ada daftar tugas": "No tasks yet",
  "Backend tugas belum tersedia, jadi belum ada tugas yang bisa ditampilkan atau ditambahkan.":
    "The task backend is not available, so there are no tasks to display or add.",
  "Lihat kalender": "View calendar",
  "Layanan eksternal yang direncanakan untuk membantu mengelola aktivitas akademik.":
    "External services planned to help manage academic activities.",
  "Belum ada yang terhubung": "Nothing connected",
  "Rencana: menyinkronkan jadwal kuliah dan deadline setelah backend tersedia.":
    "Planned: sync class schedules and due dates when the backend is available.",
  "Rencana: membaca dan mengirim email dengan izin eksplisit pengguna.":
    "Planned: read and send email with the user's explicit permission.",
  "Rencana: mengirim pengingat atau pesan setelah koneksi resmi tersedia.":
    "Planned: send reminders or messages when an official connection is available.",
  "Rencana: menyimpan catatan dan ringkasan ke halaman Notion pilihanmu.":
    "Planned: save notes and summaries to a Notion page you choose.",
  "Hubungkan": "Connect",
  "Integrasi akan aktif setelah backend tersedia.":
    "Integrations will be available when the backend is ready.",
  "Setiap layanan meminta izin eksplisit sebelum data dibaca.":
    "Each service will request explicit permission before reading data.",
  "Agent tidak mengirim pesan atau membuat event tanpa persetujuan saat itu.":
    "The agent will not send messages or create events without your approval.",
  "Akses bisa dicabut kapan saja; token tidak disimpan di frontend.":
    "Access can be revoked at any time; tokens are not stored in the frontend.",
  "Status koneksi hanya berubah setelah backend benar-benar terhubung.":
    "Connection status changes only after the backend is actually connected.",
  "Bahasa & wilayah": "Language & region",
  "Bahasa antarmuka dan format wilayah yang tersedia saat ini.":
    "Available interface languages and regional formats.",
  "Bahasa antarmuka": "Interface language",
  "Aplikasi saat ini menggunakan Bahasa Indonesia.": "Choose the language used in the app.",
  "Bahasa Indonesia": "Indonesian",
  "English (Inggris)": "English",
  "Wilayah & waktu": "Region & time",
  "Zona waktu perangkat": "Device time zone",
  "Contoh format tanggal": "Date format example",
  "Masuk atau daftar": "Sign in or create an account",
  "Keluar dari akun": "Sign out",
  Keluar: "Sign out",
  Workspace: "Workspace",
  "Buka sidebar": "Expand sidebar",
  "Tutup sidebar": "Collapse sidebar",
  "Semua preferensi dikembalikan ke bawaan.": "All preferences have been reset.",
  "Klik sekali lagi untuk mengembalikan semua preferensi.":
    "Click once more to reset all preferences.",
  "Pilihan tersimpan otomatis di perangkat ini.": "Preferences are saved automatically on this device.",
  "Lebar sidebar": "Sidebar width",
};

const ADDITIONAL_ENGLISH_COPY: Record<string, string> = {
  "Navigasi utama": "Main navigation",
  "Tindakan respons AI": "AI response actions",
  "Coba lagi": "Retry",
  Suka: "Like",
  "Tidak suka": "Dislike",
  "Salin respons": "Copy response",
  "Respons disalin": "Response copied",
  "Respons tidak dapat disalin.": "The response could not be copied.",
  Bagikan: "Share",
  "Halaman pengaturan": "Settings pages",
  "Preferensi diekspor sebagai berkas JSON.": "Preferences exported as a JSON file.",
  "Tema": "Theme",
  "Terang": "Light",
  "Gelap": "Dark",
  "Default": "Default",
  "Tampilan": "Appearance",
  "Ukuran teks chat": "Chat text size",
  "Kecil": "Small",
  "Sedang": "Medium",
  "Besar": "Large",
  Nyaman: "Comfortable",
  Lebar: "Wide",
  "Lebar percakapan": "Conversation width",
  "Kirim pesan saat opsi Enter aktif.": "Send a message when Enter to send is enabled.",
  "Tambah baris baru tanpa mengirim.": "Add a new line without sending.",
  "Kirim pesan walau Enter dinonaktifkan.": "Send a message even when Enter to send is disabled.",
  "Tutup navigasi di layar kecil.": "Close navigation on small screens.",
  "Kembalikan pengaturan chat": "Reset chat settings",
  "Kembalikan ke bawaan": "Restore defaults",
  "Pengaturan chat dikembalikan ke bawaan.": "Chat settings have been restored to defaults.",
  "Draf tersimpan:": "Saved draft:",
  "Hapus draf": "Delete draft",
  "Draf chat dihapus dari perangkat ini.": "The chat draft was deleted from this device.",
  "Simpan draf otomatis": "Save drafts automatically",
  "Draf yang belum dikirim tetap ada setelah halaman dimuat ulang. Hanya tersimpan di perangkat ini.":
    "Unsent drafts remain after reloading the page. They are stored only on this device.",
  "Mengirim pesan": "Sending messages",
  "Tentukan bagaimana tombol Enter bekerja.": "Choose how the Enter key behaves.",
  "Enter untuk mengirim": "Press Enter to send",
  "Enter mengirim pesan. Shift + Enter menambah baris baru.":
    "Enter sends the message. Shift + Enter adds a new line.",
  "Enter menambah baris baru. Ctrl + Enter mengirim pesan.":
    "Enter adds a new line. Ctrl + Enter sends the message.",
  "Fokus otomatis ke kotak chat": "Automatically focus the chat box",
  "Kursor langsung siap mengetik setiap kali kamu membuka Chat.":
    "Place the cursor in the message box whenever you open Chat.",
  "Draf pesan": "Message drafts",
  "Atur penyimpanan teks yang belum terkirim.": "Manage unsent message storage.",
  "Tampilan percakapan": "Conversation display",
  "Lebar kolom dan informasi waktu pada pesan.": "Message width and timestamps.",
  "Nyaman menjaga baris tetap pendek. Lebar memakai ruang layar lebih banyak.":
    "Comfortable keeps lines short. Wide uses more screen space.",
  "Tampilkan waktu pesan": "Show message times",
  "Menambahkan jam pengiriman di bawah setiap pesan yang kamu kirim.":
    "Show the time each message was sent.",
  "Pintasan keyboard": "Keyboard shortcuts",
  "Daftar tombol yang bisa dipakai di kotak chat.": "Keys you can use in the chat box.",
  "Pintasan berlaku selama kursor berada di kotak pesan.":
    "Shortcuts work while the message box is focused.",
  "Hanya pilihan chat yang dikembalikan; tema dan pengaturan lain tidak berubah.":
    "Only chat preferences are reset; your theme and other settings stay the same.",
  "Privasi & data": "Privacy & data",
  "Lihat apa saja yang disimpan di perangkat ini, ekspor preferensimu, atau kembalikan semuanya ke bawaan.":
    "See what is stored on this device, export your preferences, or restore defaults.",
  "Penyimpanan lokal": "Local storage",
  "Semua data pengaturan berada di localStorage browser ini.":
    "Settings data is stored in this browser's local storage.",
  "Total terpakai": "Total used",
  "Dihitung dari kunci milik BrekVerse AI saja.": "Calculated from BrekVerse AI keys only.",
  "Preferensi aplikasi": "App preferences",
  "Tema, chat, Brexa, dan pilihan lain.": "Theme, chat, Brexa, and other preferences.",
  "Apakah sidebar ditampilkan ringkas.": "Whether the sidebar is collapsed.",
  "Draf chat": "Chat draft",
  "Teks yang belum kamu kirim.": "Unsent text.",
  Tindakan: "Actions",
  "Ekspor untuk cadangan, atau mulai ulang dari pengaturan bawaan.":
    "Export a backup or restore the default settings.",
  "Ekspor preferensi": "Export preferences",
  "Yakin? Klik lagi": "Are you sure? Click again",
  "Reset ke bawaan": "Reset to defaults",
  "Reset mengembalikan tema, chat, Brexa, sidebar, dan menghapus draf tersimpan. Ekspor menghasilkan berkas JSON berisi pilihanmu saat ini.":
    "Reset restores the theme, chat, Brexa, and sidebar settings, and deletes saved drafts. Export creates a JSON file with your current preferences.",
  "Riwayat & dokumen": "History & documents",
  "Status penyimpanan data yang lebih besar.": "Storage status for larger data.",
  "Riwayat chat": "Chat history",
  "Pesan belum disimpan. Riwayat hanya ada selama halaman terbuka.":
    "Messages are not saved. They only remain while this page is open.",
  "Belum tersimpan": "Not saved",
  "Dokumen & lampiran": "Documents & attachments",
  "Belum ada unggahan karena pemrosesan dokumen belum tersedia.":
    "There are no uploads because document processing is not available yet.",
  "Yang perlu kamu tahu tentang data di halaman ini.":
    "What you should know about the data on this page.",
  "Preferensi tidak pernah dikirim ke server. Menghapus data browser akan menghapus pengaturan ini juga. Karena backend belum tersambung, belum ada akun, tugas, atau catatan yang benar-benar tersimpan.":
    "Preferences are never sent to a server. Clearing browser data also removes these settings. Since the backend is not connected, no accounts, tasks, or notes are actually saved.",
  "Tidak tersedia": "Unavailable",
  "Memeriksa perangkat...": "Checking device...",
  "Menyiapkan contoh tanggal...": "Preparing date example...",
  "Bahasa antarmuka English": "English interface",
  "Aplikasi saat ini menggunakan Bahasa Indonesia.":
    "Choose the language used in the app.",
  "Informasi format tanggal mengikuti locale Indonesia dan zona waktu perangkat.":
    "Date formatting follows the selected language and your device time zone.",
  "Dates follow the English format and your device time zone.":
    "Dates follow the English format and your device time zone.",
  "Prinsip akses": "Access principles",
  "Atur tema, ukuran teks, dan tata letak antarmuka. Perubahan langsung terlihat di seluruh aplikasi.":
    "Set the theme, text size, and interface layout. Changes take effect throughout the app.",
  "Pilih tampilan yang paling nyaman untuk matamu.": "Choose the appearance that is most comfortable for your eyes.",
  "Tema dipakai di semua halaman.": "Theme is used throughout the app.",
  "Terang dipakai di semua halaman.": "Light theme is used throughout the app.",
  "Gelap dipakai di semua halaman.": "Dark theme is used throughout the app.",
  "Mengikuti perangkat: Gelap.": "Following device: Dark.",
  "Mengikuti perangkat: Terang.": "Following device: Light.",
  Tipografi: "Typography",
  "Ukuran teks hanya berlaku untuk percakapan, bukan menu.":
    "Text size applies to conversations, not menus.",
  "Mengubah besar pesan dan kotak ketik.": "Changes the size of messages and the composer.",
  "Teks percakapan akan tampil sebesar ini.": "Conversation text will appear at this size.",
  "Tata letak": "Layout",
  "Cara antarmuka menyesuaikan ruang layar.": "How the interface adapts to your screen.",
  "Sidebar ringkas": "Collapsed sidebar",
  "Menyempitkan sidebar menjadi ikon di layar lebar. Bisa dibuka lagi lewat tombol di dalam sidebar.":
    "Collapses the sidebar to icons on wide screens. Reopen it with the button in the sidebar.",
  "Kurangi animasi": "Reduce motion",
  "Mematikan transisi dan animasi dekoratif. Gerak Brexa ikut dibuat lebih tenang.":
    "Turns off transitions and decorative animations. Brexa also moves more calmly.",
  Brexa: "Brexa",
  "Asisten yang terbang di layar. Atur kapan ia muncul, bagaimana ia bergerak, dan seberapa sering ia menjelaskan.":
    "An assistant that moves around the screen. Choose when it appears, how it moves, and how often it explains.",
  Aktif: "On",
  Disembunyikan: "Hidden",
  Kehadiran: "Presence",
  "Tentukan apakah Brexa tampil dan menyapa saat aplikasi dibuka.":
    "Choose whether Brexa appears and greets you when the app opens.",
  "Tampilkan Brexa": "Show Brexa",
  "Saat dimatikan, robot disembunyikan. Penjelasan tetap bisa muncul lagi setelah dinyalakan.":
    "When off, the robot is hidden. Explanations return when it is turned back on.",
  "Perkenalan otomatis": "Automatic introduction",
  "Brexa menyapa dan menjelaskan aplikasi sekali setiap halaman dibuka. Saat dimatikan, Brexa langsung berkeliling.":
    "Brexa greets you and explains the app once each time it opens. When off, Brexa starts roaming immediately.",
  Perilaku: "Behavior",
  "Kendali atas penjelasan dan reaksi Brexa.": "Control Brexa's explanations and reactions.",
  "Penjelasan saat kursor di menu": "Explain menu items on hover",
  "Brexa mendekat dan menjelaskan fungsi menu yang sedang kamu tunjuk. Saat dimatikan, ia tetap terbang tanpa mendekat.":
    "Brexa moves closer and explains the menu you point to. When off, it keeps flying without approaching.",
  "Reaksi saat Brexa disentuh": "Reactions when Brexa is tapped",
  "Kepala dan perut Brexa bisa diklik untuk memancing reaksi lucu. Matikan bila ingin robot yang tenang.":
    "Tap Brexa's head or body to trigger a playful reaction. Turn this off for a calmer experience.",
  "Ukuran & gerak": "Size & motion",
  "Sesuaikan Brexa dengan ruang layarmu.": "Adjust Brexa to fit your screen.",
  "Ukuran Brexa": "Brexa size",
  "Ukuran robot di layar, tanpa mengubah isi antarmuka.":
    "The robot's size on screen; this does not change the interface content.",
  Leluasa: "Free",
  Tenang: "Calm",
  "Gerak Brexa": "Brexa motion",
  "Leluasa membuat Brexa terbang ke seluruh layar. Tenang membuat perpindahannya lebih pelan dan jarang.":
    "Free lets Brexa fly around the screen. Calm makes its movement slower and less frequent.",
  "Opsi Kurangi animasi juga memaksa gerak Brexa menjadi tenang.":
    "Reduce motion also makes Brexa move calmly.",
  "Buka pengaturan animasi": "Open motion settings",
  "Tingkatkan keterbacaan dan kurangi gerakan antarmuka.":
    "Improve readability and reduce interface motion.",
  Keterbacaan: "Readability",
  "Pilihan ini tersimpan di perangkat ini dan berlaku langsung.":
    "These preferences are saved on this device and take effect immediately.",
  "Kontras lebih tinggi": "Higher contrast",
  "Memperjelas teks, garis pembatas, dan indikator fokus.":
    "Makes text, borders, and focus indicators clearer.",
  "Garis bawah pada tautan": "Underline links",
  "Membedakan tautan dari teks biasa dengan penanda tambahan.":
    "Adds an underline to distinguish links from regular text.",
  Gerakan: "Motion",
  "Pengaturan gerak dapat ditemukan di halaman Tampilan.":
    "Motion settings are available on the Appearance page.",
  "Aktif. Transisi dekoratif dan gerak Brexa dikurangi.":
    "On. Decorative transitions and Brexa's motion are reduced.",
  "Nonaktif. Kamu bisa mengaktifkannya di Pengaturan Tampilan.":
    "Off. You can enable it in Appearance settings.",
  Nonaktif: "Off",
  Tentang: "About",
  "Informasi aplikasi, teknologi, dan status build yang sedang kamu buka.":
    "Information about the app, its technology, and the current build.",
  Aplikasi: "Application",
  "Identitas dan status singkat.": "Identity and current status.",
  Versi: "Version",
  Status: "Status",
  "Frontend pratinjau": "Frontend preview",
  Backend: "Backend",
  "Dikembangkan oleh": "Developed by",
  Teknologi: "Technology",
  "Versi yang benar-benar terpasang di proyek ini.":
    "Versions currently installed in this project.",
  "Halaman ini tidak mencantumkan layanan atau lisensi yang belum diverifikasi di repository.":
    "This page does not list services or licenses that have not been verified in the repository.",
  Privasi: "Privacy",
  "Komitmen yang bisa kamu periksa sendiri.": "Commitments you can verify yourself.",
  "Preferensi hanya disimpan di perangkat ini.": "Preferences are stored only on this device.",
  "Frontend tidak menyimpan kunci API maupun token layanan.":
    "The frontend does not store API keys or service tokens.",
  "Tindakan sensitif oleh agent harus disetujui pengguna saat itu juga.":
    "Sensitive agent actions must be approved by the user at the time they occur.",
  "Akun & keamanan": "Account & security",
  "Periksa status sesi dan kelola akses akunmu.": "Check your session status and manage account access.",
  "Belum dikonfigurasi": "Not configured",
  "Sesi akun": "Account session",
  "Status autentikasi yang sedang digunakan di perangkat ini.":
    "Authentication status currently used on this device.",
  "Memeriksa sesi...": "Checking session...",
  "Akun aktif": "Active account",
  "Belum masuk": "Signed out",
  "Supabase belum dikonfigurasi di lingkungan ini.":
    "Supabase is not configured in this environment.",
  "Email tidak tersedia": "Email unavailable",
  "Masuk untuk menggunakan akun BrekVerse AI.": "Sign in to use your BrekVerse AI account.",
  "Mengakhiri sesi...": "Signing out...",
  "Keluar dari akun": "Sign out",
  Keamanan: "Security",
  "Informasi tentang perlindungan sesi di aplikasi ini.":
    "Information about session protection in this app.",
  "Autentikasi dikelola Supabase Auth; aplikasi tidak menyimpan kata sandi akun.":
    "Authentication is managed by Supabase Auth; the app does not store account passwords.",
  "Sesi tetap tersimpan di browser ini sampai kamu keluar atau sesi berakhir.":
    "Your session remains in this browser until you sign out or it expires.",
  "Izin & persetujuan agent": "Agent permissions & approvals",
  "Prinsip persetujuan untuk tindakan agent yang berdampak pada data atau layanan eksternal.":
    "Approval principles for agent actions that affect data or external services.",
  "Backend belum tersedia": "Backend unavailable",
  "Status eksekusi": "Execution status",
  "Pengaturan ini belum bisa mengendalikan eksekusi tool.":
    "These settings cannot control tool execution yet.",
  "Tool agent belum tersedia": "Agent tools are not available",
  "Repository ini belum memiliki backend agent atau tool eksternal. Tidak ada tindakan yang bisa dijalankan dari halaman ini.":
    "This repository does not yet include an agent backend or external tools. No actions can be run from this page.",
  "Tidak aktif": "Inactive",
  "Aturan persetujuan": "Approval rules",
  "Aturan berikut menjadi persyaratan saat eksekusi agent diimplementasikan.":
    "These rules will be required when agent execution is implemented.",
  "Jangan mengirim pesan atau membuat event eksternal tanpa persetujuan saat itu.":
    "Do not send messages or create external events without approval at the time of the action.",
  "Tinjau perubahan data sebelum tindakan dijalankan.":
    "Review data changes before running an action.",
  "Berhenti dan laporkan kegagalan jika sebuah tool tidak berhasil.":
    "Stop and report a failure if a tool does not work.",
  "Persetujuan harus diminta saat tindakan dilakukan; pilihan di frontend saja tidak cukup untuk mengamankan tool.":
    "Approval must be requested when an action is performed; a frontend-only setting is not enough to secure a tool.",
  "Tombol hubungkan baru aktif setelah backend integrasi tersedia.":
    "Connect buttons will be enabled once the integrations backend is available.",
  Layanan: "Services",
  "Menunggu backend integrasi": "Waiting for the integrations backend",
  "0 tersambung": "0 connected",
  "Aturan yang berlaku untuk semua integrasi.": "Rules that apply to all integrations.",
  "Halaman Integrasi utama dan halaman Pengaturan ini membaca sumber status yang sama: belum ada koneksi nyata.":
    "The Integrations page and this Settings page share the same status source: no services are actually connected.",
  "Status koneksi model yang dipakai agent. Halaman ini hanya menampilkan kondisi nyata, bukan pilihan yang belum bisa dipakai.":
    "Connection status for the model used by the agent. This page shows the actual status, not options that cannot be used yet.",
  "Semua komponen ini masih menunggu implementasi backend.":
    "All of these components are waiting for a backend implementation.",
  "Urutan aktivasi": "Activation steps",
  "Langkah yang harus selesai sebelum chat bisa dibalas AI.":
    "Steps that must be completed before AI can respond in chat.",
  "Jalankan backend agent dan hubungkan ke database.":
    "Run the agent backend and connect it to the database.",
  "Konfigurasi OpenRouter sebagai gateway model.":
    "Configure OpenRouter as the model gateway.",
  "Konfigurasi 9Router sebagai gateway untuk alur agent.":
    "Configure 9Router as the gateway for agent workflows.",
  "Konfigurasi NineRouter atau OpenRouter sebagai gateway model.":
    "Configure NineRouter or OpenRouter as the model gateway.",
  "Pilih model default lewat backend, bukan dari frontend.":
    "Select the default model through the backend, not the frontend.",
  "Aktifkan persetujuan pengguna untuk setiap tindakan sensitif.":
    "Require user approval for every sensitive action.",
  "Frontend tidak akan menyimpan kunci API dan tidak akan memanggil penyedia model secara langsung. Semua lalu lintas model melewati backend dan OpenRouter.":
    "The frontend will not store API keys or call model providers directly. All model traffic goes through the backend and OpenRouter.",
  "Frontend tidak menyimpan kunci API dan tidak memanggil penyedia model secara langsung. Lalu lintas agent melewati backend (NineRouter/OpenRouter) dan chat tamu melewati route server OpenRouter.":
    "The frontend does not store API keys or call model providers directly. Agent traffic goes through the backend (NineRouter/OpenRouter) and guest chat uses the OpenRouter server route.",
  "Chat teks memakai OpenRouter melalui route server; kunci API tidak dikirim ke browser. Backend agent dan tindakan tool masih belum tersedia.":
    "Text chat uses OpenRouter through a server route; the API key is never sent to the browser. The agent backend and tool actions are still unavailable.",
  "Chat teks saat ini memakai OpenRouter.":
    "Text chat currently uses OpenRouter.",
  "Agent belum tersambung; chat teks memakai OpenRouter.":
    "The agent is not connected; text chat uses OpenRouter.",
  "Gateway agent 9Router": "9Router agent gateway",
  "Gateway AI (NineRouter / OpenRouter)": "AI Gateway (NineRouter / OpenRouter)",
  "Gateway model melalui backend FastAPI; chat tamu memakai OpenRouter.":
    "Model gateway via FastAPI backend; guest chat uses OpenRouter.",
  "Gateway model melalui backend FastAPI (NineRouter utama, OpenRouter fallback).":
    "Model gateway via FastAPI backend (NineRouter primary, OpenRouter fallback).",
  "LangGraph + gateway AI siap dengan persetujuan pengguna.":
    "LangGraph + AI gateway ready with user approval.",
  "Permintaan tidak diizinkan.": "Request not allowed.",
  "Permintaan terlalu besar.": "The request is too large.",
  "Tidak dapat memverifikasi sesi akun.":
    "Unable to verify your account session.",
  "Format permintaan tidak valid.": "Invalid request format.",
  "Pesan chat tidak valid.": "Invalid chat messages.",
  "Jumlah pesan melebihi batas.": "The number of messages exceeds the limit.",
  "Format pesan tidak valid.": "Invalid message format.",
  "Pesan kosong atau terlalu panjang.":
    "The message is empty or too long.",
  "Riwayat chat terlalu panjang. Mulai percakapan baru.":
    "Chat history is too long. Start a new conversation.",
  "Pesan pengguna tidak ditemukan.": "No user message was provided.",
  "OpenRouter mengirim respons yang tidak valid.":
    "OpenRouter returned an invalid response.",
  "OpenRouter tidak mengirim jawaban yang valid.":
    "OpenRouter did not return a valid response.",
  "Teks chat dikirim ke OpenRouter. Lampiran dan voice note tetap lokal, dan riwayat tidak disimpan.":
    "Chat text is sent to OpenRouter. Attachments and voice notes stay local, and history is not saved.",
  "Kelola izin notifikasi browser untuk perangkat ini.":
    "Manage browser notification permissions for this device.",
  "Memeriksa...": "Checking...",
  "Tidak didukung browser": "Not supported by browser",
  "Belum diminta": "Not requested",
  Diizinkan: "Allowed",
  "Diblokir browser": "Blocked by browser",
  "Izin browser": "Browser permission",
  "Izin hanya dapat diminta setelah kamu menekan tombol.":
    "Permission can only be requested after you press the button.",
  "Notifikasi browser": "Browser notifications",
  "Browser mengizinkan aplikasi menampilkan notifikasi.":
    "The browser allows this app to show notifications.",
  "Ubah izin melalui pengaturan situs di browser.":
    "Change this permission in your browser's site settings.",
  "Browser ini tidak menyediakan Notifications API.":
    "This browser does not support the Notifications API.",
  "Status izin sedang diperiksa.": "Checking permission status.",
  "Meminta izin...": "Requesting permission...",
  "Minta izin notifikasi": "Request notification permission",
  "Kirim notifikasi uji": "Send test notification",
  "Izin notifikasi tidak dapat diminta dari browser ini.":
    "Notification permission cannot be requested from this browser.",
  "Notifikasi BrekVerse AI": "BrekVerse AI notification",
  "Notifikasi browser berhasil ditampilkan.": "Browser notification displayed successfully.",
  "Notifikasi uji berhasil dikirim ke browser.": "Test notification sent to the browser.",
  "Browser tidak dapat menampilkan notifikasi uji.":
    "The browser could not display a test notification.",
  "Batas fitur saat ini": "Current feature limitations",
  "Izin browser tidak berarti pengingat otomatis sudah berjalan.":
    "Browser permission does not mean automatic reminders are working.",
  "Pengingat tugas dan notifikasi saat aplikasi tertutup belum tersedia karena fitur tugas, penjadwalan, dan backend belum terhubung.":
    "Task reminders and notifications while the app is closed are unavailable because tasks, scheduling, and the backend are not connected.",
  "Bahasa & wilayah": "Language & region",
  "Terjemahan ke bahasa lain belum tersedia.": "Translations into other languages are not available.",
  "Tampilan kalender": "Calendar view",
  Bulan: "Month",
  Minggu: "Week",
  Hari: "Day",
  "Hari ini": "Today",
  "Pilih tanggal": "Select a date",
  "Memuat kalender...": "Loading calendar...",
  "Pilih tanggal ": "Select date ",
  "Tampilan bulanan": "Month view",
  "Tampilan mingguan": "Week view",
  "Tampilan harian": "Day view",
  "Periode sebelumnya": "Previous period",
  "Periode berikutnya": "Next period",
  "Memuat tanggal perangkat...": "Loading device date...",
  "Tidak ada agenda": "No events",
  "Belum ada jadwal untuk ditampilkan pada tanggal ini.":
    "There are no events to display for this date.",
  "Jadwal terpilih": "Selected schedule",
  "Data tugas dan jadwal belum tersambung.": "Task and schedule data are not connected.",
  "Buka tugas": "Open tasks",
  "Integrasi kalender belum tersedia.": "Calendar integration is not available.",
  "Hubungkan kalender": "Connect calendar",
  "Kalender dapat dinavigasi, tetapi event belum disimpan.":
    "You can navigate the calendar, but events are not saved.",
  "Rangkum dokumen tugas": "Summarize an assignment document",
  "Susun rencana belajar minggu ini": "Plan my studies for this week",
  "Cari deadline dari PDF": "Find due dates in a PDF",
  "Tugas aktif": "Active tasks",
  "Penyimpanan tugas belum terhubung": "Task storage is not connected",
  "Deadline 7 hari": "Due in 7 days",
  "Menunggu data tugas": "Waiting for task data",
  "Dokumen diproses": "Documents processed",
  "Pemrosesan dokumen belum aktif": "Document processing is not active",
  "Menunggu persetujuan": "Awaiting approval",
  "Agent belum menjalankan tindakan": "The agent has not run any actions",
  Pahami: "Understand",
  "Baca instruksi": "Read the instructions",
  Analisis: "Analyze",
  "Cek konteks": "Check the context",
  Rencanakan: "Plan",
  "Susun langkah": "Plan the steps",
  Eksekusi: "Execute",
  "Jalankan tools": "Run the tools",
  Verifikasi: "Verify",
  "Periksa hasil": "Check the results",
  Laporkan: "Report",
  "Tampilkan ke kamu": "Show you the results",
  Kosong: "Empty",
  "Ruang kerja akademik BrekVerse AI": "BrekVerse AI academic workspace",
  "Pratinjau, belum ada data akun": "Preview; no account data yet",
  Pratinjau: "Preview",
  "Ringkasan angka": "Summary metrics",
  "Tugas hari ini": "Today's tasks",
  "Prioritas dan deadline terdekat": "Priorities and upcoming due dates",
  Tugas: "Tasks",
  "Mata kuliah": "Course",
  Deadline: "Due date",
  Prioritas: "Priority",
  "Belum ada tugas": "No tasks yet",
  "Tugas akan tampil di tabel ini setelah penyimpanan terhubung. Kamu bisa minta BrekVerse AI mengambil deadline dari dokumen lewat chat.":
    "Tasks will appear here once storage is connected. You can ask BrekVerse AI to find due dates in documents through chat.",
  "Daftar tugas ditampilkan setelah penyimpanan tugas terhubung. Saat ini tugas belum dapat disimpan dari aplikasi.":
    "Tasks will appear once task storage is connected. Tasks cannot currently be saved from the app.",
  "Aktivitas belajar": "Study activity",
  "Tugas selesai per hari, 7 hari terakhir": "Tasks completed per day over the last 7 days",
  "Grafik akan tersedia setelah aktivitas tercatat.": "A chart will be available once activity is recorded.",
  "Study planner": "Study planner",
  "Jadwal mingguan": "Weekly schedule",
  "Jadwal belajar dan kuliah akan tampil setelah data tersimpan.":
    "Study and class schedules will appear once data is saved.",
  "Agenda hari ini": "Today's agenda",
  "Belum ada aktivitas tercatat.": "No activity recorded yet.",
  "Agent BrekVerse": "BrekVerse agent",
  "Status agent dan alur kerja": "Agent status and workflow",
  "Belum aktif": "Inactive",
  "Agent belum berjalan": "The agent is not running",
  "Backend agent belum terhubung.": "The agent backend is not connected.",
  "Layanan terhubung": "Connected services",
  "Belum ada layanan yang terhubung.": "No services are connected.",
  "Dokumen terbaru": "Recent documents",
  "Belum ada dokumen": "No documents yet",
  "Unggah dokumen untuk mulai memprosesnya.": "Upload a document to start processing it.",
  "Aktivitas 7 hari": "Activity over 7 days",
  "Data aktivitas belum tersedia.": "Activity data is not available.",
  "Minggu ini": "This week",
  "Catatan terbaru": "Recent notes",
  "Belum ada catatan": "No notes yet",
  "Catatan akan muncul setelah fitur penyimpanan tersedia.":
    "Notes will appear once storage is available.",
  "Agenda belajar": "Study agenda",
  "Tidak ada agenda yang tersimpan.": "There are no saved events.",
  "Lihat kalender": "View calendar",
  "Maksimal 5 lampiran.": "Maximum of 5 attachments.",
  "Lampiran yang akan ditambahkan": "Attachments to add",
  "Buka foto": "Open photo",
  Unduh: "Download",
  "Hapus lampiran": "Remove attachment",
  "File terlalu besar": "File is too large",
  "Jenis file belum didukung": "File type is not supported",
  "Ukuran file maksimal 10 MB": "Maximum file size is 10 MB",
  "Maksimal 5 lampiran": "Maximum of 5 attachments",
  "1 lampiran": "1 attachment",
  lampiran: "attachments",
  "Batas maksimum": "Maximum limit",
  "belum dapat dianalisis AI.": "cannot be analyzed by AI yet.",
  "Dashboard": "Dashboard",
  "Rencana: menyinkronkan jadwal kuliah dan deadline setelah backend tersedia.":
    "Planned: sync class schedules and due dates when the backend is available.",
  "Rencana: membaca dan mengirim email dengan izin eksplisit pengguna.":
    "Planned: read and send email with the user's explicit permission.",
  "Rencana: mengirim pengingat atau pesan setelah koneksi resmi tersedia.":
    "Planned: send reminders or messages when an official connection is available.",
  "Rencana: menyimpan catatan dan ringkasan ke halaman Notion pilihanmu.":
    "Planned: save notes and summaries to a Notion page you choose.",
  "Layanan eksternal yang direncanakan untuk membantu mengelola aktivitas akademik.":
    "External services planned to help manage academic activities.",
  "Belum ada yang terhubung": "Nothing connected",
  "Belum tersedia": "Not available",
  "Hubungkan": "Connect",
  "Integrasi akan aktif setelah backend tersedia.": "Integrations will be available once the backend is ready.",
  "Setiap layanan meminta izin eksplisit sebelum data dibaca.":
    "Each service will request explicit permission before reading data.",
  "Agent tidak mengirim pesan atau membuat event tanpa persetujuan saat itu.":
    "The agent will not send messages or create events without your approval.",
  "Akses bisa dicabut kapan saja; token tidak disimpan di frontend.":
    "Access can be revoked at any time; tokens are not stored in the frontend.",
  "Status koneksi hanya berubah setelah backend benar-benar terhubung.":
    "Connection status changes only after the backend is actually connected.",
  "Catatan privasi": "Privacy notes",
  Notifikasi: "Notifications",
  "Bahasa & wilayah pengaturan": "Language & region",
  Aksesibilitas: "Accessibility",
  "Izin agent": "Agent permissions",
  "Pilih bahasa yang dipakai di antarmuka.":
    "Choose the language used in the interface.",
  "Format tanggal mengikuti bahasa antarmuka dan zona waktu perangkat.":
    "Date formatting follows the interface language and your device time zone.",
  "BrekVerse AI · ruang kerja akademik": "BrekVerse AI · academic workspace",
  "Status fitur dan ketersediaan data akun":
    "Feature status and account data availability",
  "Streak belajar": "Study streak",
  "Hari berturut-turut kamu menyelesaikan tugas":
    "Consecutive days you completed tasks",
  "hari berturut-turut": "days in a row",
  "Streak mulai dihitung setelah tugas dan sesi belajar tersimpan. Rekor terbaik: —":
    "The streak starts counting once tasks and study sessions are saved. Best record: —",
  "Data streak dan rekor belajar belum tersedia karena penyimpanan belum terhubung.":
    "Study streak and record data are unavailable because storage is not connected.",
  "Aktivitas belajar belum tercatat.": "No study activity has been recorded.",
  "Lingkaran kosong berarti belum ada aktivitas yang tercatat pada hari itu.":
    "An empty circle means no activity was recorded on that day.",
  "Grafik terisi setelah ada tugas selesai":
    "The chart fills in after tasks are completed",
  "Satu bagian ditampilkan setiap kali.": "One section is shown at a time.",
  "Rencana belajar minggu ini": "This week's study plan",
  "Bulan ini": "This month",
  "Asisten AI": "AI assistant",
  "Tanya, rangkum, atau minta rencana": "Ask, summarize, or request a plan",
  "Alur kerja AI agent": "AI agent workflow",
  "Rangkaian tahap yang direncanakan; backend belum terhubung.":
    "Planned workflow stages; the backend is not connected.",
  "Setiap permintaan melewati enam tahap ini":
    "Every request goes through these six stages",
  "Ringkasan, ekstraksi deadline, tanya jawab":
    "Summaries, due date extraction, Q&A",
  "Belum ada aktivitas": "No activity yet",
  "Riwayat aktivitas belum tersedia karena penyimpanan akun belum terhubung.":
    "Activity history is unavailable because account storage is not connected.",
  "Riwayat chat, dokumen, dan eksekusi agent akan muncul di sini.":
    "Chat history, documents, and agent runs will appear here.",
  "Atur jadwal": "Manage schedule",
  "Kelola integrasi": "Manage integrations",
  "Google Calendar belum tersambung, jadi belum ada event.":
    "Google Calendar is not connected, so there are no events.",
  Chat: "Chat",
  "Atur cara mengetik, mengirim, dan menampilkan pesan. Semua pilihan berlaku langsung di ruang chat.":
    "Control how you type, send, and display messages. All choices apply immediately in the chat.",
  "Model AI": "AI model",
  Koneksi: "Connection",
  "Backend agent": "Agent backend",
  "FastAPI dan LangGraph untuk merencanakan serta menjalankan tool.":
    "FastAPI and LangGraph to plan and run tools.",
  "Belum berjalan": "Not running",
  "Gateway OpenRouter": "OpenRouter gateway",
  "Alamat gateway dan koneksi ke penyedia model.":
    "Gateway address and connection to model providers.",
  "Kunci API": "API key",
  "Disimpan sebagai environment variable di sisi server.":
    "Stored as a server-side environment variable.",
  "Belum ada": "None yet",
  "Model default": "Default model",
  "Model yang dipakai chat dan agent setelah gateway aktif.":
    "The model used by chat and the agent once the gateway is active.",
  "Belum dipilih": "Not selected",
  "Persetujuan tool": "Tool approval",
  "Human-in-the-loop sebelum tindakan yang mengubah data.":
    "Human-in-the-loop before actions that change data.",
  "Layanan yang direncanakan. Belum ada satu pun yang terhubung, jadi tidak ada tombol yang berpura-pura berhasil.":
    "Planned services. None are connected yet, so no button pretends to succeed.",
  "Prinsip yang berlaku untuk semua integrasi.":
    "Principles that apply to all integrations.",
  Masuk: "Sign in",
  "Kamu sudah keluar dari akun.": "You have signed out.",
  "Tidak dapat mengakhiri sesi. Coba lagi.":
    "Could not end the session. Try again.",
  "Email atau kata sandi salah.": "Incorrect email or password.",
  "Email belum dikonfirmasi. Buka tautan konfirmasi di kotak masukmu.":
    "Email not confirmed. Open the confirmation link in your inbox.",
  "Email sudah terdaftar. Coba masuk atau atur ulang kata sandi.":
    "This email is already registered. Try signing in or resetting your password.",
  "Kata sandi terlalu lemah. Gunakan minimal 8 karakter.":
    "Password is too weak. Use at least 8 characters.",
  "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.":
    "Too many attempts. Wait a few minutes and try again.",
  "Masuk dengan Google belum diaktifkan di Supabase. Aktifkan provider Google di dashboard Supabase lalu coba lagi.":
    "Google sign-in is not enabled in Supabase. Enable the Google provider in the Supabase dashboard and try again.",
  "Sesi tidak ditemukan. Minta tautan atur ulang baru.":
    "Session not found. Request a new reset link.",
  "Kata sandi baru harus berbeda dari kata sandi sebelumnya.":
    "The new password must differ from the previous one.",
  "Tidak bisa menghubungi server. Periksa koneksi internetmu.":
    "Cannot reach the server. Check your internet connection.",
  "Terjadi kesalahan saat memproses permintaan. Coba lagi.":
    "Something went wrong while processing the request. Try again.",
  "Terjadi kesalahan. Coba lagi.": "Something went wrong. Try again.",
  "Masuk ke BrekVerse AI": "Sign in to BrekVerse AI",
  "Lanjutkan tugas, catatan, dan riwayat chat kamu.":
    "Continue with your tasks, notes, and chat history.",
  "Buat akun BrekVerse AI": "Create a BrekVerse AI account",
  "Simpan tugas, catatan, dan riwayat chat di satu tempat.":
    "Keep tasks, notes, and chat history in one place.",
  "Atur ulang kata sandi": "Reset password",
  "Masukkan email akunmu. Kami akan mengirim tautan untuk membuat kata sandi baru.":
    "Enter your account email. We will send a link to create a new password.",
  "Kirim tautan": "Send link",
  "Nama minimal 2 karakter.": "Name must be at least 2 characters.",
  "Masukkan alamat email yang valid.": "Enter a valid email address.",
  "Alamat email terlalu panjang.": "Email address is too long.",
  "Kata sandi minimal 8 karakter.": "Password must be at least 8 characters.",
  "Kata sandi maksimal 72 karakter.": "Password must be at most 72 characters.",
  "Ulangi kata sandi dengan benar.": "Re-enter the password correctly.",
  "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY di .env.local lalu jalankan ulang aplikasi.":
    "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local, then restart the app.",
  "Supabase belum dikonfigurasi.": "Supabase is not configured.",
  "Supabase belum dikonfigurasi di lingkungan ini. Isi kredensial di .env.local untuk mengaktifkan autentikasi.":
    "Supabase is not configured in this environment. Add credentials to .env.local to enable authentication.",
  "Tidak bisa menghubungi server. Periksa koneksi internetmu lalu coba lagi.":
    "Cannot reach the server. Check your internet connection and try again.",
  "Kami mengirim tautan konfirmasi ke": "We sent a confirmation link to",
  "Buka tautan itu, lalu masuk kembali.": "Open the link, then sign in again.",
  Jika: "If",
  "terdaftar, kamu akan menerima email berisi tautan untuk membuat kata sandi baru.":
    "is registered, you will receive an email with a link to create a new password.",
  "Kembali ke masuk": "Back to sign in",
  Nama: "Name",
  "Nama lengkap": "Full name",
  "Kata sandi": "Password",
  Sembunyikan: "Hide",
  Tampilkan: "Show",
  "Minimal 8 karakter": "At least 8 characters",
  "Kata sandi kamu": "Your password",
  "Minimal 8 karakter. Gunakan kombinasi huruf, angka, dan simbol.":
    "At least 8 characters. Use a mix of letters, numbers, and symbols.",
  "Lupa kata sandi?": "Forgot password?",
  "Ulangi kata sandi": "Repeat password",
  "Ketik ulang kata sandi": "Type the password again",
  "Memproses...": "Processing...",
  "Masuk dengan Google": "Sign in with Google",
  "Daftar dengan Google": "Sign up with Google",
  "Mengalihkan...": "Redirecting...",
  atau: "or",
  "Ingat kata sandi?": "Remember your password?",
  "Sudah punya akun?": "Already have an account?",
  "Belum punya akun?": "Don't have an account?",
  Daftar: "Sign up",
  "Kata sandi dikirim langsung ke Supabase Auth lewat HTTPS dan tidak disimpan di aplikasi ini.":
    "Passwords are sent directly to Supabase Auth over HTTPS and are not stored in this app.",
  "Masuk atau daftar BrekVerse AI": "Sign in or create a BrekVerse AI account",
  Tutup: "Close",
  "Cek email kamu": "Check your email",
  "Tautan atur ulang dikirim": "Reset link sent",
  "Kembali ke aplikasi": "Back to the app",
  "Heii, itu geli! Hahaha!": "Hey, that tickles! Hahaha!",
  "Heii, itu nggak sopan tau... aku kesal nih!":
    "Hey, that's not polite... now I'm upset!",
  Akun: "Account",
  "Jadwal belum terhubung": "Schedule not connected",
  Pilih: "Select",
  lokal: "local",
  "Sentuh Brexa untuk melihat reaksinya": "Tap Brexa to see how it reacts",
  maksimal: "maximum",
  "lampiran.": "attachments.",
  "Halaman ini belum dibuat.": "This page has not been built yet.",
  "Brexa juga menjelaskan bagian ini lewat gelembung di layarnya.":
    "Brexa also explains this section in a speech bubble on its screen.",
  "Maks. 10 MB per file": "Max. 10 MB per file",
  "Bagian ini belum tersedia.": "This section is not available yet.",
  "Tanya BrekVerse AI": "Ask BrekVerse AI",
  Menunggu: "Waiting",
  "Tidak ada tindakan menunggu persetujuan":
    "No actions are waiting for approval",
  "Agent selalu minta izinmu sebelum mengubah data, mengirim pesan, atau membuat event di layanan luar.":
    "The agent always asks your permission before changing data, sending messages, or creating events in external services.",
  "Unggah PDF lewat chat": "Upload a PDF through chat",
  "Belum tersambung": "Not connected",
  "Bagian dashboard": "Dashboard sections",
  "Alur agent": "Agent flow",
  "Kamu sudah keluar dari akun. Sampai jumpa lagi!":
    "You have signed out. See you again!",
  "Hai! Aku Brexa.": "Hi! I'm Brexa.",
  "Aku asisten AI di BrekVerse. Aku bebas terbang ke seluruh layar, jadi dekatkan saja kursor ke menu mana pun: aku akan menghampiri, menunjuk, lalu menjelaskan bagian itu. Coba juga buka Pengaturan, di sana tema terang, gelap, dan ikut sistem sudah bisa dipakai.":
    "I'm the AI assistant in BrekVerse. I can fly anywhere on screen, so just move your cursor near any menu: I'll come over, point, and explain that section. Try opening Settings too; light, dark, and system themes are already available there.",
  "Ini fitur Chat. Kamu mau masuk ke ruang obrolan?":
    "This is the Chat feature. Would you like to open the conversation?",
  "Ini Chat baru. Mau mulai percakapan dari awal?":
    "This is New chat. Want to start a conversation from scratch?",
  "Ini fitur Dashboard. Kamu mau masuk ke situ ya?":
    "This is the Dashboard feature. Want to go there?",
  "Ini fitur Tugas. Kamu mau masuk ke situ ya?":
    "This is the Tasks feature. Want to go there?",
  "Ini fitur Kalender. Kamu mau masuk ke situ ya?":
    "This is the Calendar feature. Want to go there?",
  "Ini fitur Catatan. Kamu mau masuk ke situ ya?":
    "This is the Notes feature. Want to go there?",
  "Ini fitur Integrasi. Mau lihat layanan yang bisa disambungkan?":
    "This is the Integrations feature. Want to see which services can be connected?",
  "Ini Pengaturan. Mau atur tema dan perilaku Brexa di sini?":
    "This is Settings. Want to manage the theme and Brexa's behavior here?",
  "Ini tombol Masuk atau daftar. Mau bikin akun dulu?":
    "This is the Sign in or create account button. Want to create an account first?",
  "Ruang utama untuk berinteraksi dengan agent BrekVerse, mulai dari bertanya, memahami materi, merangkum dokumen, hingga menyusun rencana belajar. Saat ini fitur chat belum terhubung ke backend AI, sehingga pesan belum diproses atau disimpan.":
    "The main space to interact with the BrekVerse agent: ask questions, understand material, summarize documents, and plan your studies. Chat is not connected to the AI backend yet, so messages are not processed or saved.",
  "Membuka ruang chat kosong. Pesan hanya tampil selama halaman ini terbuka dan tidak tersimpan sebagai riwayat.":
    "Opens an empty chat space. Messages only appear while this page is open and are not saved as history.",
  "Menampilkan ringkasan aktivitas akademik, seperti deadline tugas, jadwal kuliah, progres belajar, dan statistik produktivitas. Saat ini masih berupa kerangka karena backend belum tersedia.":
    "Shows an overview of academic activity, such as task due dates, class schedules, study progress, and productivity stats. It is still a framework because the backend is not available.",
  "Mengelola tugas berdasarkan mata kuliah, deadline, prioritas, dan status pengerjaan. Tugas juga dapat dipecah menjadi langkah kecil untuk memantau progres. Penyimpanan belum tersedia.":
    "Manages tasks by course, due date, priority, and progress status. Tasks can also be broken into smaller steps to track progress. Storage is not available yet.",
  "Mengatur deadline tugas, jadwal kuliah, dan waktu belajar dalam tampilan mingguan atau bulanan. Sinkronisasi Google Calendar direncanakan dengan persetujuan pengguna.":
    "Organizes task due dates, class schedules, and study time in weekly or monthly views. Google Calendar sync is planned with user approval.",
  "Menyimpan rangkuman materi, hasil ringkasan dokumen, dan ide penting agar mudah ditemukan kembali. Fitur penyimpanan dan pencarian masih dalam pengembangan.":
    "Stores material summaries, document summaries, and key ideas so they are easy to find again. Storage and search are still in development.",
  "Menghubungkan BrekVerse dengan layanan seperti Google Calendar, Gmail, dan Notion. Setiap koneksi membutuhkan izin pengguna dan dapat dicabut kapan saja. Saat ini belum ada layanan yang terhubung.":
    "Connects BrekVerse to services such as Google Calendar, Gmail, and Notion. Every connection requires user permission and can be revoked at any time. No services are connected yet.",
  "Mengatur tampilan, preferensi chat, Brexa, privasi, model AI, dan integrasi. Beberapa pengaturan masih menunggu dukungan backend.":
    "Manages appearance, chat preferences, Brexa, privacy, AI models, and integrations. Some settings are still waiting for backend support.",
  "Masuk atau buat akun lewat Supabase Auth untuk menyimpan tugas, catatan, dan riwayat percakapan secara pribadi.":
    "Sign in or create an account via Supabase Auth to privately save tasks, notes, and conversation history.",
  "Buat kata sandi baru": "Create a new password",
  "Masukkan kata sandi baru untuk akun BrekVerse AI milikmu.":
    "Enter a new password for your BrekVerse AI account.",
  "Memeriksa tautan atur ulang...": "Checking reset link...",
  "Tautan atur ulang tidak valid atau sudah kedaluwarsa. Minta tautan baru dari halaman masuk.":
    "The reset link is invalid or has expired. Request a new link from the sign-in page.",
  "Kata sandi baru": "New password",
  "Ulangi kata sandi baru": "Repeat new password",
  "Simpan kata sandi baru": "Save new password",
  "Kata sandi diperbarui": "Password updated",
  "Kata sandi barumu sudah aktif. Kamu bisa langsung melanjutkan ke aplikasi.":
    "Your new password is active. You can continue to the app.",
  "Lanjut ke aplikasi": "Continue to app",
  "Lampirkan dokumen atau foto dari perangkat. File bisa dipratinjau di chat, tetapi belum dapat dianalisis atau dikirim ke AI karena backend dokumen belum tersedia.":
    "Attach a document or photo from your device. Files can be previewed in chat, but cannot yet be analyzed or sent to AI because the document backend is not available.",
  "Tombol ini membuka navigasi di layar kecil. Di layar lebar, sidebar sudah terlihat sehingga tombol menu disembunyikan. Setelah navigasi terbuka, pilih menu yang kamu inginkan dan aku akan terbang menjelaskan bagiannya.":
    "This button opens navigation on small screens. On wide screens the sidebar is already visible, so the menu button is hidden. Once navigation is open, choose the menu you want and I'll fly over to explain it.",
  "Kamu mau ngetik apa? Aku kepo nih, aku dekatkan diri ke kotak chat ya.":
    "What are you going to type? I'm curious, so I'll move closer to the chat box.",
  "Tugas & deadline": "Tasks & due dates",
  "Agent & persetujuan": "Agent & approvals",
  "Kelola daftar tugas": "Manage your task list",
  "Lihat jadwal dan deadline": "View schedule and due dates",
  "Tanya dan rangkum bersama AI": "Ask and summarize with AI",
  "Lihat layanan yang direncanakan": "View planned services",
  Pintasan: "Shortcuts",
  "Yang sudah dan belum tersedia di aplikasi":
    "What is and is not available in the app",
  "Angka di atas akan terisi setelah penyimpanan dan backend terhubung.":
    "The numbers above will fill in once storage and the backend are connected.",
  "Angka tugas hari ini": "Today's task numbers",
  "Belum ada tugas tersimpan": "No tasks saved yet",
  Terlambat: "Overdue",
  "Sumber tugas": "Task sources",
  "Cara tugas akan masuk ke daftar": "How tasks will enter the list",
  "Input manual": "Manual input",
  "Tulis tugas dan deadline setelah penyimpanan tersedia.":
    "Write tasks and due dates once storage is available.",
  "Dari dokumen": "From documents",
  "Minta AI membaca PDF tugas dan mengambil deadline.":
    "Ask the AI to read an assignment PDF and extract due dates.",
  "Dari kalender": "From the calendar",
  "Jadwal kuliah dan agenda tersinkron setelah integrasi aktif.":
    "Class schedules and events sync once the integration is active.",
  "Belum tercatat": "Not recorded yet",
  "Cara menghitung": "How it is calculated",
  "Aturan yang akan berlaku setelah data tersimpan":
    "Rules that will apply once data is saved",
  "Selesaikan minimal satu tugas pada hari itu.":
    "Complete at least one task that day.",
  "Hari tanpa tugas selesai memutus streak.":
    "A day without a completed task breaks the streak.",
  "Rekor terbaik menyimpan angka tertinggi.":
    "The best record keeps the highest number.",
  "Tugas selesai": "Tasks completed",
  "Sesi belajar": "Study sessions",
  "Rata-rata per hari": "Average per day",
  "Belum ada data 7 hari": "No 7-day data yet",
  "Rincian minggu ini": "This week's details",
  "Angka akan terisi setelah aktivitas tercatat.":
    "Numbers will fill in once activity is recorded.",
  "Jam belajar": "Study hours",
  "Belum ada sesi tercatat": "No sessions recorded yet",
  "Belum ada durasi tercatat": "No duration recorded yet",
  "Hari aktif": "Active days",
  "Belum ada hari aktif": "No active days yet",
  "Status layanan": "Service status",
  "Komponen yang dibutuhkan agent": "Components the agent needs",
  "Tool eksternal": "External tools",
  "Akses ke kalender, email, dan layanan lain.":
    "Access to the calendar, email, and other services.",
  "Persetujuan manusia": "Human approval",
  "Tindakan yang selalu minta izin": "Actions that always ask for permission",
  "Ubah atau hapus data": "Change or delete data",
  "Tugas, catatan, dan pengaturan pengguna.":
    "The user's tasks, notes, and settings.",
  "Email atas namamu.": "Email on your behalf.",
  "Buat event eksternal": "Create external events",
  "Acara di kalender atau layanan lain.":
    "Events in the calendar or another service.",
  "Persetujuan diminta saat tindakan dijalankan, bukan disimpan sebagai izin permanen.":
    "Approval is requested when the action runs, not stored as permanent permission.",
  "Kategori aktivitas": "Activity categories",
  "Riwayat percakapan belum disimpan.": "Conversation history is not saved yet.",
  "Eksekusi agent": "Agent runs",
  "Agent belum pernah menjalankan tindakan.":
    "The agent has not run any actions yet.",
  "Unggah lewat chat": "Upload through chat",
  "Lihat alur agent": "View agent flow",
  "Jadwal kuliah dan kegiatan hari ini":
    "Class schedule and activities for today",
  "Daftar tugas": "Task list",
  "Sebaran prioritas": "Priority breakdown",
  "Jumlah tugas per tingkat prioritas": "Tasks per priority level",
  Tinggi: "High",
  "Deadline dekat atau tugas penting": "Near deadline or important task",
  "Perlu selesai minggu ini": "Needs to be done this week",
  Rendah: "Low",
  "Bisa dijadwalkan nanti": "Can be scheduled later",
  "Status pengerjaan": "Progress status",
  "Progres tugas saat ini": "Current task progress",
  "Belum mulai": "Not started",
  "Belum ada progres": "No progress yet",
  Dikerjakan: "In progress",
  "Sedang berjalan": "Currently running",
  Selesai: "Done",
  "Sudah ditandai selesai": "Marked as done",
  "Angka streak": "Streak numbers",
  "Streak saat ini": "Current streak",
  "Belum ada hari tercatat": "No days recorded yet",
  "Rekor terbaik": "Best record",
  "Belum ada rekor": "No record yet",
  "Hari aktif minggu ini": "Active days this week",
  "Empat minggu terakhir": "Last four weeks",
  "Kanan berarti hari ini. Lingkaran kosong berarti belum ada aktivitas yang tercatat.":
    "The right side is today. An empty circle means no activity was recorded.",
  "Distribusi jenis aktivitas": "Activity type breakdown",
  "Tugas, dokumen, dan percakapan": "Tasks, documents, and conversations",
  "Aktivitas per mata kuliah": "Activity per course",
  "Rincian setelah tugas tersimpan": "Details once tasks are saved",
  "Belum ada mata kuliah tersimpan.": "No courses saved yet.",
  "Mata kuliah akan muncul dari tugas yang kamu simpan.":
    "Courses will appear from the tasks you save.",
  "Tindakan yang perlu kamu setujui": "Actions that need your approval",
  "Permintaan terakhir": "Latest requests",
  "Riwayat eksekusi agent": "Agent run history",
  "Belum ada permintaan yang dijalankan.": "No requests have been run yet.",
  "Riwayat eksekusi akan muncul setelah backend agent terhubung.":
    "Run history will appear once the agent backend is connected.",
  "Yang bisa diminta sekarang": "What you can ask for now",
  "Contoh permintaan untuk dikirim lewat chat":
    "Example requests to send through chat",
  "Kirim PDF lewat chat untuk dirangkum.":
    "Send a PDF through chat to be summarized.",
  "Minta agent membaca tanggal penting.":
    "Ask the agent to read important dates.",
  "Minta rencana dari daftar tugas.": "Ask for a plan from your task list.",
  "Riwayat aktivitas": "Activity history",
  "Kebijakan riwayat": "History policy",
  "Bagaimana aktivitas akan disimpan": "How activity will be stored",
  "Penyimpanan akun belum terhubung.": "Account storage is not connected yet.",
  Percakapan: "Conversations",
  "Sesi chat dengan agent": "Chat sessions with the agent",
  "Tugas yang diselesaikan": "Tasks completed",
  "Dokumen yang diproses": "Documents processed",
  Statistik: "Statistics",
  "Angka utama dan tren 7 hari terakhir": "Key numbers and a 7-day trend",
  "Tren 7 hari": "7-day trend",
  "Tugas selesai per hari": "Tasks completed per day",
  "Komposisi tugas": "Task composition",
  "Status pengerjaan dan prioritas": "Progress status and priority",
  "Belum ada data tugas": "No task data yet",
  "Terhubung ke Supabase": "Connected to Supabase",
  "Backend belum terhubung": "Backend not connected",
  "Tersimpan di akunmu": "Saved to your account",
  "Status belum selesai & dikerjakan": "To-do & in-progress tasks",
  "Belum ada deadline terdekat": "No upcoming due date",
  "Daftar tugas tersimpan di akun BrekVerse AI.":
    "Tasks are saved in your BrekVerse AI account.",
  "Masuk terlebih dahulu untuk menyimpan tugas.":
    "Sign in first to save tasks.",
  "Masuk terlebih dahulu untuk menambah tugas.":
    "Sign in first to add tasks.",
  "Contoh: Tugas Resume Jurnal": "Example: Journal Summary Assignment",
  Opsional: "Optional",
  "Menyimpan...": "Saving...",
  Simpan: "Save",
  Hapus: "Delete",
  "Memuat daftar tugas...": "Loading tasks...",
  "Klik Tambah tugas di atas atau minta Brexa membuatkan tugas lewat chat.":
    "Click Add task above or ask Brexa to create one through chat.",
  "Masuk ke akunmu terlebih dahulu untuk menyimpan dan memantau daftar tugas.":
    "Sign in first to save and track your task list.",
  "Tugas disimpan ke PostgreSQL Supabase melalui FastAPI dengan Row Level Security.":
    "Tasks are saved to Supabase PostgreSQL via FastAPI with Row Level Security.",
  "Masuk untuk memuat dan menyimpan daftar tugas ke akun Supabase milikmu.":
    "Sign in to load and save tasks to your Supabase account.",
  "Pengingat deadline akan muncul setelah tugas dengan tanggal tenggat tersimpan.":
    "Due-date reminders appear once tasks with due dates are saved.",
  "catatan tersimpan": "saved notes",
  "Masuk untuk memuat catatan": "Sign in to load notes",
  "Masuk untuk membuat catatan": "Sign in to create notes",
  "Memuat catatan...": "Loading notes...",
  "Tulis judul dan isi di editor sebelah kanan lalu klik Simpan.":
    "Write a title and content on the right editor, then click Save.",
  "Masuk terlebih dahulu untuk melihat atau membuat catatan.":
    "Sign in first to view or create notes.",
  "Catatan kosong": "Empty note",
  "Edit catatan": "Edit note",
  "Catatan disimpan langsung ke akun Supabase milikmu.":
    "Notes are saved directly to your Supabase account.",
  "Masuk terlebih dahulu untuk menyimpan catatan.":
    "Sign in first to save notes.",
  "Penyimpanan lokal akun aktif": "Account storage active",
  agenda: "events",
  "Memuat agenda...": "Loading events...",
  "Tambahkan agenda untuk tanggal ini di bawah.":
    "Add an event for this date below.",
  "Masuk terlebih dahulu untuk menyimpan agenda.":
    "Sign in first to save events.",
  "Judul agenda baru": "New event title",
  "Waktu mulai": "Start time",
  Tambah: "Add",
  "Hubungkan Google Calendar": "Connect Google Calendar",
  "Integrasi Google Calendar belum aktif; agenda disimpan di akun BrekVerse.":
    "Google Calendar integration is inactive; events are saved in your BrekVerse account.",
  "Tanya materi, unggah PDF/teks untuk dirangkum, atau minta Brexa menyiapkan rencana belajarmu.":
    "Ask about coursework, upload a PDF/text file to summarize, or ask Brexa to plan your studies.",
  "Belum ada percakapan. Masuk terlebih dahulu untuk terhubung ke AI agent.":
    "No conversations yet. Sign in first to connect to the AI agent.",
  "Persetujuan tindakan": "Action approval",
  Dieksekusi: "Executed",
  Ditolak: "Rejected",
  Setujui: "Approve",
  Tolak: "Reject",
  "Memproses bersama Brexa...": "Processing with Brexa...",
  "Masuk untuk mengirim pesan dan memproses dokumen bersama AI agent.":
    "Sign in to send messages and process documents with the AI agent.",
  "Data tersinkron": "Synced",
  "Data langsung dari Supabase": "Live data from Supabase",
  "Memuat...": "Loading...",
  Berjalan: "Running",
  Terkonfigurasi: "Configured",
  "Tersimpan di backend": "Stored on backend",
  "Aktif (Human-in-the-Loop)": "Active (Human-in-the-Loop)",
  "Menunggu API key": "Waiting for API key",
  "Status langsung dari endpoint kesehatan backend.":
    "Live status from the backend health endpoint.",
  Siap: "Ready",
  "Enam tahap orkestrasi LangGraph di backend.":
    "Six LangGraph orchestration stages on the backend.",
  "Sebagian aktif": "Partially active",
  "Backend siap": "Backend ready",
  "Perlu masuk": "Sign-in required",
  "Tersimpan di Supabase melalui FastAPI + RLS.":
    "Saved in Supabase via FastAPI + RLS.",
  "Masuk untuk memuat dan menyimpan tugas.":
    "Sign in to load and save tasks.",
  "Ekstraksi PDF, TXT, MD, dan CSV via PyMuPDF.":
    "PDF, TXT, MD, and CSV extraction via PyMuPDF.",
  "Masuk untuk mengunggah dokumen.": "Sign in to upload documents.",
  "LangGraph + OpenRouter siap dengan persetujuan pengguna.":
    "LangGraph + OpenRouter ready with user approval.",
  "Backend berjalan, menunggu API key OpenRouter.":
    "Backend running, waiting for OpenRouter API key.",
  "Angka di atas akan terisi setelah masuk dan backend terhubung.":
    "The numbers above will fill in once signed in and connected to the backend.",
  "Percakapan terhubung ke LangGraph & OpenRouter.":
    "Conversations connected to LangGraph & OpenRouter.",
  "dokumen diproses": "documents processed",
  "menunggu persetujuan": "awaiting approval",
  "Tindakan sensitif selalu meminta persetujuanmu.":
    "Sensitive actions always ask for your approval.",
  "Agenda disimpan di Supabase; integrasi Google Calendar belum aktif.":
    "Events are saved in Supabase; Google Calendar integration is not active yet.",
  "Hubungkan akun Google Calendar dengan izin resmi Google. Sinkronisasi jadwal otomatis belum aktif.":
    "Connect your Google Calendar account with official Google authorization. Automatic schedule sync is not active yet.",
  "Hubungkan akun Gmail dengan izin resmi Google. Fitur email di agent belum aktif.":
    "Connect your Gmail account with official Google authorization. Email features in the agent are not active yet.",
  "Hubungkan workspace Notion dengan izin resmi Notion. Ekspor catatan belum aktif.":
    "Connect your Notion workspace with official Notion authorization. Note export is not active yet.",
  "Token OAuth hanya disimpan di server dan bisa dihapus dengan memutuskan koneksi.":
    "OAuth tokens are stored only on the server and can be removed by disconnecting.",
  "Hubungkan Google Calendar, Gmail, dan Notion. Status di bawah dibaca langsung dari backend.":
    "Connect Google Calendar, Gmail, and Notion. The status below is read directly from the backend.",
  "Hubungkan Google Calendar, Gmail, dan Notion dengan izin eksplisit. Status koneksi dibaca langsung dari backend.":
    "Connect Google Calendar, Gmail, and Notion with explicit permission. Connection status is read directly from the backend.",
  "Status integrasi belum dapat dimuat dari backend. Pastikan server FastAPI berjalan.":
    "Integration status could not be loaded from the backend. Make sure the FastAPI server is running.",
  "Token OAuth disimpan hanya di server dan dapat dihapus dengan memutuskan koneksi.":
    "OAuth tokens are stored only on the server and can be removed by disconnecting.",
  "Tombol Hubungkan membuka halaman izin resmi penyedia layanan.":
    "The Connect button opens the provider's official authorization page.",
  "Siap dihubungkan": "Ready to connect",
  "Terhubung": "Connected",
  "Tidak diketahui": "Unknown",
  "Memeriksa status...": "Checking status...",
  "{count} terhubung": "{count} connected",
  "{count} siap dihubungkan": "{count} ready to connect",
  "Masuk untuk menghubungkan": "Sign in to connect",
  "Putuskan": "Disconnect",
  "Memutuskan...": "Disconnecting...",
  "Membuka halaman izin...": "Opening authorization page...",
  "Integrasi belum dikonfigurasi di server.":
    "The integration is not configured on the server.",
  "Gagal memulai koneksi integrasi. Coba lagi.":
    "Could not start the integration connection. Try again.",
  "Tutup jendela, sesi suara tetap aktif":
    "Close window, voice session stays active",
  "Sedang berpikir": "Thinking",
  "Brexa sedang berbicara": "Brexa is speaking",
  "Sesi suara aktif": "Voice session active",
  "Siap ngobrol": "Ready to chat",
  "Coba “Apakah ada tugas hari ini?”, “Buka Flow Designer”, “Buka sidebar”, atau “Jelaskan halaman ini”. Kamu juga bisa mengetik perintah atau pertanyaan.":
    "Try “Do I have any tasks today?”, “Open Flow Designer”, “Open the sidebar”, or “Explain this page”. You can also type commands or questions.",
  "Suara bawaan browser": "Browser default voice",
  "suara pria": "male voice",
  "suara pilihan browser": "browser-selected voice",
  "suara Indonesia": "Indonesian voice",
  "suara Indonesia (pria)": "Indonesian voice (male)",
  "Bahasa lain": "Other languages",
  "Belum ada suara Bahasa Indonesia di browser ini. Brexa tetap membaca teks Indonesia; pasang paket bahasa Indonesia atau gunakan Microsoft Edge agar suara Indonesia tersedia.":
    "No Indonesian voice is installed in this browser yet. Brexa will still read Indonesian text; install the Indonesian language pack or use Microsoft Edge to get an Indonesian voice.",
  "Menutup jendela ini tidak mengakhiri sesi suara—Brexa tetap mendengarkan dan berbicara. Hentikan lewat tombol “Akhiri sesi”. Suara natural memerlukan konfigurasi Azure Speech.":
    "Closing this window does not end the voice session—Brexa keeps listening and speaking. Stop it with the “End session” button. Natural voices require Azure Speech configuration.",
  "Hentikan obrolan suara": "Stop voice chat",
  "Mulai obrolan suara": "Start voice chat",
  "Menutup jendela ini tidak mengakhiri sesi suara—Brexa tetap mendengarkan dan berbicara. Hentikan lewat tombol “Akhiri sesi”. Browser memilih suara pria jika tersedia.":
    "Closing this window does not end the voice session—Brexa keeps listening and speaking. Stop it with the “End session” button. The browser prefers a male voice when available.",
  "Sesi suara Brexa": "Brexa voice session",
  "Brexa mendengarkan": "Brexa is listening",
  "Brexa berpikir": "Brexa is thinking",
  "Brexa berbicara": "Brexa is speaking",
  "Katakan “Buka tugas” atau tanyakan deadline terdekat.":
    "Say “Open tasks” or ask about your nearest deadline.",
  "Buka jendela obrolan suara": "Open voice chat window",
  "Buka jendela": "Open window",
  "Akhiri sesi suara": "End voice session",
  Template: "Template",
  "Pilih template diagram": "Choose diagram template",
  "Flowchart alur belajar": "Study flow flowchart",
  "Use case belajar": "Study use case",
  "Kanvas kosong": "Empty canvas",
  "Batalkan perubahan terakhir": "Undo last change",
  "Batalkan (Ctrl+Z)": "Undo (Ctrl+Z)",
  Batal: "Undo",
  "Ulangi perubahan": "Redo change",
  Ulangi: "Redo",
  "Simpan diagram di browser": "Save diagram in browser",
  "Latar PNG": "PNG background",
  "Pilih latar PNG": "Choose PNG background",
  "Ekspor diagram sebagai file JSON": "Export diagram as JSON file",
  "Ekspor JSON": "Export JSON",
  "Impor diagram dari file JSON": "Import diagram from JSON file",
  "Impor JSON": "Import JSON",
  "Ekspor diagram sebagai PNG": "Export diagram as PNG",
  "Mengekspor...": "Exporting...",
  "Ekspor PNG": "Export PNG",
  "Panel alat dan node": "Tools and nodes panel",
  Alat: "Tools",
  "Pilih dan seret node": "Select and drag nodes",
  "Pilih & geser": "Select & drag",
  "Klik dua node untuk menghubungkannya": "Click two nodes to connect them",
  "Tambah node": "Add node",
  "Mulai / Selesai": "Start / End",
  Proses: "Process",
  Keputusan: "Decision",
  "Input / Output": "Input / Output",
  Aktor: "Actor",
  "Use Case": "Use Case",
  "Kanvas diagram Flow": "Flow diagram canvas",
  "Kanvas masih kosong": "The canvas is still empty",
  "Tambahkan node dari panel kiri, lalu aktifkan alat Hubungkan untuk menarik panah antar-node.":
    "Add nodes from the left panel, then turn on the Connect tool to draw arrows between nodes.",
  "Panel properti diagram": "Diagram properties panel",
  "Judul diagram": "Diagram title",
  "Contoh: Alur pengerjaan tugas": "Example: Assignment workflow",
  "Node terpilih": "Selected node",
  "Label node": "Node label",
  "Tulis label node": "Write a node label",
  "Tekan Enter untuk baris baru. Seret node di kanvas untuk memindahkannya.":
    "Press Enter for a new line. Drag the node on the canvas to move it.",
  Duplikat: "Duplicate",
  "Hapus node terpilih": "Delete selected node",
  "Hubungan terpilih": "Selected connection",
  "Label hubungan (opsional)": "Connection label (optional)",
  "Contoh: Ya / Tidak": "Example: Yes / No",
  "Hapus hubungan": "Delete connection",
  "Hapus hubungan terpilih": "Delete selected connection",
  "Cara pakai": "How to use",
  "Pilih node atau garis untuk mengubah label dan menghapusnya.":
    "Select a node or line to edit its label or delete it.",
  "Seret node untuk memindahkan posisi di kanvas.":
    "Drag a node to move it around the canvas.",
  "Aktifkan Hubungkan, lalu klik node asal dan node tujuan untuk membuat panah.":
    "Turn on Connect, then click the source node and the target node to create an arrow.",
  "Tekan Delete untuk menghapus item terpilih, Esc untuk batal memilih.":
    "Press Delete to remove the selected item, Esc to clear the selection.",
  node: "nodes",
  hubungan: "connections",
  kanvas: "canvas",
  "Tersimpan otomatis di browser pukul": "Auto-saved in this browser at",
  "Perubahan disimpan otomatis di browser ini.":
    "Changes are saved automatically in this browser.",
  "Ekspor PNG merender diagram ke gambar 2× resolusi. Ekspor JSON menyimpan diagram agar bisa diimpor kembali.":
    "Export PNG renders the diagram at 2× resolution. Export JSON saves the diagram so it can be imported again.",
  "Flow Designer": "Flow Designer",
  "Aku asisten AI di BrekVerse. Aku bebas terbang ke seluruh layar, jadi dekatkan saja kursor ke menu mana pun: aku akan menghampiri, menunjuk, lalu menjelaskan bagian itu. Kamu juga bisa ngobrol suara denganku lewat menu Ngobrol bareng Brexa.":
    "I'm the AI assistant in BrekVerse. I can fly anywhere on screen, so just move your cursor near any menu: I'll come over, point, and explain that section. You can also talk to me by voice through the Talk with Brexa menu.",
  "Ini Flow Designer. Mau menggambar diagram alur atau use case?":
    "This is Flow Designer. Want to draw a flowchart or use case diagram?",
  "Ruang utama untuk mengobrol dengan agent BrekVerse: bertanya, merangkum dokumen PDF/teks, menyusun rencana belajar, dan menjalankan langkah agent dengan persetujuan. Setelah masuk, percakapan dan dokumen tersimpan di akunmu; tamu mendapat 10 prompt gratis lewat gateway server.":
    "The main space to chat with the BrekVerse agent: ask questions, summarize PDF/text documents, plan your studies, and run agent steps with approval. Once signed in, conversations and documents are saved to your account; guests get 10 free prompts through the server gateway.",
  "Membuka ruang chat kosong. Setelah masuk, percakapan baru tersimpan di akunmu; tamu memakai sesi sementara tanpa riwayat.":
    "Opens an empty chat space. Once signed in, new conversations are saved to your account; guests use a temporary session without history.",
  "Menampilkan ringkasan dari akunmu: tugas prioritas, agenda terdekat, progres tugas, aktivitas, dan permintaan persetujuan agent. Saat belum masuk atau backend belum terhubung, halaman menampilkan status kosong yang jujur.":
    "Shows a summary from your account: priority tasks, upcoming events, task progress, activity, and agent approval requests. When you are not signed in or the backend is not connected, the page shows an honest empty state.",
  "Mengelola tugas dengan mata kuliah, deadline, prioritas, dan status pengerjaan. Setelah masuk, tugas tersimpan di akunmu dan pengingat deadline dapat muncul lewat notifikasi.":
    "Manages tasks with courses, due dates, priorities, and progress status. Once signed in, tasks are saved to your account and due-date reminders can appear through notifications.",
  "Mengatur jadwal dan agenda dalam tampilan hari, minggu, dan bulan. Agenda tersimpan di akunmu setelah masuk. Koneksi Google Calendar sudah bisa diotorisasi, tetapi sinkronisasi jadwal otomatis belum aktif.":
    "Organizes schedules and events in day, week, and month views. Events are saved to your account once signed in. Google Calendar can be authorized, but automatic schedule sync is not active yet.",
  "Menyimpan catatan belajar beserta pencarian judul dan isi. Setelah masuk, catatan tersimpan di akunmu.":
    "Stores study notes with title and content search. Once signed in, notes are saved to your account.",
  "Flow Designer untuk menggambar flowchart, use case, dan diagram alur lain. Seret node, hubungkan dengan panah, ubah label, pakai template, lalu ekspor hasilnya sebagai PNG atau JSON. Diagram tersimpan otomatis di browser ini.":
    "Flow Designer for drawing flowcharts, use cases, and other diagrams. Drag nodes, connect them with arrows, edit labels, use templates, and export the result as PNG or JSON. Diagrams are auto-saved in this browser.",
  "Menghubungkan akun Google Calendar, Gmail, dan Notion lewat OAuth resmi. Status koneksi dibaca dari backend; sinkronisasi jadwal, fitur email agent, dan ekspor catatan Notion belum aktif.":
    "Connects Google Calendar, Gmail, and Notion accounts via official OAuth. Connection status is read from the backend; schedule sync, agent email features, and Notion note export are not active yet.",
  "Mengatur tampilan, preferensi chat, perilaku Brexa, notifikasi, model AI, dan integrasi. Preferensi tampilan disimpan di browser ini.":
    "Manages appearance, chat preferences, Brexa's behavior, notifications, AI models, and integrations. Appearance preferences are saved in this browser.",
  "Masuk atau buat akun lewat Supabase Auth untuk menyimpan tugas, catatan, kalender, dan riwayat percakapan secara pribadi.":
    "Sign in or create an account via Supabase Auth to privately save tasks, notes, calendar events, and conversation history.",
  "Lampirkan dokumen atau foto dari perangkat. Setelah masuk, file PDF, TXT, MD, dan CSV diunggah ke backend untuk dianalisis agent; gambar dipratinjau secara lokal.":
    "Attach a document or photo from your device. Once signed in, PDF, TXT, MD, and CSV files are uploaded to the backend for the agent to analyze; images are previewed locally.",
  "Ringkasan kalender": "Calendar summary",
  "Agenda minggu ini": "This week's events",
  "Agenda berikutnya": "Next event",
  "Masuk untuk melihat agenda": "Sign in to see your schedule",
  "Belum ada agenda mendatang": "No upcoming events yet",
  "Menunggu data agenda": "Waiting for calendar data",
  "agenda bulan ini": "events this month",
  "Lompat ke agenda": "Jump to event",
  "Agenda cepat": "Quick add",
  "Rentang minggu ini": "This week range",
  "Garis waktu agenda": "Event timeline",
  "Tambah agenda": "Add event",
  "Tambahkan agenda untuk tanggal ini di panel Agenda.":
    "Add an event for this date in the Agenda panel.",
  "Buka halaman Integrasi untuk menghubungkan Google Calendar.":
    "Open the Integrations page to connect Google Calendar.",
  "Agenda disimpan di Supabase; sinkronisasi Google Calendar otomatis belum aktif.":
    "Events are stored in Supabase; automatic Google Calendar sync is not active yet.",
  "Kata": "Words",
  "karakter": "characters",
  "Progres tugas": "Task progress",
  "dari": "of",
  "selesai": "done",
  "Pilih catatan": "Select a note",
  "Catatan aktif": "Active note",
  "Kembali": "Back",
  "Kembali ke halaman sebelumnya": "Go back to the previous page",
  "Halaman obrolan suara Brexa": "Brexa voice conversation page",
  "Subtitle Brexa": "Brexa subtitles",
  "Mau ngobrol apa hari ini?": "What would you like to talk about today?",
  "Mulai ngobrol suara": "Start voice chat",
  "Suara aktif": "Sound on",
  "Suara mati": "Sound off",
  "Matikan suara Brexa": "Turn Brexa's voice off",
  "Nyalakan suara Brexa": "Turn Brexa's voice on",
  "Suara belum didukung di browser ini. Jawaban tetap muncul sebagai teks.":
    "Voice output is not supported in this browser. Replies still appear as text.",
  "Riwayat obrolan": "Conversation history",
  "Tampilkan riwayat obrolan": "Show conversation history",
  "Sembunyikan riwayat obrolan": "Hide conversation history",
  "Tutup riwayat obrolan": "Close conversation history",
  "Belum ada obrolan. Mulai dengan suara atau ketik pesan di bawah.":
    "No conversation yet. Start with your voice or type a message below.",
  "Kamu": "You",
  "Riwayat": "History",
};

export function translate(language: AppLanguage, source: string): string {
  if (language === "id") return source;
  return ADDITIONAL_ENGLISH_COPY[source] ?? ENGLISH_COPY[source] ?? source;
}

export function useTranslate() {
  const { language } = useAppPreferences();
  return useCallback(
    (source: string) => translate(language, source),
    [language]
  );
}
