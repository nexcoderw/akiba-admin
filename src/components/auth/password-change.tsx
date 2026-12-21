"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/shared/button";
import { Dialog } from "@/components/shared/dialog";
import { Icon } from "@/components/shared/icon";
import { IconButton } from "@/components/shared/icon-button";
import { Input } from "@/components/shared/input";
import { OtpInput } from "@/components/shared/otp-input";
import { useToast } from "@/components/shared/toast";
import { AuthRequestError, changePlatformPassword } from "@/lib/auth/browser";
import {
  PASSWORD_CHANGE_MAXIMUM_INPUT,
  PASSWORD_CHANGE_MINIMUM,
  passwordChangeErrors,
  safeProblem,
  type PasswordChangeBody,
} from "@/lib/auth/contracts";
import styles from "./password-change.module.css";

type PasswordFieldName = Exclude<keyof PasswordChangeBody, "totpCode">;

function PasswordField({
  id,
  name,
  label,
  error,
  first,
  describedBy,
}: {
  id: string;
  name: PasswordFieldName;
  label: string;
  error?: string;
  first?: boolean;
  describedBy?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      id={id}
      name={name}
      label={label}
      type={visible ? "text" : "password"}
      autoComplete={first ? "current-password" : "new-password"}
      autoCapitalize="none"
      spellCheck={false}
      required
      maxLength={PASSWORD_CHANGE_MAXIMUM_INPUT}
      error={error}
      aria-describedby={describedBy}
      data-autofocus={first ? "" : undefined}
      trailingAction={
        <IconButton
          icon={visible ? "eye-off" : "eye"}
          label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          aria-controls={id}
          onClick={() => setVisible(!visible)}
        />
      }
    />
  );
}

export function PasswordChange() {
  const id = useId();
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const [pending, setPending] = useState(false);
  const [code, setCode] = useState("");
  const [errors, setErrors] = useState<ReturnType<typeof passwordChangeErrors>>(
    {},
  );
  const request = useRef<AbortController | null>(null);
  const toast = useToast();

  useEffect(() => () => request.current?.abort(), []);

  function close() {
    setCode("");
    setErrors({});
    setTrigger(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const body: PasswordChangeBody = {
      currentPassword: String(data.get("currentPassword") ?? ""),
      newPassword: String(data.get("newPassword") ?? ""),
      confirmPassword: String(data.get("confirmPassword") ?? ""),
      totpCode: code,
    };
    const nextErrors = passwordChangeErrors(body);
    setErrors(nextErrors);
    const firstError = Object.keys(nextErrors)[0];
    if (firstError) {
      const field = form.elements.namedItem(firstError);
      if (field instanceof HTMLInputElement) field.focus();
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    try {
      await changePlatformPassword(body, controller.signal);
      form.reset();
      close();
      window.location.replace("/login?passwordChanged=1");
    } catch (error: unknown) {
      if (controller.signal.aborted) return;
      form.reset();
      setCode("");
      const problem =
        error instanceof AuthRequestError
          ? error.problem
          : safeProblem(0, null, "changePassword");
      if (problem.status === 401) {
        close();
        window.dispatchEvent(new Event("akiba:session-expired"));
      } else {
        toast.error(problem.message);
        if (problem.status === 0 || problem.status >= 500) close();
      }
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return (
    <>
      <section className={styles.card} aria-labelledby={`${id}-heading`}>
        <span className={styles.badge} aria-hidden="true">
          <Icon name="lock" size={21} />
        </span>
        <div className={styles.copy}>
          <h2 id={`${id}-heading`}>Account password</h2>
          <p>
            Use your current password and an authenticator code to update it.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={<Icon name="key" />}
          onClick={(event) => setTrigger(event.currentTarget)}
        >
          Change password
        </Button>
      </section>

      {trigger && (
        <Dialog
          title="Change password"
          description="You’ll be signed out on all devices after the change."
          returnFocus={trigger}
          dismissible={!pending}
          onClose={close}
          footer={
            <>
              <Button
                variant="secondary"
                icon={<Icon name="close" />}
                disabled={pending}
                onClick={close}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form={`${id}-form`}
                icon={<Icon name="check" />}
                pending={pending}
                loadingLabel="Changing password…"
              >
                Change password
              </Button>
            </>
          }
        >
          <form
            id={`${id}-form`}
            method="post"
            action="/api/auth/password/change"
            noValidate
            aria-busy={pending}
            onSubmit={submit}
          >
            <fieldset className={styles.fields} disabled={pending}>
              <PasswordField
                id={`${id}-current`}
                name="currentPassword"
                label="Current password"
                error={errors.currentPassword}
                first
              />
              <div className={styles.passwordPair}>
                <PasswordField
                  id={`${id}-new`}
                  name="newPassword"
                  label="New password"
                  error={errors.newPassword}
                  describedBy={`${id}-password-hint`}
                />
                <PasswordField
                  id={`${id}-confirm`}
                  name="confirmPassword"
                  label="Confirm password"
                  error={errors.confirmPassword}
                />
              </div>
              <p id={`${id}-password-hint`} className={styles.hint}>
                Use at least {PASSWORD_CHANGE_MINIMUM} characters.
              </p>
              <div className={styles.verification}>
                <OtpInput
                  id={`${id}-code`}
                  name="totpCode"
                  label="Authenticator code"
                  hint="Enter a fresh six-digit code from your authenticator app."
                  value={code}
                  onValueChange={setCode}
                  error={errors.totpCode}
                  autoSubmit={false}
                  required
                />
              </div>
            </fieldset>
          </form>
        </Dialog>
      )}
    </>
  );
}
