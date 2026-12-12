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
  chat: "Chat adalah ruang utama tempat kamu berbicara dengan agent BrekVerse. Di sini nanti kamu bisa bertanya tentang materi kuliah, meminta ringkasan dokumen, menyusun rencana belajar, memecah tugas besar menjadi langkah kecil, sampai meminta agent memeriksa deadline. Setiap percakapan akan punya riwayat sendiri, dan setiap tindakan yang mengubah atau mengirim data harus kamu setujui lebih dulu. Saat ini tampilan chat sudah bisa dipakai mengetik, tetapi balasan AI belum aktif karena backend agent dan 9Router belum tersambung. Pesan yang kamu kirim baru tercatat di layar dan belum disimpan.",
  newchat:
    "Chat baru membuka percakapan kosong tanpa menghapus riwayat percakapan sebelumnya. Gunakan ini saat kamu ingin berganti topik, misalnya dari pembahasan Metode Numerik ke rencana belajar mingguan, supaya konteks obrolan tetap rapi dan tidak tercampur.",
  dashboard:
    "Dashboard adalah ringkasan seluruh aktivitasmu dalam satu layar. Nanti di sini akan terlihat tugas dengan deadline terdekat, jadwal hari ini, progres belajar minggu ini, dan statistik produktivitas yang dihitung dari data nyata. Dari dashboard kamu bisa menentukan prioritas tanpa membuka menu satu per satu. Saat ini data akademik belum punya backend, jadi halaman Dashboard masih berupa kerangka dan belum menampilkan angka apa pun.",
  tasks:
    "Tugas dipakai untuk mengelola semua assignment: judul, mata kuliah, deadline, prioritas, status pengerjaan, dan catatan tambahan. Satu tugas besar bisa dipecah menjadi langkah-langkah kecil, lalu progresnya dipantau sampai selesai. Nanti agent juga bisa mengingatkan tugas yang mendekati deadline. Tampilan dan penyimpanan tugas belum dibuat karena backend belum tersedia, jadi belum ada tugas yang benar-benar tersimpan.",
  calendar:
    "Kalender menyatukan deadline tugas, jadwal kuliah, dan blok waktu belajar dalam satu tampilan mingguan atau bulanan. Nantinya kamu bisa menyinkronkan Google Calendar dengan izin eksplisit, dan agent hanya boleh menulis event setelah kamu menyetujuinya. Saat ini kalender masih berupa rencana; belum ada koneksi ke layanan kalender mana pun.",
  notes:
    "Catatan menyimpan rangkuman materi, hasil ringkasan PDF, dan ide yang muncul saat kamu mengobrol dengan agent. Setiap catatan nantinya bisa dikaitkan ke tugas atau mata kuliah tertentu supaya mudah dicari kembali, lengkap dengan pencarian kata kunci. Tampilan dan penyimpanan catatan belum tersedia karena masih menunggu backend.",
  integrations:
    "Integrasi menghubungkan BrekVerse dengan layanan lain seperti Google Calendar, Gmail, WhatsApp, dan Notion. Setiap koneksi membutuhkan izin eksplisit darimu, dan agent tidak akan mengirim pesan atau membuat event tanpa persetujuan saat itu juga. Kamu juga bisa mencabut akses kapan saja dari Pengaturan. Saat ini belum ada satu pun layanan yang benar-benar tersambung, jadi semua status di halaman Integrasi masih kosong secara jujur.",
  settings:
    "Pengaturan dibagi menjadi beberapa halaman: Tampilan, Chat, Brexa, Privasi dan data, Model AI, Integrasi, serta Tentang. Di Tampilan kamu memilih tema Default, Terang, atau Gelap, ukuran teks chat, sidebar ringkas, dan pengurangan animasi. Halaman Chat mengatur Enter untuk mengirim, fokus otomatis, saran prompt, penyimpanan draf, lebar percakapan, waktu pesan, dan pintasan keyboard. Brexa bisa disembunyikan, diatur perkenalan, penjelasan, reaksi, ukuran, dan geraknya. Halaman data menyediakan rincian penyimpanan, ekspor JSON, hapus draf, dan reset dua langkah. Halaman Model AI serta Integrasi menampilkan status yang jujur karena backend belum tersambung.",
  login:
    "Dari sini kamu masuk atau membuat akun. Akun dibutuhkan agar tugas, catatan, dan riwayat chat tersimpan atas namamu sendiri dan tidak bercampur dengan pengguna lain. Autentikasi belum tersambung ke backend, jadi form ini baru memvalidasi isian di sisi tampilan; belum ada akun sungguhan yang dibuat dan belum ada data yang dikirim.",
};

export const CONTROL_HINTS: Record<string, string> = {
  attach:
    "Tombol lampiran ini belum aktif. Nanti di sini kamu bisa mengunggah PDF tugas untuk diringkas, dicari isinya, dan diambil deadline-nya oleh agent. Untuk sekarang belum ada pemrosesan file karena backend dokumen belum tersedia.",
  menu:
    "Tombol ini membuka navigasi di layar kecil. Di layar lebar, sidebar sudah terlihat sehingga tombol menu disembunyikan. Setelah navigasi terbuka, pilih menu yang kamu inginkan dan aku akan terbang menjelaskan bagiannya.",
};

export const COMPOSER_LINE =
  "Kamu mau ngetik apa? Aku kepo nih, aku dekatkan diri ke kotak chat ya.";

export const ATTACH_LINE = CONTROL_HINTS.attach;
