"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  startTransition,
  useContext,
  useOptimistic,
  type ReactNode,
} from "react";
import { Dialog } from "@/components/shared/dialog";
import { LoadingState } from "@/components/shared/loading-state";

type Selection = { id: string; title: string };
type OpenDialog = (
  selection: Selection,
  href: string,
  trigger: HTMLButtonElement,
) => void;

const OpenDialogContext = createContext<OpenDialog | null>(null);

export function useOpenOrganizationSubscription() {
  const open = useContext(OpenDialogContext);
  if (!open)
    throw new Error("The organization subscription dialog is missing.");
  return open;
}

export function OrganizationSubscriptionDialog({
  selected,
  closeHref,
  details,
  children,
}: {
  selected: Selection | null;
  closeHref: string;
  details: ReactNode;
  children: ReactNode;
}) {
  const router = useRouter();
  const [visible, setVisible] = useOptimistic<
    (Selection & { trigger?: HTMLButtonElement }) | null
  >(selected);

  function open(
    selection: Selection,
    href: string,
    trigger: HTMLButtonElement,
  ) {
    startTransition(() => {
      setVisible({ ...selection, trigger });
      router.push(href, { scroll: false });
    });
  }

  function close() {
    startTransition(() => {
      setVisible(null);
      router.replace(closeHref, { scroll: false });
    });
  }

  return (
    <OpenDialogContext value={open}>
      {children}
      {visible && (
        <Dialog
          key={visible.id}
          title={visible.title}
          size="large"
          returnFocus={visible.trigger}
          onClose={close}
        >
          {selected?.id === visible.id ? (
            details
          ) : (
            <LoadingState phase="workspace" />
          )}
        </Dialog>
      )}
    </OpenDialogContext>
  );
}
