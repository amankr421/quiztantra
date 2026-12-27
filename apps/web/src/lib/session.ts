import { useEffect, useState } from "react";
import { QueryClient, useQuery } from "@tanstack/react-query";
export class RateLimited extends Error {
  constructor(
    readonly until: number,
    message = "This action is temporarily limited.",
    readonly emailOnly = false,
  ) {
    super(message);
  }
}
export function useRetry(problem: unknown) {
  const until = problem instanceof RateLimited ? problem.until : 0;
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (!until) return;
    tick(Date.now());
    const timer = setInterval(() => {
      const t = Date.now();
      tick(t);
      if (t >= until) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [until]);
  const seconds = Math.max(
    0,
    Math.ceil((until - Math.max(now, Date.now())) / 1000),
  );
  return {
    seconds,
    message: until
      ? seconds
        ? (problem as RateLimited).message + " Retry in " + seconds + "s."
        : "Ready to retry."
      : problem instanceof Error
        ? problem.message
        : "",
  };
}
export type Account = {
  id: string;
  email: string;
  name: string;
  role: string;
  theme: "system" | "dark" | "light";
  verified: number;
  enrolled: boolean;
  mfa: boolean;
  permissions: string[];
  csrf: string;
};
export const client = new QueryClient({
  defaultOptions: { queries: { retry: false, staleTime: 30000 } },
});
client.setQueryDefaults(["exam"], { gcTime: 0 });
export class RequestFailure extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
const key = ["session"];
export async function api<T = unknown>(
  path: string,
  body?: unknown,
): Promise<T> {
  const response = await fetch("/api/v1/" + path, {
    keepalive: path === "exams/save" || path.endsWith("/state"),
    method: body === undefined ? "GET" : "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      "X-QuizTantra": "web",
      "X-CSRF": client.getQueryData<Account | null>(key)?.csrf ?? "",
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    body: JSON.stringify(body),
  });
  const json = await response.json().catch(() => {
    throw Error("The account service is unavailable.");
  });
  if (!response.ok) {
    if (response.status === 429) {
      const wait = Number(response.headers.get("Retry-After"));
      throw new RateLimited(
        Date.now() + 1000 * (Number.isFinite(wait) && wait > 0 ? wait : 1),
        json.error || undefined,
        response.headers.get("X-Retry-Scope") === "email",
      );
    }
    // A guest opening a private release is already signed out. Refreshing
    // would evict this active preview query and start the same request again.
    if (
      response.status === 401 &&
      path !== "auth/login" &&
      path !== "me" &&
      client.getQueryData(key)
    )
      await refresh();
    throw new RequestFailure(
      response.status,
      json.error || "Unable to complete this request.",
    );
  }
  return json.data;
}
export const useSession = () =>
  useQuery({
    queryKey: key,
    queryFn: () => api<Account | null>("me"),
    refetchOnWindowFocus: true,
    retryOnMount: false,
  });
let refreshing: Promise<Account | null> | undefined;
export function refresh() {
  return (refreshing ??= refreshSession().finally(() => {
    refreshing = undefined;
  }));
}
async function refreshSession() {
  await client.cancelQueries();
  client.removeQueries({ predicate: (q) => q.queryKey[0] !== "session" });
  return client.fetchQuery({
    queryKey: key,
    queryFn: () => api<Account | null>("me"),
    staleTime: 0,
  });
}
export const isAdmin = (u: Account) =>
  ["moderator", "admin", "super_admin"].includes(u.role);
export function applyTheme(theme: Account["theme"]) {
  try {
    if (theme === "system") localStorage.removeItem("qt-theme");
    else localStorage.setItem("qt-theme", theme);
  } catch {
    /* storage unavailable */
  }
  document.documentElement.dataset.theme =
    theme === "system"
      ? matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light"
      : theme;
  window.dispatchEvent(new Event("qt-theme"));
}
// Capture only on initial navigation and remove the fragment before React Router starts.
let initialSecret = "";
if (
  (location.pathname.startsWith("/share/") ||
    location.pathname === "/practice/shared" ||
    location.pathname === "/join" ||
    ["/verify-email", "/reset-password"].includes(
      location.pathname.replace(/\/+$/, ""),
    )) &&
  location.hash
) {
  initialSecret = location.hash.slice(1);
  history.replaceState(null, "", location.pathname);
}
export function linkSecret() {
  return initialSecret;
}
export function forgetSecret() {
  initialSecret = "";
}
