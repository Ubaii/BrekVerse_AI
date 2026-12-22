"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useTranslate } from "../lib/i18n";
import {
  Bot,
  Bell,
  Cpu,
  Database,
  Languages,
  Accessibility,
  Info,
  MessageSquare,
  Palette,
  Plug,
  ShieldCheck,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import {
  PREFERENCES_EVENT,
  PREFERENCES_KEY,
  useAppPreferences,
} from "../lib/preferences";
import {
  CHAT_DRAFT_EVENT,
  CHAT_DRAFT_KEY,
  clearChatDraft,
} from "../lib/chat-draft";
import {
  SIDEBAR_CHANGE_EVENT,
  SIDEBAR_STORAGE_KEY,
  readSidebarCollapsed,
  subscribeSidebarPreference,
  writeSidebarCollapsed,
} from "../lib/sidebar-preference";
import AppearancePage from "./settings/appearance-page";
import ChatPage from "./settings/chat-page";
import BrexaPage from "./settings/brexa-page";
import DataPage from "./settings/data-page";
import ModelPage from "./settings/model-page";
import IntegrationsPage from "./settings/integrations-page";
import AboutPage from "./settings/about-page";
import AccessibilityPage from "./settings/accessibility-page";
import AccountPage from "./settings/account-page";
import AgentPermissionsPage from "./settings/agent-permissions-page";
import LanguageRegionPage from "./settings/language-region-page";
import NotificationsPage from "./settings/notifications-page";
import { settingsStyles as styles } from "./settings/settings-classes";

type SettingsPageId =
  | "tampilan"
  | "chat"
  | "brexa"
  | "data"
  | "model"
  | "integrasi"
  | "tentang"
  | "akun"
  | "notifikasi"
  | "bahasa"
  | "aksesibilitas"
  | "izin-agent";

const PAGES: {
  id: SettingsPageId;
  label: string;
  icon: LucideIcon;
}[] = [
  { id: "tampilan", label: "Tampilan", icon: Palette },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "brexa", label: "Brexa", icon: Bot },
  { id: "data", label: "Privasi & data", icon: Database },
  { id: "model", label: "Model AI", icon: Cpu },
  { id: "integrasi", label: "Integrasi", icon: Plug },
  { id: "tentang", label: "Tentang", icon: Info },
  { id: "akun", label: "Akun & keamanan", icon: UserRound },
  { id: "notifikasi", label: "Notifikasi", icon: Bell },
  { id: "bahasa", label: "Bahasa & wilayah", icon: Languages },
  { id: "aksesibilitas", label: "Aksesibilitas", icon: Accessibility },
  { id: "izin-agent", label: "Izin agent", icon: ShieldCheck },
];

function subscribeSystemTheme(onStoreChange: () => void) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function getSystemDark() {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function subscribeLocalData(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(PREFERENCES_EVENT, onStoreChange);
  window.addEventListener(SIDEBAR_CHANGE_EVENT, onStoreChange);
  window.addEventListener(CHAT_DRAFT_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(PREFERENCES_EVENT, onStoreChange);
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, onStoreChange);
    window.removeEventListener(CHAT_DRAFT_EVENT, onStoreChange);
  };
}

function readKeyBytes(key: string) {
  try {
    const value = window.localStorage.getItem(key);
    if (!value) return 0;
    return new TextEncoder().encode(`${key}${value}`).length;
  } catch {
    return -1;
  }
}

type SettingsPanelProps = {
  onResetPreferences: () => void;
};

