export const FEATURE_LABELS: Record<string, string> = {
  chat: "Chat",
  newchat: "Chat baru",
  dashboard: "Dashboard",
  tasks: "Tugas",
  calendar: "Kalender",
  notes: "Catatan",
  integrations: "Integrasi",
  settings: "Pengaturan",
  login: "Masuk atau daftar",
};

export const ROBOT_NAME = "Brexa";

export const GREETING_HELLO = "Hai! Aku Brexa.";

export const GREETING_INTRO =
  "Aku asisten AI di BrekVerse. Aku bebas terbang ke seluruh layar, jadi dekatkan saja kursor ke menu mana pun: aku akan menghampiri, menunjuk, lalu menjelaskan bagian itu. Coba juga buka Pengaturan, di sana tema terang, gelap, dan ikut sistem sudah bisa dipakai.";

export const HOVER_LINES: Record<string, string> = {
  chat: "Ini fitur Chat. Kamu mau masuk ke ruang obrolan?",
  newchat: "Ini Chat baru. Mau mulai percakapan dari awal?",
  dashboard: "Ini fitur Dashboard. Kamu mau masuk ke situ ya?",
  tasks: "Ini fitur Tugas. Kamu mau masuk ke situ ya?",
  calendar: "Ini fitur Kalender. Kamu mau masuk ke situ ya?",
  notes: "Ini fitur Catatan. Kamu mau masuk ke situ ya?",
  integrations: "Ini fitur Integrasi. Mau lihat layanan yang bisa disambungkan?",
  settings: "Ini Pengaturan. Mau atur tema dan perilaku Brexa di sini?",
  login: "Ini tombol Masuk atau daftar. Mau bikin akun dulu?",
};


export const DETAIL_LINES: Record<string, string> = {
  chat: "Ruang utama untuk berinteraksi dengan agent BrekVerse, mulai dari bertanya, memahami materi, merangkum dokumen, hingga menyusun rencana belajar. Saat ini fitur chat belum terhubung ke backend AI, sehingga pesan belum diproses atau disimpan.",

  newchat:
    "Membuka ruang chat kosong. Pesan hanya tampil selama halaman ini terbuka dan tidak tersimpan sebagai riwayat.",

  dashboard:
    "Menampilkan ringkasan aktivitas akademik, seperti deadline tugas, jadwal kuliah, progres belajar, dan statistik produktivitas. Saat ini masih berupa kerangka karena backend belum tersedia.",

  tasks:
    "Mengelola tugas berdasarkan mata kuliah, deadline, prioritas, dan status pengerjaan. Tugas juga dapat dipecah menjadi langkah kecil untuk memantau progres. Penyimpanan belum tersedia.",

  calendar:
    "Mengatur deadline tugas, jadwal kuliah, dan waktu belajar dalam tampilan mingguan atau bulanan. Sinkronisasi Google Calendar direncanakan dengan persetujuan pengguna.",

  notes:
    "Menyimpan rangkuman materi, hasil ringkasan dokumen, dan ide penting agar mudah ditemukan kembali. Fitur penyimpanan dan pencarian masih dalam pengembangan.",

  integrations:
    "Menghubungkan BrekVerse dengan layanan seperti Google Calendar, Gmail, WhatsApp, dan Notion. Setiap koneksi membutuhkan izin pengguna dan dapat dicabut kapan saja. Saat ini belum ada layanan yang terhubung.",

  settings:
    "Mengatur tampilan, preferensi chat, Brexa, privasi, model AI, dan integrasi. Beberapa pengaturan masih menunggu dukungan backend.",

  login:
    "Masuk atau buat akun untuk menyimpan tugas, catatan, dan riwayat percakapan secara pribadi. Saat ini autentikasi belum terhubung ke backend.",
};


export const CONTROL_HINTS: Record<string, string> = {
  attach:
    "Lampirkan dokumen atau foto dari perangkat. File bisa dipratinjau di chat, tetapi belum dapat dianalisis atau dikirim ke AI karena backend dokumen belum tersedia.",
  menu:
    "Tombol ini membuka navigasi di layar kecil. Di layar lebar, sidebar sudah terlihat sehingga tombol menu disembunyikan. Setelah navigasi terbuka, pilih menu yang kamu inginkan dan aku akan terbang menjelaskan bagiannya.",
};

export const COMPOSER_LINE =
  "Kamu mau ngetik apa? Aku kepo nih, aku dekatkan diri ke kotak chat ya.";

export const ATTACH_LINE = CONTROL_HINTS.attach;
