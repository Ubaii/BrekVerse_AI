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
  chat: "Di sini kamu bisa berinteraksi dengan agent BrekVerse untuk bertanya, merangkum dokumen, menyusun rencana belajar, dan mengelola tugas. Setiap tindakan yang mengirim atau mengubah data memerlukan persetujuanmu. Saat ini, balasan AI belum aktif karena backend agent dan 9Router belum terhubung, sehingga pesan hanya tampil di layar dan belum tersimpan.",
  newchat:
    "Di sini kamu bisa memulai percakapan baru tanpa menghapus riwayat chat sebelumnya. gunakan fitur ini saat ingin membahasa topik berbeda agar setiap percakapan tetap terorganisir.",
  dashboard:
    "Dashboard menampilkan ringkasan aktivitasmu, mulai dari tugas terdekat, jadwal hari ini, hingga statistik produktivitas. Saat ini, data belum tersedia karena backend belum terhubung.",
  tasks:
    "Di sini kamu bisa mengelola tugas, mulai dari judul, mata kuliah, deadline, prioritas, hingga status pengerjaan. Kamu juga bisa membagi tugas besar menjadi langkah-langkah kecil agar lebih mudah diselesaikan. Saat ini, fitur penyimpanan tugas belum aktif karena backend belum tersedia.",
  calendar:
    "Kalender membantu mengatur jadwal kuliah, deadline tugas, dan waktu belajar dalam tampilan mingguan atau bulanan. Nantinya, kamu juga bisa menghubungkan Google Calender dengan persetujuanmu Saat ini, integrasi belum aktif.",
  notes:
    "Di sini kamu bisa menyimpan catatan, rangkuman materi, dan hasil ringkasan dokumen. Catatan juga bisa dikelompokkan berdasarkan tugas atau mata kuliah agar lebih mudah ditemukan. Saat ini, fitur catatan belum aktif karena backend belum tersedia",
  integrations:
    "Di sini kamu bisa menghubungkan BrekVerse dengan layanan seperti Google Calender, Gmail, WhatsApp, dan Notion Setiap koneksi dan tindakan agent memerlukan persetujuan darimu. Kamu juga bisa mencabut akses kapan saja. Saat ini, integrasi belum aktif.",
  settings:
    "Di sini kamu bisa mengatur tampilan BrekVerse, seperti tema terang dan gelap, preferensi chat, serta cara Brexa berinterksi denganmu. Kamu juga bisa mengelola privasi, data, model AI, dan integrasi layanan.",
  login:
    "Dari sini kamu masuk atau membuat akun. Akun dibutuhkan agar tugas, catatan, dan riwayat chat tersimpan atas namamu sendiri dan tidak bercampur dengan pengguna lain. Autentikasi belum tersambung ke backend, jadi form ini baru memvalidasi isian di sisi tampilan; belum ada akun sungguhan yang dibuat dan belum ada data yang dikirim.",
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
