import { redirect } from "next/navigation";

export default function LegacyResetPasswordPage() {
  redirect("/auth/atur-ulang-sandi");
}
