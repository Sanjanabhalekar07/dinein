import type { ReactNode } from "react";
import { Suspense } from "react";
import { PosProvider } from "@/components/pos-provider";
import PosShell from "@/components/pos-shell";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { readSession, sessionCookieName } from "@/lib/auth";

async function AuthenticatedWorkspace({ children }: { children: ReactNode }) {
  await connection();
  const cookieStore = await cookies();
  const session = readSession(cookieStore.get(sessionCookieName)?.value);
  if (!session) redirect("/login");
  if (!session.pinVerified || !session.role) redirect("/select-role");
  return (
    <PosProvider>
      <PosShell>{children}</PosShell>
    </PosProvider>
  );
}

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="app-shell" aria-busy="true">
          <main className="main-area">
            <section className="page-content">Loading workspace…</section>
          </main>
        </div>
      }
    >
      <AuthenticatedWorkspace>{children}</AuthenticatedWorkspace>
    </Suspense>
  );
}
