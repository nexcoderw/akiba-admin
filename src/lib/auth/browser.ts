import {
  parseChallenge,
  parseEmailCodeDelivery,
  parseVerification,
  safeProblem,
  sessionResult,
  needsCsrf,
  verificationBody,
  type AuthOperation,
  type MfaMethod,
  type PasswordChangeBody,
  type SafeProblem,
} from "./contracts";
import { cookieNames } from "./policy";

export class AuthRequestError extends Error {
  readonly problem: SafeProblem;
  constructor(problem: SafeProblem) {
    super(problem.message);
    this.name = "AuthRequestError";
    this.problem = problem;
  }
}

function csrfToken() {
  const name = cookieNames(window.location.protocol === "https:").csrf;
  const matches = document.cookie
    .split(";")
    .map((part) => part.trim())
    .filter((part) => part.startsWith(name + "="));
  if (matches.length !== 1) return null;
  const value = matches[0].slice(name.length + 1);
  return /^[A-Za-z0-9_-]{32,256}$/u.test(value) ? value : null;
}

const paths: Record<AuthOperation, string> = {
  login: "/api/auth/login",
  sendEmailCode: "/api/auth/mfa/email",
  verify: "/api/auth/verify",
  session: "/api/auth/session",
  logout: "/api/auth/logout",
  changePassword: "/api/auth/password/change",
  enrollmentExchange: "/api/auth/enrollment/exchange",
  enrollmentStatus: "/api/auth/enrollment/status",
  enrollmentPassword: "/api/auth/enrollment/password",
  enrollmentSetup: "/api/auth/enrollment/setup",
  enrollmentComplete: "/api/auth/enrollment/complete",
  enrollmentCancel: "/api/auth/enrollment/cancel",
};

export async function authRequest(
  operation: AuthOperation,
  body?: unknown,
  signal?: AbortSignal,
  recordActivity = false,
) {
  const headers = new Headers({
    Accept: "application/json, application/problem+json",
  });
  if (operation === "session" && recordActivity)
    headers.set("x-akiba-session-activity", "1");
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (needsCsrf(operation)) {
    const csrf = csrfToken();
    if (!csrf) {
      if (operation === "changePassword")
        throw new AuthRequestError(
          safeProblem(403, { code: "PLATFORM_CSRF_REJECTED" }, operation),
        );
      throw new AuthRequestError(
        operation !== "logout"
          ? safeProblem(401, { code: "AUTH_MFA_INVALID" }, operation)
          : {
              status: 403,
              code: "ACCESS_DENIED",
              message:
                "Sign-out couldn't be confirmed. Reload the page and try again.",
            },
      );
    }
    headers.set("x-platform-csrf-token", csrf);
  }
  let response: Response;
  const timeout = AbortSignal.timeout(
    process.env.NODE_ENV === "development" && operation === "login"
      ? 125_000
      : 30_000,
  );
  try {
    response = await fetch(paths[operation], {
      method: operation === "session" ? "GET" : "POST",
      credentials: "include",
      cache: "no-store",
      redirect: "error",
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });
  } catch {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    if (operation === "changePassword")
      throw new AuthRequestError(
        safeProblem(0, { code: "NETWORK_UNAVAILABLE" }, operation),
      );
    throw new AuthRequestError({
      status: 0,
      code: "NETWORK_UNAVAILABLE",
      message:
        "We couldn't reach the service. Check your connection and try again.",
    });
  }
  const type = response.headers.get("content-type")?.split(";")[0].trim();
  let data: unknown = null;
  if (response.status !== 204) {
    try {
      if (type !== "application/json" && type !== "application/problem+json")
        throw new Error("Unexpected response.");
      const text = await response.text();
      if (text.length > 32768) throw new Error("Unexpected response.");
      data = JSON.parse(text);
    } catch {
      throw new AuthRequestError(safeProblem(502, null, operation));
    }
  }
  if (!response.ok) {
    if (response.status === 401 && operation === "session" && !signal?.aborted)
      window.dispatchEvent(new Event("akiba:session-expired"));
    throw new AuthRequestError(safeProblem(response.status, data, operation));
  }
  return { status: response.status, data };
}

export async function readSession(
  signal?: AbortSignal,
  recordActivity = false,
) {
  try {
    const response = await authRequest(
      "session",
      undefined,
      signal,
      recordActivity,
    );
    return sessionResult(response.status, response.data);
  } catch (error: unknown) {
    if (signal?.aborted) throw error;
    if (error instanceof AuthRequestError)
      return sessionResult(error.problem.status, error.problem);
    return sessionResult(503, null);
  }
}

export async function startLogin(email: string, password: string) {
  const { data } = await authRequest("login", { email, password });
  const result = parseChallenge(data);
  if (!result) throw new AuthRequestError(safeProblem(502, null, "login"));
  return result;
}

export async function requestEmailCode() {
  const { data } = await authRequest("sendEmailCode");
  const result = parseEmailCodeDelivery(data);
  if (!result)
    throw new AuthRequestError(safeProblem(502, null, "sendEmailCode"));
  return result;
}

export async function verifyMfa(method: MfaMethod, code: string) {
  const { data } = await authRequest("verify", verificationBody(method, code));
  const result = parseVerification(data, method);
  if (!result) throw new AuthRequestError(safeProblem(502, null, "verify"));
  return result;
}

function notifyOtherTabsOfSignOut() {
  const channel =
    typeof BroadcastChannel !== "undefined"
      ? new BroadcastChannel("akiba-platform-session")
      : null;
  channel?.postMessage("signed-out");
  channel?.close();
}

export async function endSession() {
  await authRequest("logout");
  notifyOtherTabsOfSignOut();
}

export async function changePlatformPassword(
  body: PasswordChangeBody,
  signal: AbortSignal,
) {
  const { status } = await authRequest("changePassword", body, signal);
  if (status !== 204)
    throw new AuthRequestError(safeProblem(502, null, "changePassword"));
  notifyOtherTabsOfSignOut();
}
