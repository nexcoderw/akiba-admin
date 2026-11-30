import type { ReactNode } from "react";
import { Icon } from "@/components/shared/icon";
import type { Feature, PlanVersion } from "@/lib/subscriptions/contracts";
import { SubscriptionPlanDetails } from "./subscription-plan-details";
import styles from "./subscription-plan-card.module.css";

const dateFormatter = new Intl.DateTimeFormat("en-RW", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Kigali",
});

export function SubscriptionPlanCard({
  plan,
  features,
  actions,
}: {
  plan: PlanVersion;
  features: ReadonlyMap<string, Feature>;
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
        <SubscriptionPlanDetails title={plan.name} titleId={titleId}>
          <div className={styles.details}>
            <dl className={styles.metadata}>
              <div>
                <dt>Slug</dt>
                <dd>{plan.slug}</dd>
              </div>
              <div>
                <dt>Version</dt>
                <dd>{plan.version}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{plan.publishedAt ? "Published" : "Draft"}</dd>
              </div>
              {plan.publishedAt && (
                <div>
                  <dt>Published (Kigali time)</dt>
                  <dd>
                    <time dateTime={plan.publishedAt}>
                      {dateFormatter.format(new Date(plan.publishedAt))}
                    </time>
                  </dd>
                </div>
              )}
            </dl>
            {plan.description && (
              <p className={styles.description}>{plan.description}</p>
            )}
            <section className={styles.features}>
              <h3>Included features</h3>
              {plan.featureKeys.length ? (
                <ul>
                  {plan.featureKeys.map((key) => {
                    const feature = features.get(key);
                    return (
                      <li key={key}>
                        <Icon name="check" size={16} />
                        <div>
                          <strong>{feature?.name ?? key}</strong>
                          {feature?.description && <p>{feature.description}</p>}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p>No features included.</p>
              )}
            </section>
          </div>
        </SubscriptionPlanDetails>
        <p>
          {plan.slug} · Version {plan.version}
        </p>
      </div>
      {plan.description && (
        <p className={styles.description}>{plan.description}</p>
      )}
      <p className={styles.description}>
        {plan.featureKeys.length}{" "}
        {plan.featureKeys.length === 1 ? "feature" : "features"} included
      </p>
      {actions && <div className={styles.actions}>{actions}</div>}
    </article>
  );
}
