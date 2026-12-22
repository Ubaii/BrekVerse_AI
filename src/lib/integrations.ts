import {
  CalendarDays,
  Mail,
  NotebookText,
  type LucideIcon,
} from "lucide-react";

export const INTEGRATIONS: {
  id: string;
  name: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    id: "google_calendar",
    name: "Google Calendar",
    description:
      "Hubungkan akun Google Calendar dengan izin resmi Google. Sinkronisasi jadwal otomatis belum aktif.",
    icon: CalendarDays,
  },
  {
    id: "gmail",
    name: "Gmail",
    description:
      "Hubungkan akun Gmail dengan izin resmi Google. Fitur email di agent belum aktif.",
    icon: Mail,
  },
  {
    id: "notion",
    name: "Notion",
    description:
      "Hubungkan workspace Notion dengan izin resmi Notion. Ekspor catatan belum aktif.",
    icon: NotebookText,
  },
];

export const INTEGRATION_RULES = [
  "Setiap layanan meminta izin eksplisit sebelum data dibaca.",
  "Agent tidak mengirim pesan atau membuat event tanpa persetujuan saat itu.",
  "Token OAuth hanya disimpan di server dan bisa dihapus dengan memutuskan koneksi.",
  "Status koneksi hanya berubah setelah backend benar-benar terhubung.",
];

export function integrationName(id: string): string {
  return INTEGRATIONS.find((item) => item.id === id)?.name ?? id;
}
