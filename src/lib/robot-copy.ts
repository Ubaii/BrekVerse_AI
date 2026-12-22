export const FEATURE_LABELS: Record<string, string> = {
  chat: "Chat",
  newchat: "Chat baru",
  dashboard: "Dashboard",
  tasks: "Tugas",
  calendar: "Kalender",
  notes: "Catatan",
  flow: "Flow Designer",
  integrations: "Integrasi",
  settings: "Pengaturan",
  login: "Masuk atau daftar",
};

export const ROBOT_NAME = "Brexa";

export const GREETING_HELLO = "Hai! Aku Brexa.";

export const GREETING_INTRO =
  "Aku asisten AI di BrekVerse. Aku bebas terbang ke seluruh layar, jadi dekatkan saja kursor ke menu mana pun: aku akan menghampiri, menunjuk, lalu menjelaskan bagian itu. Kamu juga bisa ngobrol suara denganku lewat menu Ngobrol bareng Brexa.";

export const HOVER_LINES: Record<string, string> = {
  chat: "Ini fitur Chat. Kamu mau masuk ke ruang obrolan?",
  newchat: "Ini Chat baru. Mau mulai percakapan dari awal?",
  dashboard: "Ini fitur Dashboard. Kamu mau masuk ke situ ya?",
  tasks: "Ini fitur Tugas. Kamu mau masuk ke situ ya?",
  calendar: "Ini fitur Kalender. Kamu mau masuk ke situ ya?",
  notes: "Ini fitur Catatan. Kamu mau masuk ke situ ya?",
  flow: "Ini Flow Designer. Mau menggambar diagram alur atau use case?",
  integrations: "Ini fitur Integrasi. Mau lihat layanan yang bisa disambungkan?",
  settings: "Ini Pengaturan. Mau atur tema dan perilaku Brexa di sini?",
  login: "Ini tombol Masuk atau daftar. Mau bikin akun dulu?",
};

export const DETAIL_LINES: Record<string, string> = {
  chat:
    "Ruang utama untuk mengobrol dengan agent BrekVerse: bertanya, merangkum dokumen PDF/teks, menyusun rencana belajar, dan menjalankan langkah agent dengan persetujuan. Setelah masuk, percakapan dan dokumen tersimpan di akunmu; tamu mendapat 10 prompt gratis lewat gateway server.",

  newchat:
    "Membuka ruang chat kosong. Setelah masuk, percakapan baru tersimpan di akunmu; tamu memakai sesi sementara tanpa riwayat.",

  dashboard:
    "Menampilkan ringkasan dari akunmu: tugas prioritas, agenda terdekat, progres tugas, aktivitas, dan permintaan persetujuan agent. Saat belum masuk atau backend belum terhubung, halaman menampilkan status kosong yang jujur.",

  tasks:
    "Mengelola tugas dengan mata kuliah, deadline, prioritas, dan status pengerjaan. Setelah masuk, tugas tersimpan di akunmu dan pengingat deadline dapat muncul lewat notifikasi.",

  calendar:
    "Mengatur jadwal dan agenda dalam tampilan hari, minggu, dan bulan. Agenda tersimpan di akunmu setelah masuk. Koneksi Google Calendar sudah bisa diotorisasi, tetapi sinkronisasi jadwal otomatis belum aktif.",

  notes:
    "Menyimpan catatan belajar beserta pencarian judul dan isi. Setelah masuk, catatan tersimpan di akunmu.",

  flow:
    "Flow Designer untuk menggambar flowchart, use case, dan diagram alur lain. Seret node, hubungkan dengan panah, ubah label, pakai template, lalu ekspor hasilnya sebagai PNG atau JSON. Diagram tersimpan otomatis di browser ini.",

  integrations:
    "Menghubungkan akun Google Calendar, Gmail, dan Notion lewat OAuth resmi. Status koneksi dibaca dari backend; sinkronisasi jadwal, fitur email agent, dan ekspor catatan Notion belum aktif.",

  settings:
    "Mengatur tampilan, preferensi chat, perilaku Brexa, notifikasi, model AI, dan integrasi. Preferensi tampilan disimpan di browser ini.",

  login:
    "Masuk atau buat akun lewat Supabase Auth untuk menyimpan tugas, catatan, kalender, dan riwayat percakapan secara pribadi.",
};

export const CONTROL_HINTS: Record<string, string> = {
  attach:
    "Lampirkan dokumen atau foto dari perangkat. Setelah masuk, file PDF, TXT, MD, dan CSV diunggah ke backend untuk dianalisis agent; gambar dipratinjau secara lokal.",
  menu:
    "Tombol ini membuka navigasi di layar kecil. Di layar lebar, sidebar sudah terlihat sehingga tombol menu disembunyikan. Setelah navigasi terbuka, pilih menu yang kamu inginkan dan aku akan terbang menjelaskan bagiannya.",
};

export const COMPOSER_LINE =
  "Kamu mau ngetik apa? Aku kepo nih, aku dekatkan diri ke kotak chat ya.";

export const ATTACH_LINE = CONTROL_HINTS.attach;
