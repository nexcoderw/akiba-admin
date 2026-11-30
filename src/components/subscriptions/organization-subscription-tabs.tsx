"use client";

import { useId, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "@/components/shared/icon";
import styles from "./organization-subscription-tabs.module.css";

const subscriptionTabs = [
  { key: "assignment", label: "Assign plan", icon: "credit-card" },
  { key: "history", label: "Assignment history", icon: "list" },
] as const;

type SubscriptionTab = (typeof subscriptionTabs)[number]["key"];

export function OrganizationSubscriptionTabs({
  assignment,
  history,
}: {
  assignment?: ReactNode;
  history: ReactNode;
}) {
  const id = useId();
  const [selected, setSelected] = useState<SubscriptionTab>(
    assignment ? "assignment" : "history",
  );
  const active = assignment ? selected : "history";
  const tabs = assignment ? subscriptionTabs : subscriptionTabs.slice(1);

  function move(event: KeyboardEvent<HTMLButtonElement>) {
    if (!assignment) return;
    let next: SubscriptionTab;
    switch (event.key) {
      case "Home":
        next = "assignment";
        break;
      case "End":
        next = "history";
        break;
      case "ArrowLeft":
      case "ArrowRight":
        next = active === "assignment" ? "history" : "assignment";
        break;
      default:
        return;
    }
    event.preventDefault();
    setSelected(next);
    document.getElementById(`${id}-${next}-tab`)?.focus();
  }

  return (
    <div className={styles.layout}>
      <div
        className={styles.tabs}
        role="tablist"
        aria-label="Organization subscription"
      >
        {tabs.map(({ key, label, icon }) => (
          <button
            key={key}
            className={styles.tab}
            type="button"
            role="tab"
            id={`${id}-${key}-tab`}
            aria-controls={`${id}-${key}`}
            aria-selected={active === key}
            tabIndex={active === key ? 0 : -1}
            onClick={() => setSelected(key)}
            onKeyDown={move}
          >
            <Icon name={icon} size={18} />
            {label}
          </button>
        ))}
      </div>
      {tabs.map(({ key }) => (
        <section
          key={key}
          id={`${id}-${key}`}
          role="tabpanel"
          aria-labelledby={`${id}-${key}-tab`}
          hidden={active !== key}
          tabIndex={0}
        >
          {key === "assignment" ? assignment : history}
        </section>
      ))}
    </div>
  );
}
