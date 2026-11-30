import type { ReactNode } from "react";
import { Input } from "@/components/shared/input";
import { Select } from "@/components/shared/select";
import type { Catalog } from "@/lib/subscriptions/contracts";
import { SubscriptionForm } from "./subscription-form";
import { SubscriptionNotice } from "./subscription-notice";
import styles from "./organization-plan-assignment.module.css";

export function OrganizationPlanAssignment({
  organizationId,
  latestAssignmentId,
  catalog,
  pagination,
}: {
  organizationId: string;
  latestAssignmentId: string | null;
  catalog: Catalog | null;
  pagination: ReactNode;
}) {
  return (
    <div className={styles.card}>
      <header className={styles.header}>
        <h3>Assign a plan</h3>
        {catalog && catalog.versions.length > 0 && (
          <p>
            Choose a published plan and review its impact before confirming.
          </p>
        )}
      </header>
      {!catalog ? (
        <SubscriptionNotice>
          We couldn’t load the published plan versions. Refresh to try again.
        </SubscriptionNotice>
      ) : catalog.versions.length === 0 ? (
        <p className={styles.empty}>No published plan versions on this page.</p>
      ) : (
        <SubscriptionForm className={styles.form} reviewAssignment>
          <input type="hidden" name="operation" value="assign" />
          <input type="hidden" name="id" value={organizationId} />
          <input
            type="hidden"
            name="expectedAssignmentId"
            value={latestAssignmentId ?? ""}
          />
          <Select
            id="subscription-plan"
            label="Published plan version"
            name="planVersionId"
            placeholder="Select a plan version"
            options={catalog.versions.map((plan) => ({
              value: plan.id,
              label: `${plan.name} (${plan.slug}) · Version ${plan.version}`,
            }))}
            required
          />
          <fieldset className={styles.schedule}>
            <legend>
              Schedule <span>(Kigali time)</span>
            </legend>
            <div className={styles.fields}>
              <Input
                id="subscription-start"
                label="Starts at"
                name="effectiveAt"
                type="datetime-local"
                hint="Leave blank to start immediately."
              />
              <Input
                id="subscription-end"
                label="Expires at"
                name="expiresAt"
                type="datetime-local"
                hint="Leave blank for no expiry."
              />
            </div>
          </fieldset>
        </SubscriptionForm>
      )}
      {pagination}
    </div>
  );
}
