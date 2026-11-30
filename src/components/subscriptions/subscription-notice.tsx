"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";
import { useToast } from "@/components/shared/toast";

export function SubscriptionNotice({
  children,
  tone = "error",
  tab,
}: {
  children: string;
  tone?: "error" | "warning";
  tab?: "plans" | "organizations";
}) {
  const toast = useToast();
  const params = useSearchParams();
  const shown = useRef<string | null>(null);
  const active =
    params.get("tab") === "organizations" ? "organizations" : "plans";

  useEffect(() => {
    if (tab && tab !== active) return;
    if (shown.current === children) return;
    shown.current = children;
    toast[tone](children);
  }, [active, children, tab, toast, tone]);

  return null;
}
