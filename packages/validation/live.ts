import type { Summary, View, Command } from "./exam";
export type Phase =
  "lobby" | "running" | "paused" | "closing" | "closed" | "cancelled";
export type Settings = {
  pace: "host" | "participant";
  limit: number;
  late: boolean;
  guests: boolean;
};
export type Control =
  | "lock"
  | "unlock"
  | "start"
  | "pause"
  | "resume"
  | "advance"
  | "announce"
  | "remove"
  | "end"
  | "cancel"
  | "release";
export type Action = {
  commandId: string;
  rev: number;
  type: Control;
  target?: string;
  text?: string;
};
export type Request = {
  signal?: import("./integrity").Signal;
  device: string;
  change?: Command;
  commandId?: string;
  control?: Action;
  takeover?: boolean;
};
export type Member = {
  integrity?: import("./integrity").Trail;
  id: string;
  name: string;
  guest: boolean;
  online: boolean;
  answered: number;
  position: number;
  marked: number;
  removed: string;
  submitted: boolean;
  summary?: Summary;
};
export type Snapshot = Settings & {
  integrity?: import("./integrity").Policy;
  id: string;
  title: string;
  instructions: string;
  duration: number;
  timer: number;
  total: number;
  pass: number;
  penalty: number;
  forward: boolean;
  host: boolean;
  code?: string;
  phase: Phase;
  rev: number;
  seq: number;
  locked: boolean;
  started: number;
  deadline: number;
  paused: number;
  cutoff: number;
  position: number;
  itemDue: number;
  announcement: string;
  now: number;
  count: number;
  members?: Member[];
  view?: View;
  current?: View["prompt"];
  withdrawn?: boolean;
  removed?: string;
  published: boolean;
  syncing: boolean;
  manual: boolean;
  other?: boolean;
  error?: string;
  seat?: string;
};
export type Listing = {
  id: string;
  title: string;
  phase: Phase;
  hosting: number;
  created: number;
};
