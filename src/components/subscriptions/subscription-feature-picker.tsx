import { useId } from "react";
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
            const nameId = `${id}-${index}-name`;
            const descriptionId = `${id}-${index}-description`;

            return (
              <li key={key}>
                <label className={styles.option}>
                  <span className={styles.copy}>
                    <strong id={nameId}>{name}</strong>
                    {description && (
                      <span id={descriptionId}>{description}</span>
                    )}
                  </span>
                  <input
                    className={styles.checkbox}
                    type="checkbox"
                    name="features"
                    value={key}
                    defaultChecked={selectedKeys.has(key)}
                    aria-labelledby={nameId}
                    aria-describedby={description ? descriptionId : undefined}
                  />
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </fieldset>
  );
}
