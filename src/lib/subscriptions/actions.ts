"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuthConfig } from "../auth/backend.server";
import { browserOriginAllowed } from "../auth/policy";
import { getSession } from "../auth/session.server";
import {
  pageNumber,
  parseSubscriptionImpact,
  SUBSCRIPTIONS_MANAGE,
  uuid,
  type SubscriptionImpact,
} from "./contracts";
import {
  subscriptionRequest,
  type SubscriptionRequest,
} from "./subscriptions.server";

type Mutation = Extract<SubscriptionRequest, { body: object }>;

function input(form: FormData, field: string, max: number): string | null {
  const value = form.get(field);
  return typeof value === "string" && value.length <= max ? value.trim() : null;
}

function revision(form: FormData): number | null {
  const value = input(form, "revision", 10);
  if (!value || !/^[1-9]\d{0,9}$/u.test(value)) return null;
  const parsed = Number(value);
  return parsed <= 2_147_483_646 ? parsed : null;
}

function instant(form: FormData, field: string): string | undefined | null {
  const value = input(form, field, 16);
  if (value === "") return undefined;
  if (!value || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/u.test(value)) return null;
  // The form schedules in Kigali time (UTC+02:00).
  const time = new Date(`${value}:00+02:00`);
  if (!Number.isFinite(time.getTime())) return null;
  const local = new Date(time.getTime() + 7_200_000).toISOString().slice(0, 16);
  return local === value ? time.toISOString() : null;
}

function command(form: FormData): Mutation | null {
  const kind = form.get("operation");
  const id = form.get("id");
  if (kind === "assign") {
    const planVersionId = form.get("planVersionId");
    const expected = form.get("expectedAssignmentId");
    const effectiveAt = instant(form, "effectiveAt");
    const expiresAt = instant(form, "expiresAt");
    const confirmation = form.get("confirmationToken");
    const confirmationToken =
      typeof confirmation === "string" && /^[a-f0-9]{64}$/u.test(confirmation)
        ? confirmation
        : undefined;
    if (
      !uuid(id) ||
      !uuid(planVersionId) ||
      !(expected === "" || uuid(expected)) ||
      effectiveAt === null ||
      expiresAt === null
    )
      return null;
    return {
      kind,
      id,
      body: {
        planVersionId,
        expectedAssignmentId: expected || null,
        effectiveAt,
        expiresAt,
        confirmationToken,
      },
    };
  }

  const expected = revision(form);
  if (kind === "publish") {
    return uuid(id) && expected
      ? { kind, id, body: { expectedRevision: expected } }
      : null;
  }

  const name = input(form, "name", 120);
  const description = input(form, "description", 320);
  const featureKeys = form.getAll("features");
  if (
    !name ||
    description === null ||
    featureKeys.length > 32 ||
    !featureKeys.every(
      (key) => typeof key === "string" && /^[a-z][a-z0-9_.]{2,95}$/u.test(key),
    ) ||
    new Set(featureKeys).size !== featureKeys.length
  )
    return null;
  const draft = { name, description, featureKeys };

  if (kind === "create") {
    const slug = input(form, "slug", 63);
    return slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(slug)
      ? { kind, body: { ...draft, slug } }
      : null;
  }
  if (!uuid(id) || !expected) return null;
  if (kind === "save")
    return { kind, id, body: { ...draft, expectedRevision: expected } };
  if (kind === "createVersion")
    return { kind, id, body: { ...draft, expectedVersion: expected } };
  return null;
}

export async function saveSubscription(form: FormData): Promise<string | null> {
  const id = form.get("id");
  const assignment = form.get("operation") === "assign" && uuid(id);
  const destination = assignment
    ? `/subscriptions/organizations/${id}`
    : "/subscriptions";
  const query = new URLSearchParams();
  const page = pageNumber(form.get("page"));
  if (page > 1) query.set("page", String(page));
  const mutation = command(form);
  let status = 400;
  if (mutation) {
    try {
      const permission = await mutationAccess();
      status =
        permission === 200
          ? (await subscriptionRequest(mutation)).status
          : permission;
    } catch {
      status = 503;
    }
  }
  if (status === 401) redirect("/login?expired=1&next=%2Fsubscriptions");
  if (status === 200 || status === 201) {
    revalidatePath("/subscriptions");
    if (
      mutation?.kind === "create" ||
      mutation?.kind === "save" ||
      mutation?.kind === "createVersion"
    ) {
      return null;
    }
    if (assignment) revalidatePath(destination);
    query.set("result", "saved");
    redirect(`${destination}?${query.toString()}`);
  }

  switch (status) {
    case 400:
      return "Check the plan details and effective dates, then try again.";
    case 403:
      return "You do not have permission to make this change.";
    case 409:
      return "The plan, schedule, or teammate access has changed. Refresh and review the impact again.";
    default:
      return "We could not confirm the change. Review the current records before trying again.";
  }
}

async function mutationAccess(): Promise<number> {
  const config = getAuthConfig();
  if (
    !browserOriginAllowed(
      new Headers(await headers()),
      config.adminOrigin,
      true,
    )
  )
    return 403;
  const session = await getSession();
  if (session.kind === "unauthenticated") return 401;
  if (session.kind === "unavailable") return 503;
  return session.kind === "authenticated" &&
    session.session.permissions.includes(SUBSCRIPTIONS_MANAGE)
    ? 200
    : 403;
}

export async function previewSubscriptionImpact(
  form: FormData,
): Promise<{ impact: SubscriptionImpact } | { error: string }> {
  const mutation = command(form);
  if (!mutation || mutation.kind !== "assign")
    return { error: "Check the plan and dates before reviewing the impact." };
  try {
    if ((await mutationAccess()) !== 200)
      return { error: "You do not have access to review this assignment." };
    const response = await subscriptionRequest({ ...mutation, kind: "impact" });
    if (response.status === 409)
      return {
        error: "The subscription or schedule changed. Refresh and try again.",
      };
    if (response.status === 400)
      return {
        error: "Check the effective and expiry dates before trying again.",
      };
    const impact =
      response.status === 200 ? parseSubscriptionImpact(response.body) : null;
    if (impact) return { impact };
  } catch {
    // Report only the safe error below.
  }
  return { error: "We couldn’t confirm the assignment impact. Try again." };
}
