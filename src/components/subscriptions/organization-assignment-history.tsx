import type { ReactNode } from "react";
import { Icon } from "@/components/shared/icon";
import type { History } from "@/lib/subscriptions/contracts";
import { formatSubscriptionDate } from "./subscription-date";
import styles from "./organization-assignment-history.module.css";

export function OrganizationAssignmentHistory({
  assignments,
  audit,
  pagination,
}: {
  assignments: History["history"];
  audit: History["audit"];
  pagination: ReactNode;
}) {
  return (
    <div className={styles.card}>
      <header className={styles.header}>
        <h3>Assignment history</h3>
        {assignments.length > 0 && (
          <p>All dates and times are shown in Kigali time.</p>
        )}
      </header>
      {assignments.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.icon}>
            <Icon name="list" size={20} />
          </span>
          <div>
            <h4>No assignments recorded</h4>
            <p>Plan assignments and their effective dates will appear here.</p>
          </div>
        </div>
      ) : (
        <ol className={styles.timeline} role="list">
          {assignments.map((assignment) => {
            const event = audit.find(
              ({ assignmentId }) => assignmentId === assignment.id,
            );
            return (
              <li className={styles.event} key={assignment.id}>
                <div className={styles.plan}>
                  <h4>{assignment.name}</h4>
                  <span>Version {assignment.version}</span>
                </div>
                <dl className={styles.dates}>
                  <div>
                    <dt>Effective</dt>
                    <dd>
                      <time dateTime={assignment.effectiveAt}>
                        {formatSubscriptionDate(assignment.effectiveAt)}
                      </time>
                    </dd>
                  </div>
                  <div>
                    <dt>Expires</dt>
                    <dd>
                      {assignment.expiresAt ? (
                        <time dateTime={assignment.expiresAt}>
                          {formatSubscriptionDate(assignment.expiresAt)}
                        </time>
                      ) : (
                        "No expiry"
                      )}
                    </dd>
                  </div>
                </dl>
                {event && (
                  <p className={styles.audit}>
                    Recorded{" "}
                    <time dateTime={event.createdAt}>
                      {formatSubscriptionDate(event.createdAt)}
                    </time>{" "}
                    by platform staff {event.actorPlatformStaffId}
                  </p>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {pagination}
    </div>
  );
}
