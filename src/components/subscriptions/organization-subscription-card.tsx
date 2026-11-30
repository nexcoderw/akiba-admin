"use client";

import { Avatar } from "@/components/shared/avatar";
import { Icon } from "@/components/shared/icon";
import { OrganizationStatusBadge } from "@/components/organizations/organization-status-badge";
import type { Organization } from "@/lib/organizations/contracts";
import { useOpenOrganizationSubscription } from "./organization-subscription-dialog";
import styles from "./organization-subscription-card.module.css";

export function OrganizationSubscriptionCard({
  organization,
  href,
}: {
  organization: Pick<Organization, "id" | "name" | "slug" | "status">;
  href: string;
}) {
  const open = useOpenOrganizationSubscription();
  const titleId = `subscription-organization-${organization.id}`;
  return (
    <article className={styles.card} aria-labelledby={titleId}>
      <div className={styles.top}>
        <Avatar name={organization.name} shape="rounded" />
        <OrganizationStatusBadge status={organization.status} />
      </div>
      <div className={styles.identity}>
        <h3 id={titleId}>{organization.name}</h3>
        <p>
          <Icon name="link" size={16} />
          {organization.slug}
        </p>
      </div>
      <button
        className={styles.link}
        type="button"
        aria-label={`View subscription for ${organization.name}`}
        aria-haspopup="dialog"
        onClick={(event) =>
          open(
            { id: organization.id, title: organization.name },
            href,
            event.currentTarget,
          )
        }
      >
        View subscription
        <span className={styles.arrow}>
          <Icon name="arrow-right" size={17} />
        </span>
      </button>
    </article>
  );
}
