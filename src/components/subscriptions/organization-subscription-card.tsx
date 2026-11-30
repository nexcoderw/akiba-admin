import Link from "next/link";
import { Avatar } from "@/components/shared/avatar";
import { Icon } from "@/components/shared/icon";
import { OrganizationStatusBadge } from "@/components/organizations/organization-status-badge";
import type { Organization } from "@/lib/organizations/contracts";
import styles from "./organization-subscription-card.module.css";

export function OrganizationSubscriptionCard({
  organization,
  href,
}: {
  organization: Organization;
  href: string;
}) {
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
      <Link
        className={styles.link}
        href={href}
        aria-label={`View subscription for ${organization.name}`}
        aria-haspopup="dialog"
        prefetch={false}
        scroll={false}
      >
        View subscription
        <span className={styles.arrow}>
          <Icon name="arrow-right" size={17} />
        </span>
      </Link>
    </article>
  );
}
