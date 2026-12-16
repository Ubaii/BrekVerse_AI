"use client";

import { useState, useSyncExternalStore } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import { PageHeader, Section } from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";
import { useTranslate } from "../../lib/i18n";

type PermissionStatus = "checking" | "unsupported" | NotificationPermission;

const PERMISSION_EVENT = "brekverse-notification-permission-change";

function getPermission(): PermissionStatus {
  if (typeof window === "undefined") return "checking";
  return "Notification" in window
    ? window.Notification.permission
    : "unsupported";
}

function subscribePermission(onChange: () => void) {
  window.addEventListener(PERMISSION_EVENT, onChange);
  window.addEventListener("focus", onChange);
  return () => {
    window.removeEventListener(PERMISSION_EVENT, onChange);
    window.removeEventListener("focus", onChange);
  };
}

const PERMISSION_LABELS: Record<Exclude<PermissionStatus, "checking">, string> =
  {
    unsupported: "Tidak didukung browser",
    default: "Belum diminta",
    granted: "Diizinkan",
    denied: "Diblokir browser",
  };

export default function NotificationsPage() {
  const t = useTranslate();
  const permission = useSyncExternalStore(
    subscribePermission,
    getPermission,
    (): PermissionStatus => "checking"
  );
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const requestPermission = async () => {
    if (!("Notification" in window)) {
      return;
    }

    setPending(true);
    setNotice(null);
    try {
      await window.Notification.requestPermission();
      window.dispatchEvent(new Event(PERMISSION_EVENT));
    } catch {
      setNotice("Izin notifikasi tidak dapat diminta dari browser ini.");
    } finally {
      setPending(false);
    }
  };

  const sendTestNotification = () => {
    if (permission !== "granted" || !("Notification" in window)) return;
    try {
      new window.Notification(t("Notifikasi BrekVerse AI"), {
        body: t("Notifikasi browser berhasil ditampilkan."),
      });
      setNotice("Notifikasi uji berhasil dikirim ke browser.");
    } catch {
      setNotice("Browser tidak dapat menampilkan notifikasi uji.");
    }
  };

  const Icon =
    permission === "granted"
      ? BellRing
      : permission === "denied"
        ? BellOff
        : Bell;

  return (
    <>
      <PageHeader
        title="Notifikasi"
        description="Kelola izin notifikasi browser untuk perangkat ini."
        badge={
          permission === "checking"
            ? "Memeriksa..."
            : PERMISSION_LABELS[permission]
        }
      />

      <Section
        id="settings-notifications-browser"
        title="Izin browser"
        description="Izin hanya dapat diminta setelah kamu menekan tombol."
      >
        <div className={styles.statusRow}>
          <span className={styles.statusIcon}>
            <Icon size={17} strokeWidth={1.7} aria-hidden="true" />
          </span>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>{t("Notifikasi browser")}</span>
            <span className={styles.rowDesc}>
              {permission === "granted"
                ? t("Browser mengizinkan aplikasi menampilkan notifikasi.")
                : permission === "denied"
                  ? t("Ubah izin melalui pengaturan situs di browser.")
                  : permission === "unsupported"
                    ? t("Browser ini tidak menyediakan Notifications API.")
                    : t("Status izin sedang diperiksa.")}
            </span>
          </div>
          {permission !== "checking" ? (
            <span className={styles.badge}>
              {t(PERMISSION_LABELS[permission])}
            </span>
          ) : null}
        </div>
        <div className={styles.divider} />
        <div className={styles.actionRow}>
          {permission === "default" ? (
            <button
              type="button"
              className={styles.actionBtn}
              onClick={requestPermission}
              disabled={pending}
              aria-busy={pending}
            >
              <Bell size={14} strokeWidth={1.9} aria-hidden="true" />
              {pending ? t("Meminta izin...") : t("Minta izin notifikasi")}
            </button>
          ) : null}
          {permission === "granted" ? (
            <button
              type="button"
              className={styles.actionBtn}
              onClick={sendTestNotification}
            >
              <BellRing size={14} strokeWidth={1.9} aria-hidden="true" />
              {t("Kirim notifikasi uji")}
            </button>
          ) : null}
        </div>
        {notice ? (
          <p className={styles.notice} role="status">
            {t(notice)}
          </p>
        ) : null}
      </Section>

      <Section
        id="settings-notifications-limits"
        title="Batas fitur saat ini"
        description="Izin browser tidak berarti pengingat otomatis sudah berjalan."
      >
        <p className={styles.note}>
          Pengingat tugas dan notifikasi saat aplikasi tertutup belum tersedia
          karena fitur tugas, penjadwalan, dan backend belum terhubung.
        </p>
      </Section>
    </>
  );
}
