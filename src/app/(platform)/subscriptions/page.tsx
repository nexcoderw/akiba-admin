import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/loading-state";
import { PageToolbar } from "@/components/shared/page-header";
import {
  PlanCatalog,
  PlanForm,
  SubscriptionNavigation,
  SubscriptionNotice,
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
  const count = catalog?.versions.length ?? 0;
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
      result={typeof params.result === "string" ? params.result : undefined}
    >
      {catalog && (
        <PageToolbar
          summary={
            <p>
              {count} {count === 1 ? "plan version" : "plan versions"} in this
              view
            </p>
          }
          tools={
            organizations?.kind === "success" ? (
              <SubscriptionNavigation />
            ) : undefined
          }
        />
      )}
      {catalog ? (
        <PlanCatalog catalog={catalog} page={page} canManage={canManage} />
      ) : (
        <SubscriptionNotice>
          We couldn’t load the plan catalog. Refresh to try again.
        </SubscriptionNotice>
      )}
      {organizations?.kind === "success" ? (
        <SubscriptionOrganizations
          organizations={organizations.data}
          page={page}
          hasCursor={Boolean(cursor)}
        />
      ) : (
        canReadOrganizations && (
          <SubscriptionNotice>
            We couldn’t load the organization list.
          </SubscriptionNotice>
        )
      )}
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
