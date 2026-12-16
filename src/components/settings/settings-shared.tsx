"use client";

import {
  type ReactNode,
} from "react";
import { Switch } from "@/components/ui/switch";
import type { LucideIcon } from "lucide-react";
import { settingsStyles as styles } from "./settings-classes";
import { getPreferences } from "../../lib/preferences";
import { translate, useTranslate } from "../../lib/i18n";

export type Option<T extends string> = {
  value: T;
  label: string;
  icon?: LucideIcon;
};

export function formatBytes(bytes: number) {
  if (bytes < 0) return translate(getPreferences().language, "Tidak tersedia");
  if (bytes === 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

export function Segmented<T extends string>({
  name,
  label,
  value,
  options,
  onChange,
}: {
  name: string;
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}) {
  const t = useTranslate();
  return (
    <div className={styles.segment} role="radiogroup" aria-label={t(label)}>
      {options.map((option) => {
        const Icon = option.icon;
        const active = value === option.value;
        return (
          <label
            key={option.value}
            className={styles.segmentOption}
            data-active={active}
          >
            <input
              className={styles.srOnly}
              type="radio"
              name={name}
              value={option.value}
              checked={active}
              onChange={() => onChange(option.value)}
            />
            {Icon ? <Icon size={14} strokeWidth={1.8} aria-hidden="true" /> : null}
            <span>{t(option.label)}</span>
          </label>
        );
      })}
    </div>
  );
}

export function ToggleRow({
  title,
  description,
  checked,
  onCheckedChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  const t = useTranslate();
  return (
    <div className={styles.row}>
      <div className={styles.rowText}>
        <span className={styles.rowTitle}>{t(title)}</span>
        <span className={styles.rowDesc}>{t(description)}</span>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-label={t(title)}
      />
    </div>
  );
}

export function PageHeader({
  title,
  description,
  badge,
}: {
  title: string;
  description: string;
  badge?: ReactNode;
}) {
  const t = useTranslate();
  return (
    <header className={styles.pageHead}>
      <div className={styles.pageHeadText}>
        <h1 className={styles.pageTitle}>{t(title)}</h1>
        <p className={styles.pageDesc}>{t(description)}</p>
      </div>
      {badge ? (
        <span className={styles.pageBadge}>
          {typeof badge === "string" ? t(badge) : badge}
        </span>
      ) : null}
    </header>
  );
}

export function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const t = useTranslate();
  return (
    <section className={styles.section} aria-labelledby={id}>
      <div className={styles.sectionHead}>
        <h2
          id={id}
          className="m-0 mb-[3px] text-[13.5px] font-semibold text-[var(--app-text)]"
        >
          {t(title)}
        </h2>
        {description ? (
          <p className="m-0 text-[12.5px] leading-[1.5] text-[var(--app-muted)]">
            {t(description)}
          </p>
        ) : null}
      </div>
      <div className={styles.card}>{children}</div>
    </section>
  );
}

export function Row({
  title,
  description,
  children,
  stack,
}: {
  title: string;
  description: string;
  children: ReactNode;
  stack?: boolean;
}) {
  const t = useTranslate();
  return (
    <div className={`${styles.row} ${stack ? styles.rowStack : ""}`}>
      <div className={styles.rowText}>
        <span className={styles.rowTitle}>{t(title)}</span>
        <span className={styles.rowDesc}>{t(description)}</span>
      </div>
      {children}
    </div>
  );
}
