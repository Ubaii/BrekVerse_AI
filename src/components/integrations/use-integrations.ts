"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/hooks/use-auth";
import {
  ApiError,
  connectIntegration,
  disconnectIntegration,
  fetchIntegrationsStatus,
  type IntegrationStatusItem,
} from "@/lib/api/backend";
import { integrationName } from "@/lib/integrations";

export function useIntegrations() {
  const router = useRouter();
  const { ready: authReady, user } = useAuth();
  const [statuses, setStatuses] = useState<Record<
    string,
    IntegrationStatusItem
  > | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeIsError, setNoticeIsError] = useState(false);

  const applyStatuses = useCallback(
    (data: { items: IntegrationStatusItem[] }) => {
      const map: Record<string, IntegrationStatusItem> = {};
      for (const item of data.items) map[item.id] = item;
      setStatuses(map);
      setLoadFailed(false);
    },
    [],
  );

  const loadStatuses = useCallback(async () => {
    try {
      const data = await fetchIntegrationsStatus();
      applyStatuses(data);
      return data;
    } catch {
      setLoadFailed(true);
      return null;
    }
  }, [applyStatuses]);

  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    fetchIntegrationsStatus()
      .then((data) => {
        if (cancelled) return;
        applyStatuses(data);

        const params = new URLSearchParams(window.location.search);
        const result = params.get("integration");
        if (!result) return;
        const provider = params.get("provider") ?? "";
        const name = integrationName(provider);
        if (result === "connected") {
          setNotice(`${name} berhasil dihubungkan.`);
          setNoticeIsError(false);
        } else {
          setNotice(
            `Koneksi ${name} gagal atau dibatalkan. Periksa konfigurasi server lalu coba lagi.`,
          );
          setNoticeIsError(true);
        }
        window.history.replaceState(null, "", window.location.pathname);
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, user?.id, applyStatuses]);

  const goToSignIn = useCallback(() => {
    router.push("/auth/sign-in?next=%2Fintegrations");
  }, [router]);

  const connect = useCallback(
    async (provider: string) => {
      if (!user) {
        goToSignIn();
        return;
      }
      setBusyId(provider);
      setNotice(null);
      setNoticeIsError(false);
      try {
        const { authorize_url } = await connectIntegration(provider);
        window.location.assign(authorize_url);
      } catch (err: unknown) {
        setBusyId(null);
        setNotice(
          err instanceof ApiError
            ? err.message
            : "Gagal memulai koneksi integrasi. Coba lagi.",
        );
        setNoticeIsError(true);
      }
    },
    [goToSignIn, user],
  );

  const disconnect = useCallback(
    async (provider: string) => {
      if (!user) return;
      const name = integrationName(provider);
      if (
        typeof window !== "undefined" &&
        !window.confirm(
          `Putuskan koneksi ${name}? Token akses akan dihapus dari server.`,
        )
      ) {
        return;
      }
      setBusyId(provider);
      setNotice(null);
      setNoticeIsError(false);
      try {
        await disconnectIntegration(provider);
        await loadStatuses();
        setNotice(`${name} diputuskan.`);
        setNoticeIsError(false);
      } catch (err: unknown) {
        setNotice(
          err instanceof ApiError
            ? err.message
            : `Gagal memutuskan koneksi ${name}. Coba lagi.`,
        );
        setNoticeIsError(true);
      } finally {
        setBusyId(null);
      }
    },
    [loadStatuses, user],
  );

  return {
    authReady,
    user,
    statuses,
    loadFailed,
    busyId,
    notice,
    noticeIsError,
    connect,
    disconnect,
    goToSignIn,
  };
}
