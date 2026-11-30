"use client";

import { useId, useState, type ReactNode } from "react";
import { Button } from "@/components/shared/button";
import { Dialog } from "@/components/shared/dialog";
import { Form } from "@/components/shared/form";
import { Icon } from "@/components/shared/icon";
import { useToast } from "@/components/shared/toast";
import { saveSubscription } from "@/lib/subscriptions/actions";
import styles from "./subscription-plan-sheet.module.css";

const copy = {
  create: { title: "Create plan", submit: "Create draft" },
  save: { title: "Edit draft", submit: "Save draft" },
  createVersion: { title: "Start a new version", submit: "Create draft" },
} as const;

export function SubscriptionPlanSheet({
  operation,
  className,
  children,
}: {
  operation: keyof typeof copy;
  className?: string;
  children: ReactNode;
}) {
  const formId = useId();
  const toast = useToast();
  const { title, submit } = copy[operation];
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function close() {
    setTrigger(null);
  }

  async function save(data: FormData) {
    setSaving(true);
    setError(null);
    try {
      const result = await saveSubscription(data);
      if (result !== null) {
        setError(result);
        return;
      }
      close();
      toast.success(
        operation === "save" ? "Plan draft saved." : "Plan draft created.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button
        aria-haspopup="dialog"
        icon={<Icon name={operation === "save" ? "edit" : "add"} />}
        variant={operation === "create" ? "primary" : "secondary"}
        size={operation === "create" ? "md" : "sm"}
        onClick={(event) => {
          setError(null);
          setTrigger(event.currentTarget);
        }}
      >
        {title}
      </Button>
      {trigger && (
        <Dialog
          title={title}
          description="Choose the features to include in this plan draft."
          placement="right"
          dismissible={!saving}
          returnFocus={trigger}
          onClose={close}
          footer={
            <>
              <Button variant="secondary" disabled={saving} onClick={close}>
                Cancel
              </Button>
              <Button
                form={formId}
                type="submit"
                pending={saving}
                loadingLabel="Saving plan draft"
              >
                {submit}
              </Button>
            </>
          }
        >
          <Form id={formId} className={className} onSubmitAction={save}>
            {children}
            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
          </Form>
        </Dialog>
      )}
    </>
  );
}
