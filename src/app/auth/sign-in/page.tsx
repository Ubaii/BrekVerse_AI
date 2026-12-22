import { Suspense } from "react";
import SignInForm from "@/features/auth/components/sign-in-form";

type SignInPageProps = {
  searchParams: Promise<{
    error?: string | string[];
    next?: string | string[];
  }>;
};

async function SignInPageContent({ searchParams }: SignInPageProps) {
  const { error, next } = await searchParams;
  const redirectTo = Array.isArray(next) ? next[0] : next;
  return (
    <SignInForm
      callbackError={error === "auth_callback"}
      redirectTo={redirectTo}
    />
  );
}

export default function SignInPage({ searchParams }: SignInPageProps) {
  return (
    <Suspense fallback={<SignInForm />}>
      <SignInPageContent searchParams={searchParams} />
    </Suspense>
  );
}
