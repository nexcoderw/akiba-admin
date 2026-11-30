import { useId } from "react";
import { Checkbox } from "@/components/shared/checkbox";
import type { Feature } from "@/lib/subscriptions/contracts";
import styles from "./subscription-feature-picker.module.css";

export function SubscriptionFeaturePicker({
  features,
  selected = [],
}: {
  features: readonly Feature[];
  selected?: readonly string[];
}) {
  const id = useId();
  const selectedKeys = new Set(selected);

  return (
    <fieldset className={styles.picker}>
      <legend>Included features</legend>
      {features.length === 0 ? (
        <p className={styles.empty}>No features are available to add yet.</p>
      ) : (
        <ul className={styles.options} role="list">
          {features.map(({ key, name, description }, index) => {
            const checkboxId = `${id}-feature-${index}`;
            const descriptionId = `${checkboxId}-description`;

            return (
              <li key={key} className={styles.item}>
                <Checkbox
                  id={checkboxId}
                  label={name}
                  name="features"
                  value={key}
                  compact
                  defaultChecked={selectedKeys.has(key)}
                  aria-describedby={description ? descriptionId : undefined}
                />
                {description && (
                  <span className={styles.description} id={descriptionId}>
                    {description}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </fieldset>
  );
}
