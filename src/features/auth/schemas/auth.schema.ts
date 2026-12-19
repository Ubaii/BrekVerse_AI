import type {
  AuthFieldErrors,
  AuthFormValues,
  AuthMode,
} from "@/features/auth/types/auth.types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateAuthForm(
  mode: AuthMode,
  values: AuthFormValues,
): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  const email = values.email.trim();

  if (mode === "daftar" && values.name.trim().length < 2) {
    errors.name = "Nama minimal 2 karakter.";
  }
  if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Masukkan alamat email yang valid.";
  } else if (email.length > 254) {
    errors.email = "Alamat email terlalu panjang.";
  }
  if (mode !== "lupa") {
    if (values.password.length < 8) {
      errors.password = "Kata sandi minimal 8 karakter.";
    } else if (values.password.length > 72) {
      errors.password = "Kata sandi maksimal 72 karakter.";
    }
  }
  if (mode === "daftar" && values.confirm !== values.password) {
    errors.confirm = "Ulangi kata sandi dengan benar.";
  }

  return errors;
}

export function validateNewPassword(
  password: string,
  confirm: string,
): AuthFieldErrors {
  const errors: AuthFieldErrors = {};

  if (password.length < 8 || password.length > 72) {
    errors.password = "Kata sandi harus terdiri dari 8 sampai 72 karakter.";
  }
  if (confirm !== password) {
    errors.confirm = "Ulangi kata sandi dengan benar.";
  }

  return errors;
}
