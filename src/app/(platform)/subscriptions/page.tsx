import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/loading-state";
import { SubscriptionNotice } from "@/components/subscriptions/subscription-notice";
import { SubscriptionTabs } from "@/components/subscriptions/subscription-tabs";
import {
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
import { listOrganizations } from "@/lib/organizations/organizations.server";
import {
  pageNumber,
  SUBSCRIPTIONS_MANAGE,
  SUBSCRIPTIONS_READ,
  uuid,
} from "@/lib/subscriptions/contracts";
import { readCatalog } from "@/lib/subscriptions/subscriptions.server";

export const metadata: Metadata = { title: "Subscriptions · Akiba" };
export const instant = false;

const description = "Manage subscription plans and organization assignments.";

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
      <SubscriptionTabs
        plans={
          catalog ? (
            <PlanCatalog catalog={catalog} page={page} canManage={canManage} />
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
              hasCursor={Boolean(cursor)}
            />
          ) : canReadOrganizations ? (
            <SubscriptionNotice tab="organizations">
              We couldn’t load the organization list.
            </SubscriptionNotice>
          ) : undefined
        }
      />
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
