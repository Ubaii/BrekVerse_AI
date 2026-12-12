"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, LogIn, LogOut, ShieldCheck, UserRound } from "lucide-react";
import { signOutCurrentUser, useAuthUser } from "../../app/login/_lib/auth";
import { supabaseConfigured } from "../../lib/supabase/client";
import { PageHeader, Section } from "./settings-shared";
import { settingsStyles as styles } from "./settings-classes";

export default function AccountPage() {
  const { ready, user } = useAuthUser();
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const signOut = async () => {
    if (pending) return;
    setPending(true);
    setNotice(null);
    try {
      const error = await signOutCurrentUser();
      setNotice(error ?? "Kamu sudah keluar dari akun.");
    } catch {
      setNotice("Tidak dapat mengakhiri sesi. Coba lagi.");
    } finally {
      setPending(false);
    }
  };

  const displayName = user?.user_metadata?.full_name;
  const name =
    typeof displayName === "string" && displayName.trim()
      ? displayName.trim()
      : null;

  return (
    <>
      <PageHeader
        title="Akun & keamanan"
        description="Periksa status sesi dan kelola akses akunmu."
        badge={!supabaseConfigured ? "Belum dikonfigurasi" : undefined}
      />

      <Section
        id="settings-account-session"
        title="Sesi akun"
        description="Status autentikasi yang sedang digunakan di perangkat ini."
      >
        <div className={styles.statusRow}>
          <span className={styles.statusIcon}>
            {user ? (
              <UserRound size={17} strokeWidth={1.7} aria-hidden="true" />
            ) : (
              <ShieldCheck size={17} strokeWidth={1.7} aria-hidden="true" />
            )}
          </span>
          <div className={styles.rowText}>
            <span className={styles.rowTitle}>
              {!ready
                ? "Memeriksa sesi..."
                : user
                  ? name ?? "Akun aktif"
                  : "Belum masuk"}
            </span>
            <span className={styles.rowDesc}>
              {!supabaseConfigured
                ? "Supabase belum dikonfigurasi di lingkungan ini."
                : user
                  ? user.email ?? "Email tidak tersedia"
                  : "Masuk untuk menggunakan akun BrekVerse AI."}
            </span>
          </div>
          {user ? (
            <span className={`${styles.badge} ${styles.badgeOk}`}>
              <Check size={12} strokeWidth={2.4} aria-hidden="true" />
              Aktif
            </span>
          ) : null}
        </div>
        <div className={styles.divider} />
        <div className={styles.actionRow}>
          {user ? (
            <button
              type="button"
              className={`${styles.actionBtn} ${styles.actionDanger}`}
              onClick={signOut}
              disabled={pending}
              aria-busy={pending}
            >
              <LogOut size={14} strokeWidth={1.9} aria-hidden="true" />
              {pending ? "Mengakhiri sesi..." : "Keluar dari akun"}
            </button>
          ) : (
            <Link href="/login" className={styles.actionBtn}>
              <LogIn size={14} strokeWidth={1.9} aria-hidden="true" />
              Masuk
            </Link>
          )}
        </div>
        {notice ? (
          <p className={styles.notice} role="status">
            {notice}
          </p>
        ) : null}
      </Section>

      <Section
        id="settings-account-security"
        title="Keamanan"
        description="Informasi tentang perlindungan sesi di aplikasi ini."
      >
        <ul className={styles.ruleList}>
          <li>
            <ShieldCheck size={14} strokeWidth={1.8} aria-hidden="true" />
            <span>
              Autentikasi dikelola Supabase Auth; aplikasi tidak menyimpan kata
              sandi akun.
            </span>
          </li>
          <li>
            <ShieldCheck size={14} strokeWidth={1.8} aria-hidden="true" />
            <span>
              Sesi tetap tersimpan di browser ini sampai kamu keluar atau sesi
              berakhir.
            </span>
          </li>
        </ul>
      </Section>
    </>
  );
}
