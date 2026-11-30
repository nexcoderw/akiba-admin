import Link from "next/link";
import type { ReactNode } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { Icon } from "@/components/shared/icon";
import { Input } from "@/components/shared/input";
import { Select } from "@/components/shared/select";
import { OrganizationStatusBadge } from "@/components/organizations/organization-status-badge";
import { PageHeader } from "@/components/shared/page-header";
import type {
  Catalog,
  History,
  PlanVersion,
} from "@/lib/subscriptions/contracts";
import {
  organizationStatusOptions,
  type Organization,
  type OrganizationPage,
} from "@/lib/organizations/contracts";
import { OrganizationSubscriptionCard } from "./organization-subscription-card";
import { SubscriptionResults } from "./subscription-results";
import { SubscriptionFeaturePicker } from "./subscription-feature-picker";
import { SubscriptionNotice } from "./subscription-notice";
import { SubscriptionPlanCard } from "./subscription-plan-card";
import { SubscriptionPlanSheet } from "./subscription-plan-sheet";
import {
  SubscriptionForm,
  SubscriptionPublishButton,
} from "./subscription-form";
import styles from "./subscription-workspace.module.css";

export function SubscriptionPage({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <PageHeader title={title} description={description} actions={actions} />
      {children}
    </>
  );
}

function Pagination({
  page,
  hasMore,
  base,
  param = "page",
  inDialog = false,
}: {
  page: number;
  hasMore: boolean;
  base: string;
  param?: string;
  inDialog?: boolean;
}) {
  if (page === 1 && !hasMore) return null;
  const [pathname, search] = base.split("?");
  function href(target: number) {
    const params = new URLSearchParams(search);
    params.set(param, String(target));
    return `${pathname}?${params.toString()}`;
  }
  return (
    <nav className={styles.pagination} aria-label="Pagination">
      {page > 1 && (
        <Link
          href={href(page - 1)}
          prefetch={false}
          scroll={!inDialog}
          replace={inDialog}
        >
          Previous
        </Link>
      )}
      <span>Page {page}</span>
      {hasMore && page < 9999 && (
        <Link
          href={href(page + 1)}
          prefetch={false}
          scroll={!inDialog}
          replace={inDialog}
        >
          Next
        </Link>
      )}
    </nav>
  );
}

export function PlanForm({
  features,
  plan,
  page,
  operation,
}: {
  features: Catalog["features"];
  plan?: PlanVersion;
  page: number;
  operation: "create" | "createVersion" | "save";
}) {
  const id = `${operation}-${plan?.id ?? "new"}`;
  return (
    <SubscriptionPlanSheet operation={operation} className={styles.form}>
      <input type="hidden" name="operation" value={operation} />
      <input type="hidden" name="page" value={page} />
      {plan && (
        <>
          <input
            type="hidden"
            name="id"
            value={operation === "createVersion" ? plan.planId : plan.id}
          />
          <input
            type="hidden"
            name="revision"
            value={operation === "createVersion" ? plan.version : plan.revision}
          />
        </>
      )}
      <Input
        id={`${id}-name`}
        name="name"
        data-autofocus
        label="Plan name"
        defaultValue={plan?.name}
        placeholder="e.g. Team"
        required
        maxLength={120}
      />
      {operation === "create" && (
        <Input
          id={`${id}-slug`}
          name="slug"
          label="Plan slug"
          placeholder="e.g. team"
          hint="Use lowercase letters, numbers, and hyphens."
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          required
          maxLength={63}
        />
      )}
      <Input
        id={`${id}-description`}
        name="description"
        label="Description"
        defaultValue={plan?.description}
        placeholder="Who is this plan for?"
        maxLength={320}
      />
      <SubscriptionFeaturePicker
        features={features}
        selected={plan?.featureKeys}
      />
    </SubscriptionPlanSheet>
  );
}

function PlanActions({
  plan,
  features,
  page,
}: {
  plan: PlanVersion;
  features: Catalog["features"];
  page: number;
}) {
  if (plan.publishedAt) {
    return (
      <PlanForm
        features={features}
        plan={plan}
        page={page}
        operation="createVersion"
      />
    );
  }

  return (
    <>
      <PlanForm features={features} plan={plan} page={page} operation="save" />
      <SubscriptionForm>
        <input type="hidden" name="operation" value="publish" />
        <input type="hidden" name="page" value={page} />
        <input type="hidden" name="id" value={plan.id} />
        <input type="hidden" name="revision" value={plan.revision} />
        <SubscriptionPublishButton />
      </SubscriptionForm>
    </>
  );
}

