import { Suspense } from "react";
import SignInForm from "@/features/auth/components/sign-in-form";

type SignInPageProps = {
  searchParams: Promise<{ error?: string | string[] }>;
};

async function SignInPageContent({ searchParams }: SignInPageProps) {
  const { error } = await searchParams;
  return <SignInForm callbackError={error === "auth_callback"} />;
}

export default function SignInPage({ searchParams }: SignInPageProps) {
  return (
    <Suspense fallback={<SignInForm />}>
      <SignInPageContent searchParams={searchParams} />
    </Suspense>
  );
}
