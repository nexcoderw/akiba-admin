import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/shared/button";
import { EmptyState } from "@/components/shared/empty-state";
import { Icon } from "@/components/shared/icon";
import { Input } from "@/components/shared/input";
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
import { SubscriptionPlanCard } from "./subscription-plan-card";
import { SubscriptionForm } from "./subscription-form";
import styles from "./subscription-workspace.module.css";

export function SubscriptionPage({
  title,
  description,
  actions,
  children,
  result,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  result?: string;
}) {
  return (
    <>
      <PageHeader title={title} description={description} actions={actions} />
      {result === "saved" && (
        <p className={styles.notice} role="status">
          Subscription changes saved.
        </p>
      )}
      {children}
    </>
  );
}

export function SubscriptionNotice({ children }: { children: ReactNode }) {
  return <p className={styles.notice}>{children}</p>;
}

function Pagination({
  page,
  hasMore,
  base,
  param = "page",
}: {
  page: number;
  hasMore: boolean;
  base: string;
  param?: string;
}) {
  if (page === 1 && !hasMore) return null;
  return (
    <nav className={styles.pagination} aria-label="Pagination">
      {page > 1 && (
        <Link href={`${base}?${param}=${page - 1}`} prefetch={false}>
          Previous
        </Link>
      )}
      <span>Page {page}</span>
      {hasMore && page < 9999 && (
        <Link href={`${base}?${param}=${page + 1}`} prefetch={false}>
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
    <SubscriptionForm
      className={styles.form}
      createPlan={operation === "create"}
    >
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
        data-autofocus={operation === "create" ? "" : undefined}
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
      <fieldset className={styles.features}>
        <legend>Included features</legend>
        {features.map((feature) => (
          <label key={feature.key}>
            <input
              type="checkbox"
              name="features"
              value={feature.key}
              defaultChecked={plan?.featureKeys.includes(feature.key)}
            />
            <span>
              <strong>{feature.name}</strong>
              <small>{feature.description}</small>
            </span>
          </label>
        ))}
      </fieldset>
      <div>
        <Button type="submit">
          {operation === "save" ? "Save draft" : "Create draft"}
        </Button>
      </div>
    </SubscriptionForm>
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
      <details>
        <summary>Start a new version</summary>
        <PlanForm
          features={features}
          plan={plan}
          page={page}
          operation="createVersion"
        />
      </details>
    );
  }

  return (
    <>
      <details>
        <summary>Edit draft</summary>
        <PlanForm
          features={features}
          plan={plan}
          page={page}
          operation="save"
        />
      </details>
      <SubscriptionForm>
        <input type="hidden" name="operation" value="publish" />
        <input type="hidden" name="page" value={page} />
        <input type="hidden" name="id" value={plan.id} />
        <input type="hidden" name="revision" value={plan.revision} />
        <Button type="submit" variant="secondary" size="sm">
          Publish saved draft
        </Button>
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
    catalog.features.map(({ key, name }) => [key, name]),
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
  hasCursor,
}: {
  organizations: OrganizationPage;
  page: number;
  hasCursor: boolean;
}) {
  const base = `/subscriptions?tab=organizations&page=${page}`;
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
          card: <OrganizationSubscriptionCard organization={organization} />,
        }))}
        empty={
          <EmptyState
            title={
              hasCursor
                ? "No organizations on this page"
                : "No organizations to manage yet"
            }
            description={
              hasCursor
                ? "Return to the first page to browse organizations."
                : "Organizations appear here after registration."
            }
          >
            {!hasCursor && (
              <Link href="/organizations" prefetch={false}>
                Go to Organizations
              </Link>
            )}
          </EmptyState>
        }
      />
      {(hasCursor || organizations.nextCursor) && (
        <nav className={styles.pagination} aria-label="Organization pages">
          {hasCursor && (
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
}: {
  organization: Organization;
  history: History;
  catalog: Catalog | null;
  canManage: boolean;
  page: number;
  planPage: number;
}) {
  const base = `/subscriptions/organizations/${organization.id}`;
  const featureNames = new Map(
    catalog?.features.map(({ key, name }) => [key, name]),
  );
  const assignable =
    organization.status === "PENDING" || organization.status === "ACTIVE";
  return (
    <>
      <Link
        className={styles.back}
        href="/subscriptions?tab=organizations"
        prefetch={false}
      >
        <Icon name="arrow-left" size={18} /> Back to organization subscriptions
      </Link>
      {organization.status !== "ACTIVE" && (
        <SubscriptionNotice>
          Plan features become available when the organization is active.
        </SubscriptionNotice>
      )}
      <section className={styles.section}>
        <h2>Current plan</h2>
        {history.current ? (
          <div className={styles.current}>
            <h3>
              {history.current.name} · Version {history.current.version}
            </h3>
            <p>
              Effective {date(history.current.effectiveAt)} ·{" "}
              {history.current.expiresAt
                ? `Expires ${date(history.current.expiresAt)}`
                : "No expiry"}
            </p>
            <p>
              {history.current.featureKeys
                .map((key) => featureNames.get(key) ?? key)
                .join(", ") || "No features included"}
            </p>
          </div>
        ) : (
          <EmptyState
            icon="credit-card"
            title="No active subscription"
            description="The current plan will appear here once an assignment takes effect."
          />
        )}
        {history.scheduled && (
          <p className={styles.notice}>
            {history.scheduled.name} (version {history.scheduled.version}) is
            scheduled for {date(history.scheduled.effectiveAt)}.
          </p>
        )}
        {canManage && assignable && !history.scheduled && !catalog && (
          <SubscriptionNotice>
            We couldn’t load the published plan versions. Refresh to try again.
          </SubscriptionNotice>
        )}
        {canManage && assignable && !history.scheduled && catalog && (
          <div className={styles.card}>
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
                <label className={styles.select}>
                  Published plan version
                  <select name="planVersionId" required defaultValue="">
                    <option value="" disabled>
                      Select a plan version
                    </option>
                    {catalog.versions.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name} ({plan.slug}) · Version {plan.version}
                      </option>
                    ))}
                  </select>
                </label>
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
              </SubscriptionForm>
            ) : (
              <p>There are no published plan versions on this page.</p>
            )}
            <Pagination
              base={base}
              param="plans"
              page={planPage}
              hasMore={catalog.hasMore}
            />
          </div>
        )}
      </section>
      <section className={styles.section}>
        <h2>Assignment history</h2>
        {history.history.length === 0 && (
          <EmptyState
            icon="audit"
            title="No assignments recorded"
            description="Plan assignments will appear here with their effective dates."
          />
        )}
        <ul className={styles.list}>
          {history.history.map((assignment) => {
            const event = history.audit.find(
              ({ assignmentId }) => assignmentId === assignment.id,
            );
            return (
              <li className={styles.card} key={assignment.id}>
                <h3>
                  {assignment.name} · Version {assignment.version}
                </h3>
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
        <Pagination base={base} page={page} hasMore={history.hasMore} />
      </section>
    </>
  );
}