const planStatusOptions = [
  { value: "draft", label: "Draft" },
  { value: "published", label: "Published" },
] as const;

type PlanStatus = (typeof planStatusOptions)[number]["value"];

export function PlanCatalog({
  catalog,
  page,
  canManage,
}: {
  catalog: Catalog;
  page: number;
  canManage: boolean;
}) {
  const features = new Map(
    catalog.features.map((feature) => [feature.key, feature]),
  );
  return (
    <section className={styles.section} aria-labelledby="subscription-plans">
      <h2 className="sr-only" id="subscription-plans">
        Plans
      </h2>
      <SubscriptionResults<PlanStatus>
        options={planStatusOptions}
        labels={{ singular: "plan version", plural: "plan versions" }}
        icon="credit-card"
        entries={catalog.versions.map((plan) => ({
          id: plan.id,
          name: plan.name,
          slug: plan.slug,
          status: plan.publishedAt ? "published" : "draft",
          card: (
            <SubscriptionPlanCard
              plan={plan}
              features={features}
              actions={
                canManage && (!plan.publishedAt || plan.isLatest) ? (
                  <PlanActions
                    plan={plan}
                    features={catalog.features}
                    page={page}
                  />
                ) : undefined
              }
            />
          ),
        }))}
        empty={
          <EmptyState
            icon="credit-card"
            title={
              page === 1
                ? "No subscription plans yet"
                : "No plan versions on this page"
            }
            description={
              page > 1
                ? "Go back to browse earlier plan versions."
                : canManage
                  ? "Create a plan, choose its features, then publish it so it can be assigned to an organization."
                  : "Published plans and drafts will appear here when a subscriptions manager creates them."
            }
          />
        }
      />
      <Pagination base="/subscriptions" page={page} hasMore={catalog.hasMore} />
    </section>
  );
}

