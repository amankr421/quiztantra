import { api } from "@/lib/session";
export * from "../../../../packages/validation/studio";
export const call = <T = unknown>(path: string, data?: unknown) =>
  api<T>("studio/" + path, data);
export type Target = { id: string; version: number };
export const save = (doc: unknown, target?: Target, official = false) =>
  call<Target>(official ? "save?bank=official" : "save", { doc, target });
export const link = (release: string, token = "") =>
  location.origin + "/share/" + release + (token ? "#" + token : "");
export const action = (
  target: Target & { release?: string | null },
  action: string,
) =>
  call<{ release: string; token: string; state: string }>("action", {
    id: target.id,
    version: target.version,
    action,
    expectedRelease: target.release,
  });
