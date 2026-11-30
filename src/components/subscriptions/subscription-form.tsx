"use client";

import { useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/shared/button";
import { Dialog } from "@/components/shared/dialog";
import { Form } from "@/components/shared/form";
import { Icon } from "@/components/shared/icon";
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
  createPlan = false,
  reviewAssignment = false,
}: {
  className?: string;
  children: ReactNode;
  createPlan?: boolean;
  reviewAssignment?: boolean;
}) {
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);
  const [impact, setImpact] = useState<SubscriptionImpact | null>(null);
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const [saving, setSaving] = useState(false);
  const revision = useRef(0);

  function clearImpact() {
    revision.current++;
    setImpact(null);
  }

  async function submit(data: FormData) {
    setError(null);
    const checked = revision.current;
    if (reviewAssignment && !impact) {
      const result = await previewSubscriptionImpact(data);
      if (checked !== revision.current) return;
      if ("error" in result) setError(result.error);
      else setImpact(result.impact);
      return;
    }
    if (impact?.confirmationToken)
      data.set("confirmationToken", impact.confirmationToken);
    if (createPlan) setSaving(true);
    try {
      const result = await saveSubscription(data);
      setError(result);
      if (createPlan && result === null) {
        setTrigger(null);
        toast.success("Plan draft created.");
      }
      if (reviewAssignment) clearImpact();
    } finally {
      if (createPlan) setSaving(false);
    }
  }

  const form = (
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
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </Form>
  );
  if (!createPlan) return form;

  return (
    <>
      <Button
        aria-haspopup="dialog"
        icon={<Icon name="add" />}
        onClick={(event) => {
          setError(null);
          setTrigger(event.currentTarget);
        }}
      >
        Create plan
      </Button>
      {trigger && (
        <Dialog
          title="Create plan"
          description="Choose the features to include in the plan draft."
          dismissible={!saving}
          returnFocus={trigger}
          onClose={() => setTrigger(null)}
        >
          {form}
        </Dialog>
      )}
    </>
  );
}
