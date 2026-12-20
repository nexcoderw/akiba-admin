"use client";

import { ErrorPage } from "@/components/shared/error-page";
import { ErrorRetry } from "@/components/shared/error-retry";

export default function PlatformError({ retry }: { retry: () => void }) {
  return (
    <ErrorPage status={500} embedded action={<ErrorRetry retry={retry} />} />
  );
}
