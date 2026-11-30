import type { ReactNode } from "react";
import { Icon } from "@/components/shared/icon";
import type { PlanVersion } from "@/lib/subscriptions/contracts";
import styles from "./subscription-plan-card.module.css";

export function SubscriptionPlanCard({
  plan,
  features,
  actions,
}: {
  plan: PlanVersion;
  features: ReadonlyMap<string, string>;
  actions?: ReactNode;
}) {
  const titleId = `subscription-plan-${plan.id}`;
  return (
    <article className={styles.card} aria-labelledby={titleId}>
      <div className={styles.top}>
        <span className={styles.icon}>
          <Icon name="credit-card" size={22} />
        </span>
        <span
          className={styles.status}
          data-published={Boolean(plan.publishedAt)}
        >
          {plan.publishedAt ? "Published" : "Draft"}
        </span>
      </div>
      <div className={styles.identity}>
        <h3 id={titleId}>{plan.name}</h3>
        <p>
          {plan.slug} · Version {plan.version}
        </p>
      </div>
      {plan.description && (
        <p className={styles.description}>{plan.description}</p>
      )}
      <div className={styles.features}>
        <h4>Included features</h4>
        {plan.featureKeys.length ? (
          <ul>
            {plan.featureKeys.map((key) => (
              <li key={key}>
                <Icon name="check" size={16} />
                {features.get(key) ?? key}
              </li>
            ))}
          </ul>
        ) : (
          <p>No features included.</p>
        )}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </article>
  );
}
