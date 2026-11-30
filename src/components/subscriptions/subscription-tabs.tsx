"use client";

import { useSearchParams } from "next/navigation";
import { useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "@/components/shared/icon";
import styles from "./subscription-tabs.module.css";

export function SubscriptionTabs({
  plans,
  organizations,
}: {
  plans: ReactNode;
  organizations?: ReactNode;
}) {
  const id = useId();
  const params = useSearchParams();
  const planTab = useRef<HTMLButtonElement>(null);
  const organizationTab = useRef<HTMLButtonElement>(null);
  const organizationSelected =
    organizations !== undefined && params.get("tab") === "organizations";

  function select(next: boolean) {
    if (next === organizationSelected) return;
    const url = new URL(window.location.href);
    if (next) url.searchParams.set("tab", "organizations");
    else url.searchParams.delete("tab");
    window.history.pushState(null, "", url);
  }

  function move(event: KeyboardEvent<HTMLButtonElement>) {
    if (organizations === undefined) return;
    let next: boolean;
    if (event.key === "Home") next = false;
    else if (event.key === "End") next = true;
    else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      next = !organizationSelected;
    } else return;
    event.preventDefault();
    select(next);
    (next ? organizationTab : planTab).current?.focus();
  }

  return (
    <div className={styles.workspace}>
      <div
        className={styles.navigation}
        role="tablist"
        aria-label="Subscriptions"
      >
        <button
          ref={planTab}
          id={`${id}-plans-tab`}
          className={styles.tab}
          type="button"
          role="tab"
          aria-controls={`${id}-plans`}
          aria-selected={!organizationSelected}
          tabIndex={organizationSelected ? -1 : 0}
          onClick={() => select(false)}
          onKeyDown={move}
        >
          <Icon name="credit-card" size={18} />
          Plans
        </button>
        {organizations !== undefined && (
          <button
            ref={organizationTab}
            id={`${id}-organizations-tab`}
            className={styles.tab}
            type="button"
            role="tab"
            aria-controls={`${id}-organizations`}
            aria-selected={organizationSelected}
            tabIndex={organizationSelected ? 0 : -1}
            onClick={() => select(true)}
            onKeyDown={move}
          >
            <Icon name="building" size={18} />
            Organization subscriptions
          </button>
        )}
      </div>
      <section
        id={`${id}-plans`}
        className={styles.panel}
        role="tabpanel"
        aria-labelledby={`${id}-plans-tab`}
        hidden={organizationSelected}
        tabIndex={0}
      >
        {plans}
      </section>
      {organizations !== undefined && (
        <section
          id={`${id}-organizations`}
          className={styles.panel}
          role="tabpanel"
          aria-labelledby={`${id}-organizations-tab`}
          hidden={!organizationSelected}
          tabIndex={0}
        >
          {organizations}
        </section>
      )}
    </div>
  );
}
