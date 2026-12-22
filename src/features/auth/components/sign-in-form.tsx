import AuthPage from "@/features/auth/components/auth-page";

type SignInFormProps = {
  callbackError?: boolean;
  redirectTo?: string;
};

export default function SignInForm({
  callbackError = false,
  redirectTo,
}: SignInFormProps) {
  return (
    <AuthPage
      initialMode="masuk"
      initialNotice={
        callbackError
          ? "Tautan autentikasi tidak valid atau sudah kedaluwarsa. Minta tautan baru lalu coba lagi."
          : null
      }
      redirectTo={redirectTo}
    />
  );
}
