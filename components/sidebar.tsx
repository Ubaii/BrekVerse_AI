"use client";

import Link from "next/link";
import {
  CalendarDays,
  CircleUserRound,
  LayoutGrid,
  ListChecks,
  MessageSquare,
  NotebookPen,
  PanelLeft,
  Plug,
  Plus,
  Settings,
} from "lucide-react";
import { useSyncExternalStore, type ReactNode } from "react";
import BrandMark from "./brand-mark";
import styles from "./sidebar.module.css";
import { useIsMobile } from "../hooks/use-mobile";
import {
  readSidebarCollapsed,
  subscribeSidebarPreference,
  writeSidebarCollapsed,
} from "../lib/sidebar-preference";

type NavItem = { id: string; label: string; icon: ReactNode };

const NAV_ITEMS: NavItem[] = [
  { id: "chat", label: "Chat", icon: <MessageSquare size={18} strokeWidth={1.7} /> },
  { id: "dashboard", label: "Dashboard", icon: <LayoutGrid size={18} strokeWidth={1.7} /> },
  { id: "tasks", label: "Tugas", icon: <ListChecks size={18} strokeWidth={1.7} /> },
  { id: "calendar", label: "Kalender", icon: <CalendarDays size={18} strokeWidth={1.7} /> },
  { id: "notes", label: "Catatan", icon: <NotebookPen size={18} strokeWidth={1.7} /> },
  { id: "integrations", label: "Integrasi", icon: <Plug size={18} strokeWidth={1.7} /> },
  { id: "settings", label: "Pengaturan", icon: <Settings size={18} strokeWidth={1.7} /> },
];

type SidebarProps = {
  active: string;
  onNavigate: (id: string) => void;
  onPreview: (id: string | null, rect?: DOMRect) => void;
  onNewChat: () => void;
  mobileOpen: boolean;
};

export default function Sidebar({
  active,
  onNavigate,
  onPreview,
  onNewChat,
  mobileOpen,
}: SidebarProps) {
  const isMobile = useIsMobile();
  const storedCollapsed = useSyncExternalStore(
    subscribeSidebarPreference,
    readSidebarCollapsed,
    () => false
  );
  const collapsed = storedCollapsed && !isMobile;

  const toggleCollapsed = () => {
    writeSidebarCollapsed(!collapsed);
  };

  return (
    <aside
      className={[
        styles.sidebar,
        collapsed ? styles.collapsed : "",
        mobileOpen ? styles.mobileOpen : "",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-label="Navigasi utama"
    >
      <div className={styles.top}>
        {collapsed ? (
          <button
            className={styles.logoBtn}
            onClick={toggleCollapsed}
            aria-label="Buka sidebar"
            data-tip="Buka sidebar"
          >
            <span className={styles.logo}>
              <BrandMark />
            </span>
            <span className={styles.logoSwap}>
              <PanelLeft size={16} strokeWidth={1.7} />
            </span>
          </button>
        ) : (
          <>
            <span className={styles.logo}>
              <BrandMark />
            </span>
            <span className={styles.brandName}>BrekVerse AI</span>
            <button
              className={styles.collapseBtn}
              onClick={toggleCollapsed}
              aria-label="Tutup sidebar"
              title="Tutup sidebar"
            >
              <PanelLeft size={18} strokeWidth={1.7} />
            </button>
          </>
        )}
      </div>

      <button
        className={styles.newChat}
        onClick={onNewChat}
        aria-label="Chat baru"
        data-tip={collapsed ? "Chat baru" : undefined}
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
        <span>Chat baru</span>
      </button>

      <nav className={styles.nav}>
        <p className={styles.sectionLabel}>Workspace</p>
        <ul>
          {NAV_ITEMS.map((item) => (
            <li key={item.id}>
              <button
                className={styles.item}
                aria-current={active === item.id ? "page" : undefined}
                aria-label={item.label}
                data-tip={collapsed ? item.label : undefined}
                onMouseEnter={(event) =>
                  onPreview(item.id, event.currentTarget.getBoundingClientRect())
                }
                onMouseLeave={() => onPreview(null)}
                onFocus={(event) =>
                  onPreview(item.id, event.currentTarget.getBoundingClientRect())
                }
                onBlur={() => onPreview(null)}
                onClick={() => onNavigate(item.id)}
              >
                {item.icon}
                <span className={styles.label}>{item.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className={styles.bottom}>
        <Link
          href="/login"
          className={styles.authBtn}
          aria-label="Masuk atau daftar"
          data-tip={collapsed ? "Masuk atau daftar" : undefined}
          onMouseEnter={(event) =>
            onPreview("login", event.currentTarget.getBoundingClientRect())
          }
          onMouseLeave={() => onPreview(null)}
          onFocus={(event) =>
            onPreview("login", event.currentTarget.getBoundingClientRect())
          }
          onBlur={() => onPreview(null)}
        >
          <CircleUserRound size={18} strokeWidth={1.7} />
          <span className={styles.authLabel}>
            <b>Masuk atau daftar</b>
          </span>
        </Link>
      </div>
    </aside>
  );
}
