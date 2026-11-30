"use client";

import { useState, type ReactNode } from "react";
import { Dialog } from "@/components/shared/dialog";
import styles from "./subscription-plan-details.module.css";

export function SubscriptionPlanDetails({
  title,
  titleId,
  children,
}: {
  title: string;
  titleId: string;
  children: ReactNode;
}) {
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);

  return (
    <>
      <h3 id={titleId}>
        <button
          className={styles.trigger}
          type="button"
          aria-haspopup="dialog"
          onClick={(event) => setTrigger(event.currentTarget)}
        >
          {title}
        </button>
      </h3>
      {trigger && (
        <Dialog
          title={title}
          returnFocus={trigger}
          onClose={() => setTrigger(null)}
        >
          {children}
        </Dialog>
      )}
    </>
  );
}
