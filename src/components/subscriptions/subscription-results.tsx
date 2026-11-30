"use client";

import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/shared/button";
import { EmptyState } from "@/components/shared/empty-state";
import type { IconName } from "@/components/shared/icon";
import { ListSearch } from "@/components/shared/list-search";
import { PageToolbar } from "@/components/shared/page-header";
import {
  StatusFilter,
  type StatusOption,
} from "@/components/shared/status-filter";
import styles from "./subscription-results.module.css";

type Entry<T extends string> = {
  id: string;
  name: string;
  slug: string;
  status: T;
  card: ReactNode;
};

export function SubscriptionResults<T extends string>({
  entries,
  options,
  labels,
  icon,
  empty,
}: {
  entries: readonly Entry<T>[];
  options: readonly StatusOption<T>[];
  labels: { singular: string; plural: string };
  icon: IconName;
  empty: ReactNode;
}) {
  const summary = useRef<HTMLParagraphElement>(null);
  const [term, setTerm] = useState("");
  const [status, setStatus] = useState<T>();
  const needle = term.trim().toLowerCase();
  const visible = entries.filter(
    (entry) =>
      (status === undefined || entry.status === status) &&
      (entry.name.toLowerCase().includes(needle) ||
        entry.slug.toLowerCase().includes(needle)),
  );
  const filtered = Boolean(needle || status);
  const count = entries.length;
  const noun = count === 1 ? labels.singular : labels.plural;

  return (
    <>
      <PageToolbar
        summary={
          <p ref={summary} role="status" tabIndex={-1}>
            {filtered ? `${visible.length} of ${count}` : count} {noun} in this
            view
          </p>
        }
        tools={
          <>
            <ListSearch
              label={`Search ${labels.plural}`}
              term={term}
              onTermChange={setTerm}
            />
            <StatusFilter
              options={options}
              status={status}
              onChange={setStatus}
            />
          </>
        }
      />
      {visible.length > 0 ? (
        <div className={styles.layout}>
          <ul className={styles.grid} role="list">
            {visible.map(({ id, card }) => (
              <li key={id}>{card}</li>
            ))}
          </ul>
        </div>
      ) : count > 0 ? (
        <EmptyState
          icon={icon}
          title={`No matching ${labels.plural}`}
          description="Try a different name or slug, or clear the filters to see this page again."
        >
          <Button
            variant="secondary"
            onClick={() => {
              setTerm("");
              setStatus(undefined);
              summary.current?.focus();
            }}
          >
            Clear filters
          </Button>
        </EmptyState>
      ) : (
        empty
      )}
    </>
  );
}
