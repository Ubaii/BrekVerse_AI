"use client";

import { useEffect, useState } from "react";
import { getSupabase, supabaseConfigured } from "@/lib/supabase/client";
import {
  getCurrentSession,
  subscribeToAuthChanges,
} from "@/features/auth/services/session.service";
import type { AuthState } from "@/features/auth/types/auth.types";

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>(() => ({
    ready: !supabaseConfigured,
    user: null,
  }));

  useEffect(() => {
    if (!getSupabase()) return;

    let active = true;
    getCurrentSession()
      .then((session) => {
        if (active) setState({ ready: true, user: session?.user ?? null });
      })
      .catch(() => {
        if (active) setState({ ready: true, user: null });
      });

    const unsubscribe = subscribeToAuthChanges((session) => {
      if (active) setState({ ready: true, user: session?.user ?? null });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return state;
}
