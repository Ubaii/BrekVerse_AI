"use client";

import {
  CalendarDays,
  CircleUserRound,
  LayoutGrid,
  ListChecks,
  LogOut,
  MessageSquare,
  NotebookPen,
  PanelLeft,
  Plug,
  Plus,
  Settings,
} from "lucide-react";
import Image from "next/image";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useTranslate } from "../lib/i18n";

import { useIsMobile } from "../hooks/use-mobile";
import {
  readSidebarCollapsed,
  subscribeSidebarPreference,
  writeSidebarCollapsed,
} from "../lib/sidebar-preference";

type NavItem = {
  id: string;
  label: string;
  icon: ReactNode;
};

const sidebarStyles = {
  sidebar:
    "group flex h-dvh w-[268px] shrink-0 flex-col border-r border-[var(--app-line)] bg-[var(--app-panel)] p-[10px] text-sm text-[var(--app-text)] transition-[width,transform] duration-200 ease-out data-[collapsed=true]:w-16 data-[collapsed=true]:px-2 max-[900px]:fixed max-[900px]:inset-y-0 max-[900px]:left-0 max-[900px]:z-50 max-[900px]:duration-200 max-[900px]:data-[mobile-open=false]:translate-x-[-100%] max-[900px]:data-[mobile-open=true]:translate-x-0",

  top: "flex items-center gap-2.5 px-1.5 pt-1 pb-3 group-data-[collapsed=true]:justify-center group-data-[collapsed=true]:px-0",

  brandName:
    "text-sm font-semibold tracking-[-0.01em] whitespace-nowrap",

  collapseBtn:
    "ml-auto grid size-[30px] cursor-pointer place-items-center rounded-lg border-0 bg-transparent p-0 text-[var(--app-muted)] hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] [&_svg]:size-[18px]",

  logoBtn:
    "group relative grid size-[30px] cursor-pointer place-items-center rounded-[9px] border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)]",

  logoSwap:
    "absolute inset-0 grid place-items-center rounded-[9px] bg-[var(--app-hover)] text-[var(--app-text)] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 [&_svg]:size-4",

  newChat:
    "relative mb-4 flex h-[38px] w-full cursor-pointer items-center gap-[9px] rounded-[10px] border border-[var(--app-line-strong)] bg-transparent px-[10px] text-left text-[13.5px] text-[var(--app-text)] transition-colors hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] group-data-[collapsed=true]:mb-2 group-data-[collapsed=true]:h-[34px] group-data-[collapsed=true]:justify-center group-data-[collapsed=true]:px-0 [&_svg]:size-[17px] [&_svg]:shrink-0",

  nav: "min-h-0 flex-1 overflow-y-auto group-data-[collapsed=true]:overflow-visible",

  sectionLabel:
    "m-0 px-[10px] pt-1 pb-2 text-[11px] font-medium tracking-[0.06em] text-[var(--app-muted)] uppercase group-data-[collapsed=true]:hidden",

  list: "m-0 flex list-none flex-col gap-0.5 p-0",

  item:
    "relative flex h-[38px] w-full cursor-pointer items-center gap-[11px] rounded-[10px] border-0 bg-transparent px-[10px] text-left text-[13.5px] text-[var(--app-text-soft)] transition-colors hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] aria-[current=page]:bg-[var(--app-active)] aria-[current=page]:text-[var(--app-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] group-data-[collapsed=true]:justify-center group-data-[collapsed=true]:px-0 [&_svg]:shrink-0",

  label: "whitespace-nowrap",

  bottom:
    "flex-none border-t border-[var(--app-line)] pt-[10px]",

  authBtn:
    "relative flex min-h-11 w-full cursor-pointer items-center gap-[10px] rounded-[10px] border border-[var(--app-line-strong)] bg-transparent px-[10px] py-[7px] text-left text-[var(--app-text)] transition-colors hover:bg-[var(--app-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] group-data-[collapsed=true]:min-h-[38px] group-data-[collapsed=true]:justify-center group-data-[collapsed=true]:px-0 [&>svg]:size-[18px] [&>svg]:shrink-0",

  authLabel:
    "flex min-w-0 flex-col leading-[1.3] [&_b]:text-[13px] [&_b]:font-semibold [&_b]:whitespace-nowrap",

  account:
    "flex min-h-11 w-full items-center gap-[9px] rounded-[10px] border border-[var(--app-line-strong)] px-2 py-1.5 group-data-[collapsed=true]:min-h-[38px] group-data-[collapsed=true]:justify-center group-data-[collapsed=true]:gap-0 group-data-[collapsed=true]:p-0",

  accountAvatar:
    "grid size-[26px] shrink-0 place-items-center rounded-full bg-[var(--app-hover)] text-[var(--app-text-soft)]",

  accountText:
    "flex min-w-0 flex-1 flex-col leading-[1.25] [&_b]:overflow-hidden [&_b]:text-ellipsis [&_b]:text-[12.5px] [&_b]:font-semibold [&_b]:whitespace-nowrap [&_small]:overflow-hidden [&_small]:text-ellipsis [&_small]:text-[11px] [&_small]:text-[var(--app-muted)] [&_small]:whitespace-nowrap",

  signOut:
    "relative grid size-7 shrink-0 cursor-pointer place-items-center rounded-[7px] border-0 bg-transparent p-0 text-[var(--app-muted)] transition-colors hover:bg-[var(--app-hover)] hover:text-[var(--app-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--app-ring)] group-data-[collapsed=true]:h-[38px] group-data-[collapsed=true]:w-full",
};

