import { Suspense, type ReactNode } from "react";
import { forbidden, redirect } from "next/navigation";
import { getSession } from "@/lib/auth/session.server";
import { SessionProvider } from "@/components/auth/session-provider";
import { PlatformLayout as PlatformShell } from "@/components/layout/platform-layout";
import { LoadingState } from "@/components/shared/loading-state";
import { ErrorPage } from "@/components/shared/error-page";
import { ErrorRetry } from "@/components/shared/error-retry";

async function PlatformAccess({ children }: { children: ReactNode }) {
  const result = await getSession();
  if (result.kind === "unauthenticated") redirect("/login?next=%2F");
  if (result.kind === "denied") forbidden();
  if (result.kind === "unavailable") {
    return (
      <ErrorPage
        status={503}
        requestId={result.problem.requestId}
        action={<ErrorRetry />}
      />
    );
  }
  return (
    <SessionProvider initialSession={result.session}>
      <PlatformShell>{children}</PlatformShell>
    </SessionProvider>
  );
}

export default function PlatformLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<LoadingState phase="session-check" />}>
      <PlatformAccess>{children}</PlatformAccess>
    </Suspense>
  );
}
