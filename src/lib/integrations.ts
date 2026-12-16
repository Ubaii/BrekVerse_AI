import {
  CalendarDays,
  Mail,
  MessageCircle,
  NotebookText,
  type LucideIcon,
} from "lucide-react";

export const INTEGRATIONS: {
  name: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    name: "Google Calendar",
    description:
      "Rencana: menyinkronkan jadwal kuliah dan deadline setelah backend tersedia.",
    icon: CalendarDays,
  },
  {
    name: "Gmail",
    description:
      "Rencana: membaca dan mengirim email dengan izin eksplisit pengguna.",
    icon: Mail,
  },
  {
    name: "WhatsApp",
    description:
      "Rencana: mengirim pengingat atau pesan setelah koneksi resmi tersedia.",
    icon: MessageCircle,
  },
  {
    name: "Notion",
    description:
      "Rencana: menyimpan catatan dan ringkasan ke halaman Notion pilihanmu.",
    icon: NotebookText,
  },
];

export const INTEGRATION_RULES = [
  "Setiap layanan meminta izin eksplisit sebelum data dibaca.",
  "Agent tidak mengirim pesan atau membuat event tanpa persetujuan saat itu.",
  "Akses bisa dicabut kapan saja; token tidak disimpan di frontend.",
  "Status koneksi hanya berubah setelah backend benar-benar terhubung.",
];
