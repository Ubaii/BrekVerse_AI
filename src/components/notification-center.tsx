"use client";

import { Bell, CheckCheck, Settings2, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ApiError,
  deleteNotification,
  getNotificationPreferences,
  markAllNotificationsRead,
  markNotificationRead,
  syncNotifications,
  type NotificationItem,
  type NotificationPreferences,
} from "../lib/api/backend";
import { useTranslate } from "../lib/i18n";

const POLL_INTERVAL_MS = 60_000;
const SETTINGS_TAB_KEY = "brekverse-settings-tab";

type ToastItem = {
  id: string;
  title: string;
  body: string;
};

type NotificationCenterProps = {
  userId: string;
  onNavigate: (id: string) => void;
};

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function NotificationCenter({
  userId,
  onNavigate,
}: NotificationCenterProps) {
  const t = useTranslate();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const seenRef = useRef<Set<string> | null>(null);
  const prefsRef = useRef<NotificationPreferences | null>(null);
  const timerIdsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback(
    (item: ToastItem) => {
      setToasts((prev) => [...prev.slice(-2), item]);
      const timer = setTimeout(() => {
        timerIdsRef.current.delete(timer);
        dismissToast(item.id);
      }, 8000);
      timerIdsRef.current.add(timer);
    },
    [dismissToast],
  );

  useEffect(() => {
    const timers = timerIdsRef.current;
    return () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };
  }, []);

  const sync = useCallback(async () => {
    try {
      const result = await syncNotifications();
      setItems(result.notifications);
      setUnread(result.unread_count);
      setError(null);
      setLoaded(true);

      const seen = seenRef.current;
      if (seen === null) {
        // Sinkronisasi pertama: jangan memunculkan notifikasi lama sebagai baru.
        seenRef.current = new Set(result.notifications.map((row) => row.id));
        return;
      }

      const fresh = result.notifications.filter(
        (row) => !row.read_at && !seen.has(row.id),
      );
      for (const row of result.notifications) seen.add(row.id);
      if (fresh.length === 0) return;

      const prefs = prefsRef.current;
      const browserAllowed =
        !prefs || prefs.browser_enabled;
      const inAppAllowed = !prefs || prefs.in_app_enabled;

      for (const row of fresh.slice(0, 3)) {
        if (inAppAllowed) {
          pushToast({ id: row.id, title: row.title, body: row.body });
        }
        if (
          browserAllowed &&
          typeof window !== "undefined" &&
          "Notification" in window &&
          window.Notification.permission === "granted"
        ) {
          try {
            const notification = new window.Notification(row.title, {
              body: row.body,
              tag: `brekverse-${row.id}`,
            });
            notification.onclick = () => {
              window.focus();
              notification.close();
            };
          } catch {
            // Browser dapat menolak notifikasi meski izin diberikan.
          }
        }
      }
    } catch (err: unknown) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Notifikasi belum dapat dimuat dari backend.",
      );
      setLoaded(true);
    }
  }, [pushToast]);

  useEffect(() => {
    let cancelled = false;
    seenRef.current = null;
    prefsRef.current = null;

    getNotificationPreferences()
      .then((prefs) => {
        if (!cancelled) prefsRef.current = prefs;
      })
      .catch(() => {
        if (!cancelled) prefsRef.current = null;
      });

    const kickoff = setTimeout(() => {
      if (!cancelled) void sync();
    }, 0);
    const interval = setInterval(() => {
      if (document.visibilityState === "visible") void sync();
    }, POLL_INTERVAL_MS);
    const onVisibility = () => {
      if (document.visibilityState === "visible") void sync();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelled = true;
      clearTimeout(kickoff);
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [sync, userId]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const handleMarkRead = async (item: NotificationItem) => {
    if (item.read_at || busyId) return;
    setBusyId(item.id);
    const now = new Date().toISOString();
    setItems((prev) =>
      prev.map((row) => (row.id === item.id ? { ...row, read_at: now } : row)),
    );
    setUnread((count) => Math.max(0, count - 1));
    try {
      const updated = await markNotificationRead(item.id);
      setItems((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row)),
      );
    } catch (err: unknown) {
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id ? { ...row, read_at: item.read_at } : row,
        ),
      );
      setUnread((count) => count + 1);
      setError(
        err instanceof ApiError
          ? err.message
          : "Gagal menandai notifikasi sebagai dibaca.",
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (unread === 0) return;
    const previous = items;
    const previousUnread = unread;
    const now = new Date().toISOString();
    setItems((prev) =>
      prev.map((row) => (row.read_at ? row : { ...row, read_at: now })),
    );
    setUnread(0);
    try {
      await markAllNotificationsRead();
    } catch (err: unknown) {
      setItems(previous);
      setUnread(previousUnread);
      setError(
        err instanceof ApiError
          ? err.message
          : "Gagal menandai semua notifikasi.",
      );
    }
  };

  const handleDelete = async (item: NotificationItem) => {
    const previous = items;
    const previousUnread = unread;
    setItems((prev) => prev.filter((row) => row.id !== item.id));
    if (!item.read_at) setUnread((count) => Math.max(0, count - 1));
    try {
      await deleteNotification(item.id);
    } catch (err: unknown) {
      setItems(previous);
      setUnread(previousUnread);
      setError(
        err instanceof ApiError ? err.message : "Gagal menghapus notifikasi.",
      );
    }
  };

  const openSettings = () => {
    try {
      window.localStorage.setItem(SETTINGS_TAB_KEY, "notifikasi");
    } catch {
      // localStorage dapat diblokir; pengguna tetap bisa memilih tab manual.
    }
    setOpen(false);
    onNavigate("settings");
  };

  return (
    <div ref={rootRef} className="relative flex items-center">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={`${t("Notifikasi")}${unread > 0 ? ` (${unread} ${t("belum dibaca")})` : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        title={t("Notifikasi")}
        className="relative grid size-8 cursor-pointer place-items-center rounded-lg border-0 bg-transparent p-0 text-[var(--app-text-soft)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
      >
        <Bell size={17} strokeWidth={1.7} aria-hidden="true" />
        {unread > 0 ? (
          <span className="absolute top-[2px] right-[1px] grid min-w-[15px] place-items-center rounded-full bg-[var(--app-contrast)] px-[3px] text-[9px] leading-[15px] font-semibold text-[var(--app-contrast-text)]">
            {unread > 9 ? "9+" : unread}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={t("Daftar notifikasi")}
          className="absolute top-[calc(100%+8px)] right-0 z-50 w-[min(340px,calc(100vw-20px))] overflow-hidden rounded-[14px] border border-[var(--app-line-strong)] bg-[var(--app-surface)]"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[var(--app-line)] px-3.5 py-2.5">
            <span className="text-[12.5px] font-semibold text-[var(--app-text-strong)]">
              {t("Notifikasi")}
            </span>
            <button
              type="button"
              onClick={() => void handleMarkAllRead()}
              disabled={unread === 0}
              className="inline-flex cursor-pointer items-center gap-1 rounded-md border-0 bg-transparent px-1.5 py-1 text-[11px] text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:cursor-default disabled:opacity-45"
            >
              <CheckCheck size={13} strokeWidth={1.8} aria-hidden="true" />
              {t("Tandai semua dibaca")}
            </button>
          </div>

          {error ? (
            <p
              role="alert"
              className="m-0 border-b border-[var(--app-line)] px-3.5 py-2 text-[11.5px] leading-[1.5] text-[var(--app-muted)]"
            >
              {error}
            </p>
          ) : null}

          <div className="max-h-[340px] overflow-y-auto">
            {!loaded ? (
              <p className="m-0 px-3.5 py-6 text-center text-[12px] text-[var(--app-muted)]">
                {t("Memuat notifikasi...")}
              </p>
            ) : items.length === 0 ? (
              <p className="m-0 px-3.5 py-6 text-center text-[12px] leading-[1.55] text-[var(--app-muted)]">
                {t(
                  "Belum ada notifikasi. Pengingat dibuat otomatis dari deadline tugas dan agenda kalender.",
                )}
              </p>
            ) : (
              <ul className="m-0 flex list-none flex-col p-0">
                {items.slice(0, 20).map((item) => (
                  <li
                    key={item.id}
                    className={`flex gap-2 border-b border-[var(--app-line)] px-3.5 py-2.5 last:border-b-0 ${
                      item.read_at ? "opacity-70" : ""
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void handleMarkRead(item)}
                      disabled={Boolean(item.read_at) || busyId === item.id}
                      className="min-w-0 flex-1 cursor-pointer border-0 bg-transparent p-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] disabled:cursor-default"
                    >
                      <span className="flex items-start gap-1.5">
                        {!item.read_at ? (
                          <span
                            className="mt-[5px] size-[6px] shrink-0 rounded-full bg-[var(--app-text-strong)]"
                            aria-hidden="true"
                          />
                        ) : null}
                        <span className="min-w-0">
                          <span className="block text-[12.5px] leading-[1.4] font-medium text-[var(--app-text)]">
                            {item.title}
                          </span>
                          <span className="mt-0.5 block text-[11.5px] leading-[1.5] text-[var(--app-muted)]">
                            {item.body}
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-[var(--app-muted)]">
                            <span>{formatWhen(item.created_at)}</span>
                          </span>
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item)}
                      aria-label={`${t("Hapus notifikasi")}: ${item.title}`}
                      className="grid size-7 shrink-0 cursor-pointer place-items-center rounded-md border-0 bg-transparent p-0 text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
                    >
                      <Trash2 size={13} strokeWidth={1.8} aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border-t border-[var(--app-line)] p-1.5">
            <button
              type="button"
              onClick={openSettings}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg border-0 bg-transparent px-2.5 py-2 text-left text-[12px] text-[var(--app-text-soft)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
            >
              <Settings2 size={14} strokeWidth={1.8} aria-hidden="true" />
              {t("Pengaturan notifikasi")}
            </button>
          </div>
        </div>
      ) : null}

      <div
        className="pointer-events-none fixed right-4 bottom-4 z-[60] flex w-[min(320px,calc(100vw-32px))] flex-col gap-2"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <button
            key={toast.id}
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="pointer-events-auto cursor-pointer rounded-xl border border-[var(--app-line-strong)] bg-[var(--app-surface)] px-3.5 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]"
          >
            <span className="block text-[12.5px] font-semibold text-[var(--app-text-strong)]">
              {toast.title}
            </span>
            <span className="mt-0.5 block text-[11.5px] leading-[1.5] text-[var(--app-muted)]">
              {toast.body}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
