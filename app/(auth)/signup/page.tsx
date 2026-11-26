import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import AuthForm from "@/components/auth-form";
import { readSession, sessionCookieName } from "@/lib/auth";

async function SignupContent() {
  await connection();
  const cookieStore = await cookies();
  if (readSession(cookieStore.get(sessionCookieName)?.value)) redirect("/select-role");
  return <AuthForm mode="signup" />;
}

export default function SignupPage() {
  return <Suspense fallback={<AuthForm mode="signup" />}><SignupContent /></Suspense>;
}
