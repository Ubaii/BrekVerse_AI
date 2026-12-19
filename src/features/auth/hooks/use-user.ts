"use client";

import { useAuth } from "@/features/auth/hooks/use-auth";

export function useUser() {
  return useAuth().user;
}
