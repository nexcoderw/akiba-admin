"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Dialog } from "@/components/shared/dialog";

export function OrganizationSubscriptionDialog({
  title,
  closeHref,
  children,
}: {
  title: string;
  closeHref: string;
  children: ReactNode;
}) {
  const router = useRouter();

  return (
    <Dialog
      title={title}
      size="large"
      onClose={() => router.replace(closeHref, { scroll: false })}
    >
      {children}
    </Dialog>
  );
}
