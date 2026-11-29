import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { LoadingState } from "@/components/shared/loading-state";
import {
  OrganizationSubscription,
  SubscriptionNotice,
  SubscriptionPage,
} from "@/components/subscriptions/subscription-workspace";
import { getSession } from "@/lib/auth/session.server";
import type { SearchParams } from "@/lib/organizations/contracts";
import { getOrganization } from "@/lib/organizations/organizations.server";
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

export const metadata: Metadata = {
  title: "Organization subscription · Akiba",
};
export const instant = false;

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

async function Workspace({ params, searchParams }: Props) {
  const [{ id }, query, session] = await Promise.all([
    params,
    searchParams,
    getSession(),
  ]);
  if (!uuid(id)) notFound();
  if (session.kind === "unauthenticated")
    redirect("/login?next=%2Fsubscriptions");
  if (
    session.kind !== "authenticated" ||
    !session.session.permissions.includes(SUBSCRIPTIONS_READ)
  ) {
    return (
      <SubscriptionPage title="Organization subscription">
        <SubscriptionNotice>
          Subscription management is unavailable for this session.
        </SubscriptionNotice>
      </SubscriptionPage>
    );
  }

  const canManage = session.session.permissions.includes(SUBSCRIPTIONS_MANAGE);
  const page = pageNumber(query.page);
  const planPage = pageNumber(query.plans);
  const [organization, history, catalog] = await Promise.all([
    getOrganization(id),
    readSubscriptionHistory(id, page),
    readCatalog(planPage, true),
  ]);
  return (
    <SubscriptionPage
      title={
        organization.kind === "success"
          ? `${organization.data.name} subscription`
          : "Organization subscription"
      }
      result={typeof query.result === "string" ? query.result : undefined}
    >
      {organization.kind === "success" && history ? (
        <OrganizationSubscription
          organization={organization.data}
          history={history}
          catalog={catalog}
          canManage={canManage}
          page={page}
          planPage={planPage}
        />
      ) : (
        <SubscriptionNotice>
          We couldn’t load this organization’s subscription.
        </SubscriptionNotice>
      )}
    </SubscriptionPage>
  );
}

export default function OrganizationSubscriptionPage(props: Props) {
  return (
    <Suspense fallback={<LoadingState phase="workspace" />}>
      <Workspace {...props} />
    </Suspense>
  );
}
