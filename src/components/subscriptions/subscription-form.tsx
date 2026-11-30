"use client";

import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/shared/button";
import { IconButton } from "@/components/shared/icon-button";
import { Form, useSubmissionPending } from "@/components/shared/form";
import { useToast } from "@/components/shared/toast";
import {
  previewSubscriptionImpact,
  saveSubscription,
} from "@/lib/subscriptions/actions";
import type { SubscriptionImpact } from "@/lib/subscriptions/contracts";
import styles from "./subscription-form.module.css";

const capabilityLabels: Record<string, string> = {
  "organization.dashboard.read": "View the dashboard",
  "organization.members.read": "View teammates",
  "organization.members.manage": "Manage memberships",
  "organization.roles.read": "View roles",
  "organization.roles.create": "Create custom roles",
  "organization.roles.update": "Edit or disable roles",
  "organization.roles.assign": "Assign or remove roles",
};

function labels(keys: string[]) {
  return keys.map((key) => capabilityLabels[key] ?? key).join(", ");
}

function Impact({ impact }: { impact: SubscriptionImpact }) {
  return (
    <section className={styles.impact} aria-live="polite">
      <h4>Assignment impact</h4>
      {impact.confirmationToken ? (
        <>
          <p>
            Custom role grants pause{" "}
            {impact.endsAtExpiry
              ? "when this assignment expires"
              : "when this assignment starts"}
            . The built-in Owner keeps access.
          </p>
          <p>Affected teammates at the time of review: {impact.memberCount}</p>
          {impact.capabilities.length > 0 && (
            <p>Capabilities affected: {labels(impact.capabilities)}</p>
          )}
          {impact.teammates.length > 0 && (
            <ul>
              {impact.teammates.map((member, index) => (
                <li key={index}>
                  <strong>{member.name}</strong> ·{" "}
                  {labels(member.capabilityKeys)}
                </li>
              ))}
            </ul>
          )}
          {impact.memberCount > impact.teammates.length && (
            <p>
              Showing {impact.teammates.length} of {impact.memberCount} affected
              teammates.
            </p>
          )}
        </>
      ) : (
        <p>This assignment does not remove Roles &amp; Permissions access.</p>
      )}
    </section>
  );
}

export function SubscriptionForm({
  className,
  children,
  reviewAssignment = false,
}: {
  className?: string;
  children: ReactNode;
  reviewAssignment?: boolean;
}) {
  const toast = useToast();
  const [impact, setImpact] = useState<SubscriptionImpact | null>(null);
  const revision = useRef(0);

  function clearImpact() {
    revision.current++;
    setImpact(null);
  }

  async function submit(data: FormData) {
    const checked = revision.current;
    if (reviewAssignment && !impact) {
      const result = await previewSubscriptionImpact(data);
      if (checked !== revision.current) return;
      if ("error" in result) {
        toast.error(result.error);
      } else {
        setImpact(result.impact);
        if (result.impact.confirmationToken) {
          toast.warning(
            "Review the affected teammate access before confirming.",
          );
        }
      }
      return;
    }
    if (impact?.confirmationToken)
      data.set("confirmationToken", impact.confirmationToken);
    const result = await saveSubscription(data);
    if (result !== null) {
      toast.error(result);
    } else {
      toast.success(reviewAssignment ? "Plan assigned." : "Plan published.");
    }
    if (reviewAssignment) clearImpact();
  }

  return (
    <Form
      className={className}
      onSubmitAction={submit}
      onChange={reviewAssignment ? clearImpact : undefined}
    >
      {children}
      {impact && <Impact impact={impact} />}
      {reviewAssignment && (
        <div>
          <Button type="submit">
            {impact ? "Confirm assignment" : "Review assignment"}
          </Button>
        </div>
      )}
    </Form>
  );
}

export function SubscriptionPublishButton() {
  const pending = useSubmissionPending();

  return (
    <IconButton
      type="submit"
      icon={pending ? "refresh" : "check"}
      label={pending ? "Publishing plan" : "Publish saved draft"}
      variant="outline"
      aria-busy={pending}
      disabled={pending}
    />
  );
}
