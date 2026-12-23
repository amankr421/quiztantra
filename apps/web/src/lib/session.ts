import { QueryClient, useQuery } from "@tanstack/react-query";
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
const key = ["session"];
export async function api<T = unknown>(
  path: string,
  body?: unknown,
): Promise<T> {
  const response = await fetch("/api/v1/" + path, {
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
    if (response.status === 401 && path !== "auth/login") await refresh();
    throw Error(json.error || "Unable to complete this request.");
  }
  return json.data;
}
export const useSession = () =>
  useQuery({
    queryKey: key,
    queryFn: () => api<Account | null>("me"),
    refetchOnWindowFocus: "always",
  });
export async function refresh() {
  await client.cancelQueries();
  client.removeQueries({ predicate: (q) => q.queryKey[0] !== "session" });
  const user = await api<Account | null>("me");
  client.setQueryData(key, user);
  return user;
}
export const isAdmin = (u: Account) =>
  ["admin", "super_admin"].includes(u.role);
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
