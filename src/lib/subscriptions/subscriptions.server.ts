import "server-only";

import { cookies } from "next/headers";
import { boundedJson, getAuthConfig } from "../auth/backend.server";
import { platformCookies } from "../auth/policy";
import { parseCatalog, parseHistory, uuid } from "./contracts";

const root = "/api/v1/platform/subscriptions";

export type SubscriptionRequest =
  | { kind: "catalog"; page: number; published?: boolean }
  | { kind: "history"; id: string; page: number }
  | { kind: "create"; body: object }
  | {
      kind: "createVersion" | "save" | "publish" | "assign" | "impact";
      id: string;
      body: object;
    };

export async function subscriptionRequest(request: SubscriptionRequest) {
  if ("id" in request && !uuid(request.id)) return { status: 400, body: null };

  const config = getAuthConfig();
  const incoming = platformCookies((await cookies()).toString(), config.secure);
  const headers = new Headers({
    Accept: "application/json, application/problem+json",
    Origin: config.adminOrigin,
    Cookie: incoming.header,
  });
  if ("body" in request) {
    if (!incoming.csrf) return { status: 403, body: null };
    headers.set("Content-Type", "application/json");
    headers.set("x-platform-csrf-token", incoming.csrf);
  }

  let path: string;
  switch (request.kind) {
    case "catalog":
      path = `/plans?page=${request.page}${request.published ? "&published=true" : ""}`;
      break;
    case "history":
      path = `/organizations/${request.id}?page=${request.page}`;
      break;
    case "create":
      path = "/plans";
      break;
    case "createVersion":
      path = `/plans/${request.id}/versions`;
      break;
    case "save":
      path = `/versions/${request.id}`;
      break;
    case "publish":
      path = `/versions/${request.id}/publish`;
      break;
    case "impact":
      path = `/organizations/${request.id}/impact`;
      break;
    case "assign":
      path = `/organizations/${request.id}`;
      break;
  }

  const response = await fetch(config.apiOrigin + root + path, {
    method:
      request.kind === "save" ? "PATCH" : "body" in request ? "POST" : "GET",
    headers,
    ...("body" in request ? { body: JSON.stringify(request.body) } : {}),
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(25_000),
  });
  if (!response.ok || response.headers.has("set-cookie")) {
    await response.body?.cancel();
    return { status: response.ok ? 502 : response.status, body: null };
  }
  if ("body" in request && request.kind !== "impact") {
    await response.body?.cancel();
    return { status: response.status, body: null };
  }
  const contentType = response.headers
    .get("content-type")
    ?.split(";")[0]
    .trim();
  if (contentType !== "application/json") {
    await response.body?.cancel();
    return { status: 502, body: null };
  }
  return { status: response.status, body: await boundedJson(response, 131072) };
}

export async function readCatalog(page: number, published = false) {
  try {
    const result = await subscriptionRequest({
      kind: "catalog",
      page,
      published,
    });
    return parseCatalog(result.body);
  } catch {
    return null;
  }
}

export async function readSubscriptionHistory(id: string, page: number) {
  try {
    const result = await subscriptionRequest({ kind: "history", id, page });
    return parseHistory(result.body);
  } catch {
    return null;
  }
}