const NAV_ITEMS: NavItem[] = [
  {
    id: "chat",
    label: "Chat",
    icon: <MessageSquare size={18} strokeWidth={1.7} />,
  },
  {
    id: "dashboard",
    label: "Dashboard",
    icon: <LayoutGrid size={18} strokeWidth={1.7} />,
  },
  {
    id: "tasks",
    label: "Tugas",
    icon: <ListChecks size={18} strokeWidth={1.7} />,
  },
  {
    id: "calendar",
    label: "Kalender",
    icon: <CalendarDays size={18} strokeWidth={1.7} />,
  },
  {
    id: "notes",
    label: "Catatan",
    icon: <NotebookPen size={18} strokeWidth={1.7} />,
  },
  {
    id: "integrations",
    label: "Integrasi",
    icon: <Plug size={18} strokeWidth={1.7} />,
  },
  {
    id: "settings",
    label: "Pengaturan",
    icon: <Settings size={18} strokeWidth={1.7} />,
  },
];

type SidebarProps = {
  active: string;
  onNavigate: (id: string) => void;
  onPreview: (id: string | null, rect?: DOMRect) => void;
  onNewChat: () => void;
  onAuth: () => void;
  user: { name: string; email: string } | null;
  onSignOut: () => void;
  mobileOpen: boolean;
};

const Logo = ({
  src,
  size = 30,
}: {
  src: string;
  size?: number;
}) => (
  <Image
    src={src}
    alt="BrekVerse AI"
    width={size}
    height={size}
    priority
    className="shrink-0 object-contain"
  />
);

