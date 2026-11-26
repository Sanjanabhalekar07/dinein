import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import RoleSelection from "@/components/role-selection";
import { readSession, sessionCookieName } from "@/lib/auth";

async function RoleSelectionContent() {
  await connection();
  const cookieStore = await cookies();
  if (!readSession(cookieStore.get(sessionCookieName)?.value)) redirect("/login");
  return <RoleSelection />;
}

export default function SelectRolePage() {
  return (
    <Suspense fallback={<div className="auth-page" aria-busy="true" />}>
      <RoleSelectionContent />
    </Suspense>
  );
}
