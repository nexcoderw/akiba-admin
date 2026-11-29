"use client";

import { useState, type ReactNode } from "react";
import { Form } from "@/components/shared/form";
import { saveSubscription } from "@/lib/subscriptions/actions";
import styles from "./subscription-form.module.css";

export function SubscriptionForm({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const [error, setError] = useState<string | null>(null);

  async function submit(data: FormData) {
    setError(null);
    const result = await saveSubscription(data);
    setError(result);
  }

  return (
    <Form className={className} onSubmitAction={submit}>
      {children}
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </Form>
  );
}
