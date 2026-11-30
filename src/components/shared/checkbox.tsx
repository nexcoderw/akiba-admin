"use client";

import { useCallback, type InputHTMLAttributes, type Ref } from "react";
import { descriptionIds, type FieldProps } from "./field";
import styles from "./checkbox.module.css";

export type CheckboxProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "id" | "type" | "children"
> &
  FieldProps & {
    /** Tighter spacing and smaller type, for dense layouts such as tables or filters. */
    compact?: boolean;
    /** Shows the "mixed" state, e.g. a "select all" box when only some items are selected. */
    indeterminate?: boolean;
    ref?: Ref<HTMLInputElement>;
  };

/** Assigns a node to either a callback ref or an object ref. */
function assignRef(
  ref: Ref<HTMLInputElement> | undefined,
  node: HTMLInputElement | null,
) {
  if (typeof ref === "function") {
    ref(node);
  } else if (ref) {
    ref.current = node;
  }
}

export function Checkbox({
  id,
  label,
  hint,
  error,
  className = "",
  compact = false,
  indeterminate = false,
  ref,
  ...props
}: CheckboxProps) {
  // `indeterminate` is a DOM property only (no HTML attribute), so it has to be
  // set imperatively. The callback is recreated when the value changes, which
  // makes React re-run it and keep the DOM in sync.
  const setRefs = useCallback(
    (node: HTMLInputElement | null) => {
      if (node) node.indeterminate = indeterminate;
      assignRef(ref, node);
    },
    [ref, indeterminate],
  );

  return (
    <div className={styles.field} data-compact={compact || undefined}>
      <label className={styles.choice} htmlFor={id}>
        <input
          {...props}
          ref={setRefs}
          id={id}
          type="checkbox"
          aria-invalid={error ? true : props["aria-invalid"]}
          aria-describedby={descriptionIds(
            id,
            hint,
            error,
            props["aria-describedby"],
          )}
          className={`${styles.choiceInput} ${className}`.trim()}
        />
        <span className={styles.labelText}>
          {label}
          {props.required && (
            <span className={styles.required}> (required)</span>
          )}
        </span>
      </label>
      {hint && (
        <p className={styles.choiceHint} id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {error && (
        <p className={styles.error} id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
