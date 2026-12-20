import type { ReactNode } from "react";
import Link from "next/link";
import { Icon, type IconName } from "./icon";
import styles from "./error-page.module.css";

type ErrorPageContent = { title: string; description: string; icon: IconName };

const content = {
  403: {
    title: "Access denied",
    description:
      "Your account can’t open this page. Contact your platform administrator if you need access.",
    icon: "lock",
  },
  404: {
    title: "Page not found",
    description:
      "This page may have moved or the link may be outdated. Return to the dashboard to find what you need.",
    icon: "search",
  },
  500: {
    title: "Something went wrong",
    description:
      "We couldn’t load this page. Reload it or return to the dashboard.",
    icon: "warning",
  },
  503: {
    title: "Service temporarily unavailable",
    description:
      "Akiba can’t connect to the service right now. Try again in a moment.",
    icon: "refresh",
  },
} satisfies Record<number, ErrorPageContent>;

export function ErrorPage({
  status,
  embedded = false,
  action,
  requestId,
}: {
  status: keyof typeof content;
  embedded?: boolean;
  action?: ReactNode;
  requestId?: string;
}) {
  const { title, description, icon } = content[status];
  const Container = embedded ? "section" : "main";

  return (
    <Container className={styles.page} data-embedded={embedded || undefined}>
      <div className={styles.panel}>
        <div className={styles.artwork} aria-hidden="true">
          <span className={styles.orbit} />
          <span className={styles.orbit} />
          <span className={styles.symbol}>
            <Icon name={icon} size={32} />
          </span>
        </div>
        <div className={styles.copy}>
          <p className={styles.code}>Error {status}</p>
          <h1>{title}</h1>
          <p className={styles.description}>{description}</p>
        </div>
        <div className={styles.actions}>
          {action}
          <Link
            href="/"
            prefetch={false}
            className={styles.home}
            data-secondary={action != null || undefined}
          >
            <Icon name="dashboard" size={18} />
            Go to dashboard
          </Link>
        </div>
        {requestId && (
          <p className={styles.reference}>Request ID {requestId}</p>
        )}
      </div>
    </Container>
  );
}
