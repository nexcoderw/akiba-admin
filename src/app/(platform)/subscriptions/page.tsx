import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/loading-state";
import {
  OrganizationSubscriptionDialog,
  OrganizationSubscriptionLoading,
} from "@/components/subscriptions/organization-subscription-dialog";
import { SubscriptionNotice } from "@/components/subscriptions/subscription-notice";
import { SubscriptionTabs } from "@/components/subscriptions/subscription-tabs";
import {
  OrganizationSubscription,
  PlanCatalog,
  PlanForm,
  SubscriptionOrganizations,
  SubscriptionPage,
} from "@/components/subscriptions/subscription-workspace";
import { getSession } from "@/lib/auth/session.server";
import {
  ORGANIZATIONS_READ,
  type SearchParams,
} from "@/lib/organizations/contracts";
import {
  getOrganization,
  listOrganizations,
} from "@/lib/organizations/organizations.server";
import {
  pageNumber,
  SUBSCRIPTIONS_MANAGE,
  SUBSCRIPTIONS_READ,
  uuid,
} from "@/lib/subscriptions/contracts";
import {
  readCatalog,
  readSubscriptionHistory,
} from "@/lib/subscriptions/subscriptions.server";

export const metadata: Metadata = { title: "Subscriptions · Akiba" };
export const instant = false;

const description = "Manage subscription plans and organization assignments.";

async function SubscriptionDetails({
  id,
  base,
  historyPage,
  planPage,
  canManage,
}: {
  id: string;
  base: string;
  historyPage: number;
  planPage: number;
  canManage: boolean;
}) {
  const [organization, history, catalog] = await Promise.all([
    getOrganization(id),
    readSubscriptionHistory(id, historyPage),
    readCatalog(planPage, true),
  ]);
  if (organization.kind !== "success" || !history) {
    return (
      <SubscriptionNotice>
        We couldn’t load this organization’s subscription. Close the dialog and
        try again.
      </SubscriptionNotice>
    );
  }
  return (
    <OrganizationSubscription
      organization={organization.data}
      history={history}
      catalog={catalog}
      canManage={canManage}
      page={historyPage}
      planPage={planPage}
      base={base}
    />
  );
}

async function Workspace({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const [params, session] = await Promise.all([searchParams, getSession()]);
  if (session.kind === "unauthenticated")
    redirect("/login?next=%2Fsubscriptions");
  if (
    session.kind !== "authenticated" ||
    !session.session.permissions.includes(SUBSCRIPTIONS_READ)
  )
    return (
      <SubscriptionPage title="Subscriptions" description={description}>
        <SubscriptionNotice>
          Subscription management is unavailable for this session.
        </SubscriptionNotice>
      </SubscriptionPage>
    );

  const page = pageNumber(params.page);
  const cursor = uuid(params.orgCursor) ? params.orgCursor : undefined;
  const canReadOrganizations =
    session.session.permissions.includes(ORGANIZATIONS_READ);
  const [catalog, organizations] = await Promise.all([
    readCatalog(page),
    canReadOrganizations
      ? listOrganizations({ limit: 20, cursor, previous: [] })
      : null,
  ]);
  const canManage = session.session.permissions.includes(SUBSCRIPTIONS_MANAGE);
  const selected =
    canReadOrganizations &&
    params.tab === "organizations" &&
    uuid(params.organization)
      ? params.organization
      : null;
  const closeParams = new URLSearchParams({
    tab: "organizations",
    page: String(page),
  });
  if (cursor) closeParams.set("orgCursor", cursor);
  const closeHref = `/subscriptions?${closeParams.toString()}`;
  const historyPage = pageNumber(params.history);
  const planPage = pageNumber(params.plans);
  const detailParams = new URLSearchParams(closeParams);
  if (selected) detailParams.set("organization", selected);
  if (planPage > 1) detailParams.set("plans", String(planPage));
  if (historyPage > 1) detailParams.set("history", String(historyPage));
  const organizationName =
    organizations?.kind === "success"
      ? organizations.data.items.find(({ id }) => id === selected)?.name
      : undefined;
  return (
    <SubscriptionPage
      title="Subscriptions"
      description={description}
      actions={
        catalog && canManage ? (
          <PlanForm
            features={catalog.features}
            page={page}
            operation="create"
          />
        ) : undefined
      }
    >
      <OrganizationSubscriptionDialog
        selected={
          selected
            ? {
                id: selected,
                title: organizationName ?? "Organization subscription",
              }
            : null
        }
        closeHref={closeHref}
        details={
          selected ? (
            <Suspense fallback={<OrganizationSubscriptionLoading />}>
              <SubscriptionDetails
                id={selected}
                base={`/subscriptions?${detailParams.toString()}`}
                historyPage={historyPage}
                planPage={planPage}
                canManage={canManage}
              />
            </Suspense>
          ) : null
        }
      >
        <SubscriptionTabs
          plans={
            catalog ? (
              <PlanCatalog
                catalog={catalog}
                page={page}
                canManage={canManage}
              />
            ) : (
              <SubscriptionNotice
                tab={canReadOrganizations ? "plans" : undefined}
              >
                We couldn’t load the plan catalog. Refresh to try again.
              </SubscriptionNotice>
            )
          }
          organizations={
            organizations?.kind === "success" ? (
              <SubscriptionOrganizations
                organizations={organizations.data}
                page={page}
                cursor={cursor}
              />
            ) : canReadOrganizations ? (
              <SubscriptionNotice tab="organizations">
                We couldn’t load the organization list.
              </SubscriptionNotice>
            ) : undefined
          }
        />
      </OrganizationSubscriptionDialog>
    </SubscriptionPage>
  );
}

export default function SubscriptionsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<LoadingState phase="workspace" />}>
      <Workspace searchParams={searchParams} />
    </Suspense>
  );
}
