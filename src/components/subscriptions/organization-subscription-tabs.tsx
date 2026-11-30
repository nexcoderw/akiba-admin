"use client";

import { useId, useState, type ReactNode } from "react";
import { SegmentedTabList } from "@/components/shared/segmented-tab-list";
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

  return (
    <div className={styles.layout}>
      <SegmentedTabList<SubscriptionTab>
        id={id}
        label="Organization subscription"
        tabs={tabs}
        active={active}
        onSelect={setSelected}
      />
      {tabs.map(({ key }) => (
        <section
          key={key}
          id={`${id}-${key}`}
          className={styles.panel}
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