export function SubscriptionOrganizations({
  organizations,
  page,
  cursor,
}: {
  organizations: OrganizationPage;
  page: number;
  cursor?: string;
}) {
  const base = `/subscriptions?tab=organizations&page=${page}`;
  const current = cursor ? `${base}&orgCursor=${cursor}` : base;
  return (
    <section
      className={styles.section}
      aria-labelledby="subscription-organizations"
    >
      <h2 className="sr-only" id="subscription-organizations">
        Organization subscriptions
      </h2>
      <SubscriptionResults
        options={organizationStatusOptions}
        labels={{ singular: "organization", plural: "organizations" }}
        icon="building"
        entries={organizations.items.map((organization) => ({
          id: organization.id,
          name: organization.name,
          slug: organization.slug,
          status: organization.status,
          card: (
            <OrganizationSubscriptionCard
              organization={{
                id: organization.id,
                name: organization.name,
                slug: organization.slug,
                status: organization.status,
              }}
              href={`${current}&organization=${organization.id}`}
            />
          ),
        }))}
        empty={
          <EmptyState
            title={
              cursor
                ? "No organizations on this page"
                : "No organizations to manage yet"
            }
            description={
              cursor
                ? "Return to the first page to browse organizations."
                : "Organizations appear here after registration."
            }
          >
            {!cursor && (
              <Link href="/organizations" prefetch={false}>
                Go to Organizations
              </Link>
            )}
          </EmptyState>
        }
      />
      {(cursor || organizations.nextCursor) && (
        <nav className={styles.pagination} aria-label="Organization pages">
          {cursor && (
            <Link href={base} prefetch={false}>
              First page
            </Link>
          )}
          {organizations.nextCursor && (
            <Link
              href={`${base}&orgCursor=${organizations.nextCursor}`}
              prefetch={false}
            >
              More organizations
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}

const dateFormatter = new Intl.DateTimeFormat("en-RW", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Kigali",
});

function date(value: string) {
  return dateFormatter.format(new Date(value));
}

export function OrganizationSubscription({
  organization,
  history,
  catalog,
  canManage,
  page,
  planPage,
  base,
}: {
  organization: Organization;
  history: History;
  catalog: Catalog | null;
  canManage: boolean;
  page: number;
  planPage: number;
  base: string;
}) {
  const featureNames = new Map(
    catalog?.features.map(({ key, name }) => [key, name]),
  );
  const assignable =
    organization.status === "PENDING" || organization.status === "ACTIVE";
  const canAssign = canManage && assignable && !history.scheduled;
  return (
    <div className={styles.section}>
      {organization.status !== "ACTIVE" && (
        <SubscriptionNotice tone="warning">
          Plan features become available when the organization is active.
        </SubscriptionNotice>
      )}
      <section className={styles.current}>
        <div className={styles.summaryHead}>
          <div className={styles.summaryLabel}>
            <span className={styles.summaryIcon}>
              <Icon name="credit-card" size={21} />
            </span>
            <h3>Current plan</h3>
          </div>
          <OrganizationStatusBadge status={organization.status} />
        </div>
        {history.current ? (
          <>
            <div className={styles.planIdentity}>
              <h4>{history.current.name}</h4>
              <span>Version {history.current.version}</span>
            </div>
            <dl className={styles.dates}>
              <div>
                <dt>Effective (Kigali)</dt>
                <dd>
                  <time dateTime={history.current.effectiveAt}>
                    {date(history.current.effectiveAt)}
                  </time>
                </dd>
              </div>
              <div>
                <dt>Expires (Kigali)</dt>
                <dd>
                  {history.current.expiresAt ? (
                    <time dateTime={history.current.expiresAt}>
                      {date(history.current.expiresAt)}
                    </time>
                  ) : (
                    "No expiry"
                  )}
                </dd>
              </div>
            </dl>
            {history.current.featureKeys.length ? (
              <ul
                className={styles.entitlements}
                role="list"
                aria-label="Included features"
              >
                {history.current.featureKeys.map((key) => (
                  <li key={key}>{featureNames.get(key) ?? key}</li>
                ))}
              </ul>
            ) : (
              <p>No features included.</p>
            )}
          </>
        ) : (
          <p className={styles.noPlan}>No active subscription</p>
        )}
        {history.scheduled && (
          <div className={styles.scheduled}>
            <strong>Scheduled plan</strong>
            <p>
              {history.scheduled.name} · Version {history.scheduled.version}
            </p>
            <time dateTime={history.scheduled.effectiveAt}>
              {date(history.scheduled.effectiveAt)} Kigali time
            </time>
          </div>
        )}
      </section>
      {canAssign && !catalog && (
        <SubscriptionNotice>
          We couldn’t load the published plan versions. Refresh to try again.
        </SubscriptionNotice>
      )}
      {canAssign && catalog && (
        <section className={styles.card}>
          <h3>Assign a plan</h3>
          {catalog.versions.length ? (
            <SubscriptionForm className={styles.form} reviewAssignment>
              <input type="hidden" name="operation" value="assign" />
              <input type="hidden" name="id" value={organization.id} />
              <input
                type="hidden"
                name="expectedAssignmentId"
                value={history.latestAssignmentId ?? ""}
              />
              <Select
                id="subscription-plan"
                label="Published plan version"
                name="planVersionId"
                placeholder="Select a plan version"
                options={catalog.versions.map((plan) => ({
                  value: plan.id,
                  label: `${plan.name} (${plan.slug}) · Version ${plan.version}`,
                }))}
                required
              />
              <div className={styles.fields}>
                <Input
                  id="subscription-start"
                  label="Starts at"
                  name="effectiveAt"
                  type="datetime-local"
                  hint="Kigali time. Leave blank to start immediately."
                />
                <Input
                  id="subscription-end"
                  label="Expires at"
                  name="expiresAt"
                  type="datetime-local"
                  hint="Kigali time. Leave blank for no expiry."
                />
              </div>
            </SubscriptionForm>
          ) : (
            <p>There are no published plan versions on this page.</p>
          )}
          <Pagination
            base={base}
            param="plans"
            inDialog
            page={planPage}
            hasMore={catalog.hasMore}
          />
        </section>
      )}
      <section className={styles.section}>
        <h3>Assignment history</h3>
        {history.history.length === 0 ? (
          <EmptyState
            icon="audit"
            title="No assignments recorded"
            description="Plan assignments will appear here with their effective dates."
          />
        ) : (
          <ul className={styles.timeline} role="list">
            {history.history.map((assignment) => {
              const event = history.audit.find(
                ({ assignmentId }) => assignmentId === assignment.id,
              );
              return (
                <li className={styles.event} key={assignment.id}>
                  <h4>
                    {assignment.name} · Version {assignment.version}
                  </h4>
                  <p>
                    Effective {date(assignment.effectiveAt)}
                    {assignment.expiresAt &&
                      ` · Expires ${date(assignment.expiresAt)}`}
                  </p>
                  {event && (
                    <p className={styles.audit}>
                      Assigned {date(event.createdAt)} by platform staff{" "}
                      {event.actorPlatformStaffId}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <Pagination
          base={base}
          param="history"
          page={page}
          hasMore={history.hasMore}
          inDialog
        />
      </section>
    </div>
  );
}
