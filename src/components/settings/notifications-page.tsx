"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Bell, BellOff, BellRing, Save } from "lucide-react";
import { PageHeader, Section, ToggleRow } from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";
import { useTranslate } from "../../lib/i18n";
import { useAuth } from "@/features/auth/hooks/use-auth";
import {
  ApiError,
  getNotificationPreferences,
  saveNotificationPreferences,
  type NotificationPreferences,
} from "../../lib/api/backend";

type PermissionStatus = "checking" | "unsupported" | NotificationPermission;

const PERMISSION_EVENT = "brekverse-notification-permission-change";

const REMINDER_OPTIONS = [
  { value: 15, label: "15 menit sebelum" },
  { value: 30, label: "30 menit sebelum" },
  { value: 60, label: "1 jam sebelum" },
  { value: 180, label: "3 jam sebelum" },
  { value: 1440, label: "1 hari sebelum" },
];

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
  const { ready: authReady, user } = useAuth();
  const permission = useSyncExternalStore(
    subscribePermission,
    getPermission,
    (): PermissionStatus => "checking",
  );
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const loading = Boolean(authReady && user && prefs === null && !loadError);
  const [saving, setSaving] = useState(false);
  const [settingsNotice, setSettingsNotice] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);

  const [browserEnabled, setBrowserEnabled] = useState(true);
  const [inAppEnabled, setInAppEnabled] = useState(true);
  const [reminderMinutes, setReminderMinutes] = useState(60);

  useEffect(() => {
    if (!authReady || !user) return;
    let cancelled = false;
    getNotificationPreferences()
      .then((data) => {
        if (cancelled) return;
        setPrefs(data);
        setBrowserEnabled(data.browser_enabled);
        setInAppEnabled(data.in_app_enabled);
        setReminderMinutes(data.reminder_minutes);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setLoadError(
          err instanceof ApiError
            ? err.message
            : "Preferensi notifikasi belum dapat dimuat dari backend.",
        );
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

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

  const savePreferences = async () => {
    if (saving || !user) return;
    setSaving(true);
    setSettingsError(null);
    setSettingsNotice(null);
    try {
      const saved = await saveNotificationPreferences({
        browser_enabled: browserEnabled,
        in_app_enabled: inAppEnabled,
        reminder_minutes: reminderMinutes,
      });
      setPrefs(saved);
      setBrowserEnabled(saved.browser_enabled);
      setInAppEnabled(saved.in_app_enabled);
      setReminderMinutes(saved.reminder_minutes);
      setSettingsNotice("Preferensi notifikasi disimpan.");
    } catch (err: unknown) {
      setSettingsError(
        err instanceof ApiError
          ? err.message
          : "Gagal menyimpan preferensi notifikasi.",
      );
    } finally {
      setSaving(false);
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
        description="Pengingat tugas dan agenda masuk ke aplikasi web dan browser."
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

      {!authReady ? null : !user ? (
        <Section
          id="settings-notifications-account"
          title="Pengingat akun"
          description="Pengingat tugas dan agenda terikat ke akun."
        >
          <p className={styles.note}>
            {t(
              "Masuk terlebih dahulu untuk mengatur pengingat tugas dan agenda. Pengunjung tanpa akun tetap bisa memakai izin notifikasi browser di atas.",
            )}
          </p>
        </Section>
      ) : (
        <Section
          id="settings-notifications-reminders"
          title="Pengingat tugas & agenda"
          description="Disimpan di akun Supabase kamu dan dipakai backend saat membuat pengingat."
        >
          {loading && !prefs ? (
            <p className={styles.note}>{t("Memuat preferensi notifikasi...")}</p>
          ) : loadError && !prefs ? (
            <p className={styles.note} role="alert">
              {t(loadError)}
            </p>
          ) : (
            <>
              <ToggleRow
                title="Pengingat dalam aplikasi"
                description="Tampilkan notifikasi di lonceng header dan toast saat aplikasi terbuka."
                checked={inAppEnabled}
                onCheckedChange={setInAppEnabled}
              />
              <div className={styles.divider} />
              <ToggleRow
                title="Notifikasi browser"
                description="Tampilkan notifikasi sistem lewat browser saat izin sudah diberikan."
                checked={browserEnabled}
                onCheckedChange={setBrowserEnabled}
              />
              <div className={styles.divider} />
              <div className={styles.statusRow}>
                <div className={styles.rowText}>
                  <label
                    htmlFor="settings-reminder-minutes"
                    className={styles.rowTitle}
                  >
                    {t("Waktu pengingat")}
                  </label>
                  <span className={styles.rowDesc}>
                    {t(
                      "Seberapa awal pengingat dibuat sebelum deadline atau agenda.",
                    )}
                  </span>
                </div>
                <select
                  id="settings-reminder-minutes"
                  value={reminderMinutes}
                  onChange={(event) =>
                    setReminderMinutes(Number(event.currentTarget.value))
                  }
                  className="h-9 cursor-pointer rounded-lg border border-[var(--app-line-strong)] bg-[var(--app-bg)] px-2.5 text-[12.5px] text-[var(--app-text)] outline-none focus:border-[var(--app-ring)]"
                >
                  {REMINDER_OPTIONS.some(
                    (option) => option.value === reminderMinutes,
                  ) ? null : (
                    <option value={reminderMinutes}>
                      {reminderMinutes} {t("menit sebelum")}
                    </option>
                  )}
                  {REMINDER_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {t(option.label)}
                    </option>
                  ))}
                </select>
              </div>
              <div className={styles.divider} />
              <div className={styles.actionRow}>
                <button
                  type="button"
                  className={styles.actionBtn}
                  onClick={() => void savePreferences()}
                  disabled={saving}
                  aria-busy={saving}
                >
                  <Save size={14} strokeWidth={1.9} aria-hidden="true" />
                  {saving ? t("Menyimpan...") : t("Simpan preferensi")}
                </button>
              </div>
              {settingsNotice ? (
                <p className={styles.notice} role="status">
                  {t(settingsNotice)}
                </p>
              ) : null}
              {settingsError ? (
                <p className={styles.notice} role="alert">
                  {t(settingsError)}
                </p>
              ) : null}
              {loadError && prefs ? (
                <p className={styles.actionHint} role="alert">
                  {t(loadError)}
                </p>
              ) : null}
            </>
          )}
        </Section>
      )}

      <Section
        id="settings-notifications-limits"
        title="Cara kerja & batas saat ini"
        description="Penjelasan jujur tentang kapan pengingat dikirim."
      >
        <p className={styles.note}>
          {t(
            "Saat kamu masuk, aplikasi menyinkronkan pengingat dari deadline tugas dan agenda kalender setiap 60 detik selama halaman terbuka. Pengingat yang sama tidak dibuat ulang.",
          )}
        </p>
        <div className={styles.divider} />
        <p className={styles.note}>
          {t(
            "Penjadwal latar backend hanya aktif bila SUPABASE_SERVICE_ROLE_KEY diisi; tanpa itu, pengingat bergantung pada sinkronisasi saat pengguna membuka aplikasi.",
          )}
        </p>
      </Section>
    </>
  );
}
