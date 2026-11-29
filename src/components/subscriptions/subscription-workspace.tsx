import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/shared/button";
import { Input } from "@/components/shared/input";
import type {
  Catalog,
  History,
  PlanVersion,
} from "@/lib/subscriptions/contracts";
import type {
  Organization,
  OrganizationPage,
} from "@/lib/organizations/contracts";
import { SubscriptionForm } from "./subscription-form";
import styles from "./subscription-workspace.module.css";

export function SubscriptionPage({
  title,
  children,
  result,
}: {
  title: string;
  children: ReactNode;
  result?: string;
}) {
  return (
    <section className={styles.workspace}>
      <header className={styles.intro}>
        <h1>{title}</h1>
      </header>
      {result === "saved" && (
        <p className={styles.notice} role="status">
          Subscription changes saved.
        </p>
      )}
      {children}
    </section>
  );
}

export function SubscriptionNotice({ children }: { children: ReactNode }) {
  return <p className={styles.notice}>{children}</p>;
}

export function SubscriptionNavigation() {
  return (
    <nav className={styles.pagination} aria-label="Subscription settings">
      <a href="#subscription-plans">Plans</a>
      <a href="#subscription-organizations">Organization subscriptions</a>
    </nav>
  );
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

function PlanForm({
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
    <SubscriptionForm className={styles.form}>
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

export function PlanCatalog({
  catalog,
  page,
  canManage,
}: {
  catalog: Catalog;
  page: number;
  canManage: boolean;
}) {
  return (
    <section className={styles.section} aria-labelledby="subscription-plans">
      <h2 id="subscription-plans">Plans</h2>
      <p>Publish a plan version before assigning it to an organization.</p>
      {canManage && (
        <details className={styles.card}>
          <summary>Create a plan</summary>
          <PlanForm
            features={catalog.features}
            page={page}
            operation="create"
          />
        </details>
      )}
      {catalog.versions.length === 0 && <p>No plan versions on this page.</p>}
      {catalog.versions.map((plan) => (
        <article className={styles.card} key={plan.id}>
          <div className={styles.row}>
            <div>
              <h3>{plan.name}</h3>
              <p>
                {plan.slug} · Version {plan.version}
              </p>
            </div>
            <span className={styles.badge}>
              {plan.publishedAt ? "Published" : "Draft"}
            </span>
          </div>
          {plan.description && <p>{plan.description}</p>}
          <p>
            {plan.featureKeys.length
              ? catalog.features
                  .filter(({ key }) => plan.featureKeys.includes(key))
                  .map(({ name }) => name)
                  .join(", ")
              : "No features included"}
          </p>
          {canManage && !plan.publishedAt && (
            <div className={styles.edit}>
              <details>
                <summary>Edit draft</summary>
                <PlanForm
                  features={catalog.features}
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
            </div>
          )}
          {canManage && plan.publishedAt && plan.isLatest && (
            <details>
              <summary>Start a new version</summary>
              <PlanForm
                features={catalog.features}
                plan={plan}
                page={page}
                operation="createVersion"
              />
            </details>
          )}
        </article>
      ))}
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
  return (
    <section
      className={styles.section}
      aria-labelledby="subscription-organizations"
    >
      <h2 id="subscription-organizations">Organization subscriptions</h2>
      {organizations.items.length === 0 && (
        <p>No organizations on this page.</p>
      )}
      <ul className={styles.list}>
        {organizations.items.map((organization) => (
          <li className={styles.card} key={organization.id}>
            <Link
              href={`/subscriptions/organizations/${organization.id}`}
              prefetch={false}
            >
              {organization.name}
            </Link>
            <p>{organization.slug}</p>
          </li>
        ))}
      </ul>
      <nav className={styles.pagination} aria-label="Organization pages">
        {hasCursor && (
          <Link href={`/subscriptions?page=${page}`} prefetch={false}>
            First page
          </Link>
        )}
        {organizations.nextCursor && (
          <Link
            href={`/subscriptions?page=${page}&orgCursor=${organizations.nextCursor}`}
            prefetch={false}
          >
            More organizations
          </Link>
        )}
      </nav>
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
      <Link href="/subscriptions" prefetch={false}>
        Back to subscriptions
      </Link>
      {organization.status !== "ACTIVE" && (
        <SubscriptionNotice>
          Plan features become available when the organization is active.
        </SubscriptionNotice>
      )}
      <section className={styles.section}>
        <h2>Current plan</h2>
        {history.current ? (
          <div className={styles.card}>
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
          <p>No effective subscription.</p>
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
              <SubscriptionForm className={styles.form}>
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
                <div>
                  <Button type="submit">Save assignment</Button>
                </div>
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
        {history.history.length === 0 && <p>No assignments recorded.</p>}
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