export default function SettingsPanel({
  onResetPreferences,
}: SettingsPanelProps) {
  const preferences = useAppPreferences();
  const t = useTranslate();
  const [page, setPage] = useState<SettingsPageId>(() => {
    if (typeof window === "undefined") return "tampilan";
    try {
      const stored = window.localStorage.getItem("brekverse-settings-tab");
      if (!stored) return "tampilan";
      window.localStorage.removeItem("brekverse-settings-tab");
      return PAGES.some((item) => item.id === stored)
        ? (stored as SettingsPageId)
        : "tampilan";
    } catch {
      // localStorage dapat diblokir; tetap mulai dari halaman bawaan.
      return "tampilan";
    }
  });
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const pageRef = useRef<HTMLDivElement>(null);

  const systemDark = useSyncExternalStore(
    subscribeSystemTheme,
    getSystemDark,
    () => false
  );
  const sidebarCollapsed = useSyncExternalStore(
    subscribeSidebarPreference,
    readSidebarCollapsed,
    () => false
  );
  const preferencesBytes = useSyncExternalStore(
    subscribeLocalData,
    () => readKeyBytes(PREFERENCES_KEY),
    () => 0
  );
  const sidebarBytes = useSyncExternalStore(
    subscribeLocalData,
    () => readKeyBytes(SIDEBAR_STORAGE_KEY),
    () => 0
  );
  const draftBytes = useSyncExternalStore(
    subscribeLocalData,
    () => readKeyBytes(CHAT_DRAFT_KEY),
    () => 0
  );

  useEffect(() => {
    if (!confirmReset) return;
    const timer = setTimeout(() => setConfirmReset(false), 5000);
    return () => clearTimeout(timer);
  }, [confirmReset]);

  const selectPage = (next: SettingsPageId) => {
    setPage(next);
    setNotice(null);
    setConfirmReset(false);
    pageRef.current?.scrollTo({
      top: 0,
      behavior: "auto",
    });
  };

  const exportPreferences = () => {
    const payload = {
      app: "BrekVerse AI",
      version: "0.1.0",
      exportedAt: new Date().toISOString(),
      preferences,
      sidebarCollapsed,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "brekverse-preferensi.json";
    link.click();
    URL.revokeObjectURL(url);
    setNotice(t("Preferensi diekspor sebagai berkas JSON."));
    setConfirmReset(false);
  };

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setNotice(t("Klik sekali lagi untuk mengembalikan semua preferensi."));
      return;
    }
    onResetPreferences();
    writeSidebarCollapsed(false);
    clearChatDraft();
    setConfirmReset(false);
    setNotice(t("Semua preferensi dikembalikan ke bawaan."));
  };

  return (
    <div className={styles.page} ref={pageRef}>
      <div className={styles.layout}>
        <nav className={styles.sideNav} aria-label={t("Halaman pengaturan")}>
          <span className={styles.sideNavTitle}>{t("Pengaturan")}</span>
          <ul className="m-0 flex list-none flex-row gap-1 overflow-x-auto p-0 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-[901px]:flex-col min-[901px]:gap-px min-[901px]:overflow-visible min-[901px]:pb-0">
            {PAGES.map((item) => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={styles.sideNavLink}
                    aria-current={active ? "page" : undefined}
                    onClick={() => selectPage(item.id)}
                  >
                    <Icon size={15} strokeWidth={1.8} aria-hidden="true" />
                    <span>{t(item.label)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className={styles.sideNavFoot}>
            {t("Pilihan tersimpan otomatis di perangkat ini.")}
          </p>
        </nav>

        <div className={styles.inner}>
          {page === "tampilan" ? (
            <AppearancePage
              preferences={preferences}
              systemDark={systemDark}
              sidebarCollapsed={sidebarCollapsed}
            />
          ) : null}

          {page === "chat" ? (
            <ChatPage preferences={preferences} draftBytes={draftBytes} />
          ) : null}

          {page === "brexa" ? (
            <BrexaPage
              preferences={preferences}
              onOpenAppearance={() => selectPage("tampilan")}
            />
          ) : null}

          {page === "data" ? (
            <DataPage
              preferencesBytes={preferencesBytes}
              sidebarBytes={sidebarBytes}
              draftBytes={draftBytes}
              notice={notice}
              confirmReset={confirmReset}
              onExport={exportPreferences}
              onReset={reset}
            />
          ) : null}

          {page === "model" ? <ModelPage /> : null}
          {page === "integrasi" ? <IntegrationsPage /> : null}
          {page === "tentang" ? <AboutPage /> : null}
          {page === "akun" ? <AccountPage /> : null}
          {page === "notifikasi" ? <NotificationsPage /> : null}
          {page === "bahasa" ? <LanguageRegionPage /> : null}
          {page === "aksesibilitas" ? (
            <AccessibilityPage preferences={preferences} />
          ) : null}
          {page === "izin-agent" ? <AgentPermissionsPage /> : null}
        </div>
      </div>
    </div>
  );
}
