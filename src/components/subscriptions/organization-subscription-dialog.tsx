"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  startTransition,
  useContext,
  useOptimistic,
  type ReactNode,
} from "react";
import { Avatar } from "@/components/shared/avatar";
import { Dialog } from "@/components/shared/dialog";
import styles from "./organization-subscription-dialog.module.css";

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

export function OrganizationSubscriptionLoading() {
  return (
    <div className={styles.loading} role="status">
      <p>Loading subscription details…</p>
      <div className={styles.skeletons} aria-hidden="true">
        <div className={styles.summarySkeleton}>
          <span />
          <span />
          <span />
        </div>
        <div className={styles.rowSkeleton}>
          <span />
          <span />
        </div>
        <div className={styles.rowSkeleton}>
          <span />
          <span />
        </div>
      </div>
    </div>
  );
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
          title={
            <span className={styles.title}>
              <Avatar name={visible.title} shape="rounded" />
              <span>{visible.title}</span>
            </span>
          }
          size="large"
          returnFocus={visible.trigger}
          onClose={close}
        >
          <div className={styles.body}>
            {selected?.id === visible.id ? (
              details
            ) : (
              <OrganizationSubscriptionLoading />
            )}
          </div>
        </Dialog>
      )}
    </OpenDialogContext>
  );
}