export default function Sidebar({
  active,
  onNavigate,
  onPreview,
  onNewChat,
  onAuth,
  user,
  onSignOut,
  mobileOpen,
}: SidebarProps) {
  const isMobile = useIsMobile();
  const t = useTranslate();

  const storedCollapsed = useSyncExternalStore(
    subscribeSidebarPreference,
    readSidebarCollapsed,
    () => false
  );

  const collapsed = storedCollapsed && !isMobile;

  // Detect dark and light theme
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const updateTheme = () => {
      const html = document.documentElement;

      const dark =
        html.classList.contains("dark") ||
        html.getAttribute("data-theme") === "dark";

      setIsDark(dark);
    };

    updateTheme();

    const observer = new MutationObserver(updateTheme);

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });

    return () => observer.disconnect();
  }, []);

  const logoSrc = isDark
    ? "/images/logo_putih.png"
    : "/images/logo_hitam.png";

  const toggleCollapsed = () => {
    writeSidebarCollapsed(!collapsed);
  };

  return (
    <aside
      className={sidebarStyles.sidebar}
      data-collapsed={collapsed}
      data-mobile-open={mobileOpen}
      aria-label={t("Navigasi utama")}
    >
      {/* Header / Logo */}
      <div className={sidebarStyles.top}>
        {collapsed ? (
          <button
            className={sidebarStyles.logoBtn}
            onClick={toggleCollapsed}
            aria-label={t("Buka sidebar")}
            title={t("Buka sidebar")}
          >
            <Logo src={logoSrc} size={30} />

            <span className={sidebarStyles.logoSwap}>
              <PanelLeft size={16} strokeWidth={1.7} />
            </span>
          </button>
        ) : (
          <>
            <Logo src={logoSrc} size={30} />

            <span className={sidebarStyles.brandName}>
              BrekVerse AI
            </span>

            <button
              className={sidebarStyles.collapseBtn}
              onClick={toggleCollapsed}
              aria-label={t("Tutup sidebar")}
              title={t("Tutup sidebar")}
            >
              <PanelLeft size={18} strokeWidth={1.7} />
            </button>
          </>
        )}
      </div>

      {/* New Chat */}
      <button
        className={sidebarStyles.newChat}
        onClick={onNewChat}
        aria-label={t("Chat baru")}
        title={collapsed ? t("Chat baru") : undefined}
        onMouseEnter={(event) =>
          onPreview("newchat", event.currentTarget.getBoundingClientRect())
        }
        onMouseLeave={() => onPreview(null)}
        onFocus={(event) =>
          onPreview("newchat", event.currentTarget.getBoundingClientRect())
        }
        onBlur={() => onPreview(null)}
      >
        <Plus size={17} strokeWidth={1.7} />
        <span className={collapsed ? "hidden" : ""}>{t("Chat baru")}</span>
      </button>

      {/* Navigation */}
      <nav className={sidebarStyles.nav}>
        <p className={sidebarStyles.sectionLabel}>{t("Workspace")}</p>

        <ul className={sidebarStyles.list}>
          {NAV_ITEMS.map((item) => (
            <li key={item.id}>
              <button
                className={sidebarStyles.item}
                aria-current={active === item.id ? "page" : undefined}
                aria-label={t(item.label)}
                title={collapsed ? t(item.label) : undefined}
                onMouseEnter={(event) =>
                  onPreview(
                    item.id,
                    event.currentTarget.getBoundingClientRect()
                  )
                }
                onMouseLeave={() => onPreview(null)}
                onFocus={(event) =>
                  onPreview(
                    item.id,
                    event.currentTarget.getBoundingClientRect()
                  )
                }
                onBlur={() => onPreview(null)}
                onClick={() => onNavigate(item.id)}
              >
                {item.icon}

                <span
                  className={
                    collapsed ? "hidden" : sidebarStyles.label
                  }
                >
                  {t(item.label)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* Footer */}
      <div className={sidebarStyles.bottom}>
        {user ? (
          <div className={sidebarStyles.account}>
            <span
              className={`${sidebarStyles.accountAvatar} ${
                collapsed ? "hidden" : ""
              }`}
              aria-hidden="true"
            >
              <CircleUserRound size={17} strokeWidth={1.7} />
            </span>

            <span
              className={`${sidebarStyles.accountText} ${
                collapsed ? "hidden" : ""
              }`}
            >
              <b>{user.name}</b>
              <small>{user.email}</small>
            </span>

            <button
              type="button"
              className={sidebarStyles.signOut}
              onClick={onSignOut}
              aria-label={t("Keluar dari akun")}
              title={collapsed ? t("Keluar") : undefined}
            >
              <LogOut
                size={16}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className={sidebarStyles.authBtn}
            aria-label={t("Masuk atau daftar")}
            aria-haspopup="dialog"
            title={collapsed ? t("Masuk atau daftar") : undefined}
            onMouseEnter={(event) =>
              onPreview("login", event.currentTarget.getBoundingClientRect())
            }
            onMouseLeave={() => onPreview(null)}
            onFocus={(event) =>
              onPreview("login", event.currentTarget.getBoundingClientRect())
            }
            onBlur={() => onPreview(null)}
            onClick={onAuth}
          >
            <CircleUserRound size={18} strokeWidth={1.7} />

            <span
              className={`${sidebarStyles.authLabel} ${
                collapsed ? "hidden" : ""
              }`}
            >
              <b>{t("Masuk atau daftar")}</b>
            </span>
          </button>
        )}
      </div>
    </aside>
  );
}