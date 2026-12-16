import type { User } from "@supabase/supabase-js";

export type AuthMode = "masuk" | "daftar" | "lupa";

export type AuthFieldErrors = Partial<
  Record<"name" | "email" | "password" | "confirm", string>
>;

export type AuthFormValues = {
  name: string;
  email: string;
  password: string;
  confirm: string;
};

export type AuthState = {
  ready: boolean;
  user: User | null;
};
