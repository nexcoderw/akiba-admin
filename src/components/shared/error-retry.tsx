"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "./button";
import { Icon } from "./icon";

export function ErrorRetry({ retry }: { retry?: () => void | Promise<void> }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Button
      icon={<Icon name="refresh" />}
      loadingLabel="Retrying"
      pending={pending}
      onClick={() =>
        startTransition(() => (retry ? retry() : router.refresh()))
      }
    >
      Try again
    </Button>
  );
}
