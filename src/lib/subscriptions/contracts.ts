import { isRecord } from "../auth/contracts";
import { validOrganizationId } from "../organizations/contracts";

export const SUBSCRIPTIONS_READ = "platform.subscriptions.read";
export const SUBSCRIPTIONS_MANAGE = "platform.subscriptions.manage";

export type Feature = { key: string; name: string; description: string };
export type PlanVersion = {
  id: string;
  planId: string;
  slug: string;
  name: string;
  description: string;
  version: number;
  revision: number;
  isLatest: boolean;
  publishedAt: string | null;
  featureKeys: string[];
};
export type Catalog = {
  features: Feature[];
  versions: PlanVersion[];
  hasMore: boolean;
};
export type Assignment = {
  id: string;
  planVersionId: string;
  name: string;
  version: number;
  effectiveAt: string;
  expiresAt: string | null;
  featureKeys: string[];
};
export type History = {
  current: Assignment | null;
  scheduled: Assignment | null;
  latestAssignmentId: string | null;
  history: Assignment[];
  audit: {
    id: string;
    assignmentId: string;
    actorPlatformStaffId: string;
    createdAt: string;
    action: string;
  }[];
  hasMore: boolean;
};

export function pageNumber(value: unknown): number {
  return typeof value === "string" && /^[1-9]\d{0,3}$/u.test(value)
    ? Number(value)
    : 1;
}

export function uuid(value: unknown): value is string {
  return typeof value === "string" && validOrganizationId(value);
}

function text(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length <= max;
}

function integer(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function date(value: unknown): value is string {
  return text(value, 32) && Number.isFinite(Date.parse(value));
}

function keys(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length <= 32 &&
    value.every((key: unknown) => text(key, 96))
  );
}

function feature(value: unknown): value is Feature {
  return (
    isRecord(value) &&
    text(value.key, 96) &&
    text(value.name, 120) &&
    text(value.description, 320)
  );
}

function version(value: unknown): value is PlanVersion {
  return (
    isRecord(value) &&
    uuid(value.id) &&
    uuid(value.planId) &&
    text(value.slug, 63) &&
    text(value.name, 120) &&
    text(value.description, 320) &&
    integer(value.version) &&
    integer(value.revision) &&
    typeof value.isLatest === "boolean" &&
    (value.publishedAt === null || date(value.publishedAt)) &&
    keys(value.featureKeys)
  );
}

function assignment(value: unknown): value is Assignment {
  return (
    isRecord(value) &&
    uuid(value.id) &&
    uuid(value.planVersionId) &&
    text(value.name, 120) &&
    integer(value.version) &&
    date(value.effectiveAt) &&
    (value.expiresAt === null || date(value.expiresAt)) &&
    keys(value.featureKeys)
  );
}

function audit(value: unknown): value is History["audit"][number] {
  return (
    isRecord(value) &&
    uuid(value.id) &&
    uuid(value.assignmentId) &&
    uuid(value.actorPlatformStaffId) &&
    date(value.createdAt) &&
    text(value.action, 32)
  );
}

export function parseCatalog(value: unknown): Catalog | null {
  if (
    !isRecord(value) ||
    typeof value.hasMore !== "boolean" ||
    !Array.isArray(value.features) ||
    value.features.length > 100 ||
    !Array.isArray(value.versions) ||
    value.versions.length > 25 ||
    !value.features.every(feature) ||
    !value.versions.every(version)
  )
    return null;
  return {
    features: value.features,
    versions: value.versions,
    hasMore: value.hasMore,
  };
}

export function parseHistory(value: unknown): History | null {
  if (
    !isRecord(value) ||
    typeof value.hasMore !== "boolean" ||
    !(value.current === null || assignment(value.current)) ||
    !(value.scheduled === null || assignment(value.scheduled)) ||
    !(value.latestAssignmentId === null || uuid(value.latestAssignmentId)) ||
    !Array.isArray(value.history) ||
    value.history.length > 25 ||
    !Array.isArray(value.audit) ||
    value.audit.length > 25 ||
    !value.history.every(assignment) ||
    !value.audit.every(audit)
  )
    return null;
  return {
    current: value.current,
    scheduled: value.scheduled,
    latestAssignmentId: value.latestAssignmentId,
    history: value.history,
    audit: value.audit,
    hasMore: value.hasMore,
  };
}

export type SubscriptionImpact = {
  endsAtExpiry: boolean;
  memberCount: number;
  capabilities: string[];
  teammates: { name: string; capabilityKeys: string[] }[];
  confirmationToken: string | null;
};

function impactMember(
  value: unknown,
): value is SubscriptionImpact["teammates"][number] {
  return isRecord(value) && text(value.name, 160) && keys(value.capabilityKeys);
}

export function parseSubscriptionImpact(
  value: unknown,
): SubscriptionImpact | null {
  if (
    !isRecord(value) ||
    typeof value.endsAtExpiry !== "boolean" ||
    !(value.memberCount === 0 || integer(value.memberCount)) ||
    !keys(value.capabilities) ||
    !Array.isArray(value.teammates) ||
    value.teammates.length > 50 ||
    value.teammates.length !== Math.min(value.memberCount, 50) ||
    !value.teammates.every(impactMember) ||
    !(
      value.confirmationToken === null ||
      (typeof value.confirmationToken === "string" &&
        /^[a-f0-9]{64}$/u.test(value.confirmationToken))
    )
  )
    return null;
  return {
    endsAtExpiry: value.endsAtExpiry,
    memberCount: value.memberCount,
    capabilities: value.capabilities,
    teammates: value.teammates,
    confirmationToken: value.confirmationToken,
  };
}
