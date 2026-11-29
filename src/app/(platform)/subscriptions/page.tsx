import { Suspense } from "react";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/loading-state";
import {
  PlanCatalog,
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
      <SubscriptionPage title="Subscriptions">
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
  return (
    <SubscriptionPage
      title="Subscriptions"
      result={typeof params.result === "string" ? params.result : undefined}
    >
      {catalog && organizations?.kind === "success" && (
        <SubscriptionNavigation />
      )}
      {catalog ? (
        <PlanCatalog
          catalog={catalog}
          page={page}
          canManage={session.session.permissions.includes(SUBSCRIPTIONS_MANAGE)}
        />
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
