import { z } from "zod";
export const policy = z
  .strictObject({
    enabled: z.boolean(),
    fullscreen: z.boolean(),
    tab: z.boolean(),
    focus: z.boolean(),
    exit: z.boolean(),
    clipboard: z.enum(["off", "monitor", "restrict"]),
    max: z.int().min(1).max(20),
    auto: z.boolean(),
  })
  .refine(
    (p) => !p.enabled || !p.auto || p.tab || p.exit || p.clipboard !== "off",
    "Choose a counted activity before enabling automatic submission.",
  );
export type Policy = z.infer<typeof policy>;
export const practice: Policy = {
  enabled: false,
  fullscreen: false,
  tab: false,
  focus: false,
  exit: false,
  clipboard: "off",
  max: 3,
  auto: false,
};
export const standard: Policy = {
  ...practice,
  enabled: true,
  tab: true,
  focus: true,
  exit: true,
  clipboard: "monitor",
};
export const strict: Policy = {
  ...standard,
  fullscreen: true,
  clipboard: "restrict",
  auto: true,
};
export const signal = z.strictObject({
  id: z.uuid(),
  kind: z.enum(["tab", "focus", "exit", "copy", "paste", "offline"]),
  position: z.int().min(0).max(49),
  sequence: z.int().nonnegative(),
});
export type Signal = z.infer<typeof signal>;
export type EventKind = Signal["kind"];
export type Trail = {
  accepted: number;
  events: (Signal & { at: number; counted: boolean })[];
  count: number;
  due: number;
  automatic: boolean;
};
export const grace = 10000;
export const labels: Record<EventKind, string> = {
  tab: "Page hidden",
  focus: "Window lost focus",
  exit: "Left fullscreen",
  copy: "Copy action",
  paste: "Paste action",
  offline: "Connection interrupted",
};
export function totals(t?: Trail) {
  const n = (k: EventKind) => t?.events.filter((e) => e.kind === k).length ?? 0;
  return [
    t?.count ?? 0,
    n("tab"),
    n("focus"),
    n("exit"),
    n("copy") + n("paste"),
    n("offline"),
    t?.count ?? 0,
    t?.automatic ? "Integrity limit" : "",
  ];
}
