import { setup, origin } from "./harness.mjs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const { sql, mail, mf } = await setup();
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
function client() {
  const device = randomUUID(),
    cookies = {};
  let csrf = "";
  const headers = () => ({
    Origin: origin,
    "X-QuizTantra": "web",
    "Content-Type": "application/json",
    "X-CSRF": csrf,
    cookie: Object.entries(cookies)
      .map(([k, v]) => k + "=" + v)
      .join("; "),
  });
  async function call(path, input, status = 200) {
    const res = await mf.dispatchFetch(origin + "/api/v1/" + path, {
      method: input ? "POST" : "GET",
      headers: headers(),
      body: JSON.stringify(input),
    });
    const raw = res.headers.get("set-cookie");
    if (raw) {
      const [key, value] = raw.split(";")[0].split("=");
      cookies[key] = value;
    }
    const json = await res.json();
    assert.equal(
      res.status,
      status,
      path.split("/").at(-1) + " " + (json.error || ""),
    );
    if (path === "me") csrf = json.data.csrf;
    return json.data;
  }
  return { device, call, headers };
}
const host = client(),
  group = Array.from({ length: 26 }, client);
const q = {
  category: 5,
  difficulty: "Easy",
  image: "",
  alt: "",
  type: "single",
  title: "Choose two",
  marks: 1,
  math: "",
  code: "",
  source: "",
  tags: "",
  explanation: "STAFF ONLY",
  answers: ["2"],
  options: ["1", "2"],
};
const settings = {
  category: 5,
  difficulty: "Easy",
  image: "",
  alt: "",
  description: "",
  instructions: "Choose carefully",
  title: "Live fixture",
  duration: 5,
  timer: 0,
  pass: 1,
  penalty: 0.25,
  attempts: 2,
  shuffle: false,
  mix: false,
  forward: false,
  feedback: "manual",
  opens: 0,
  closes: 0,
  participants: "",
  access: "unlisted",
};
const time = async (fn) => {
  const t = performance.now();
  await fn();
  return Math.round(performance.now() - t);
};
const measure = async (label, fn) => {
  const a = (
    await Promise.all(group.slice(0, 25).map((c, i) => time(() => fn(c, i))))
  ).sort((a, b) => a - b);
  console.log(label, "p50", a[12], "p95", a[23], "max", a[24], "ms");
};
try {
  const email = "room@example.test",
    password = randomUUID();
  await host.call(
    "auth/register",
    { email, password, name: "Test author", confirm: password, accepted: true },
    202,
  );
  await host.call("auth/verify", {
    password,
    token: await mail(email, "verify-email"),
  });
  await host.call("auth/login", { email, password });
  const who = await host.call("me");
  const participant = group[18],
    address = "synthetic-live@example.test",
    secret = randomUUID() + "!2";
  await participant.call(
    "auth/register",
    {
      email: address,
      password: secret,
      name: "Synthetic learner",
      confirm: secret,
      accepted: true,
    },
    202,
  );
  await participant.call("auth/verify", {
    password: secret,
    token: await mail(address, "verify-email"),
  });
  await participant.call("auth/login", { email: address, password: secret });
  await participant.call("me");
  const items = [];
  for (const title of ["First", "Second"])
    items.push({
      ...(await host.call("studio/save", { doc: { ...q, title } })),
      marks: 1,
    });
  const work = await host.call("studio/save", { doc: { ...settings, items } });
  let { release } = await host.call("studio/action", {
    ...work,
    action: "publish",
  });
  const create = async (pace, late = false) =>
    (
      await host.call("rooms/create", {
        release,
        device: host.device,
        pace,
        guests: true,
        late,
        limit: 25,
        password: "",
      })
    ).id;
  let room = await create("participant");
  const state = (c, extra = {}, status) =>
    c.call("rooms/" + room + "/state", { device: c.device, ...extra }, status);
  const ctrl = (type, rev, rest = {}) => ({
    control: { commandId: randomUUID(), type, rev, ...rest },
  });
  let h = await state(host);
  const join = (c, i, status) =>
    c.call(
      "rooms/join",
      { code: h.code, device: c.device, password: "", name: "Student " + i },
      status,
    );
  await measure("25 simultaneous joins", join);
  await join(group[25], 26, 409);
  assert.equal((await state(host)).members.length, 25);
  const p = group[0];
  const socket = async (client, status = 101) => {
    const response = await mf.dispatchFetch(
      origin + "/api/v1/rooms/" + room + "/socket",
      { headers: { ...client.headers(), Upgrade: "websocket" } },
    );
    assert.equal(response.status, status);
    if (response.webSocket) response.webSocket.accept();
    return response.webSocket;
  };
  const sockets = [];
  await measure("25 simultaneous socket upgrades", async (c, i) => {
    await c.call("rooms/" + room + "/ticket", { device: c.device });
    sockets[i] = await socket(c);
  });
  const ws = sockets[0];
  await socket(p, 403);
  const frames = [];
  ws.addEventListener("message", (e) => frames.push(e.data));
  await state(p, ctrl("start", 0), 403);
  const start = ctrl("start", 0);
  h = await state(host, start);
  assert.equal(h.rev, 1);
  assert.equal((await state(host, start)).rev, 1);
  await state(host, ctrl("pause", 0), 409);
  await state(
    host,
    ctrl("end", 1, { commandId: start.control.commandId }),
    409,
  );
  const answer = {
    commandId: randomUUID(),
    change: { rev: 0, marked: true, value: ["1"] },
  };
  await measure("25 simultaneous saves", async (c) => {
    const v = await state(c, answer);
    assert.equal(v.view.state.rev, 1);
    assert.equal(v.view.state.deadline, h.deadline);
    assert.ok(
      !v.members && !v.code && !JSON.stringify(v).includes("STAFF ONLY"),
    );
  });
  assert.equal((await state(p, answer)).view.state.rev, 1);
  assert.ok((await state(p, { device: randomUUID() })).other);
  h = await state(host, ctrl("pause", 1));
  assert.ok((await state(p, { ...answer, commandId: randomUUID() })).error);
  await delay(250);
  h = await state(host, ctrl("resume", 2));
  assert.ok(h.deadline - h.started >= 300250);
  assert.ok(!JSON.stringify(h).includes("value"));
  assert.ok(frames.length && frames.every((x) => x === "refresh"));
  await sql(
    "CREATE TRIGGER block_results BEFORE UPDATE OF summary ON live_seats BEGIN SELECT RAISE(ABORT,'synthetic outage'); END",
  ).run();
  await measure("25 simultaneous submissions", async (c) => {
    const v = await state(c, {
      commandId: randomUUID(),
      change: { ...answer.change, rev: 1, submit: true },
    });
    assert.ok(v.view.state.finished);
  });
  h = await state(host, ctrl("end", 3));
  await delay(700);
  assert.equal((await state(host)).phase, "closing");
  await sql("DROP TRIGGER block_results").run();
  for (let j = 0; j < 30; j++) {
    await delay(250);
    h = await state(host);
    if (h.phase === "closed") break;
  }
  assert.equal(h.phase, "closed");
  assert.equal(h.members.filter((m) => m.summary?.score === 1).length, 25);
  assert.ok(!(await state(p)).view.summary);
  const card = { action: "review", ref: "l:" + room + ":0", reveal: true };
  await participant.call("learning/card", card, 404);
  await state(host, ctrl("release", h.rev));
  await delay(600);
  assert.equal((await state(p)).view.summary.score, 1);
  assert.equal(
    (await participant.call("learning/history")).rows[0].kind,
    "Live",
  );
  assert.ok((await participant.call("learning/card", card)).answers.length);
  await host.call("learning/card", card, 404);
  for (const s of sockets) s.close();
  assert.equal(
    await sql(
      "SELECT count(*) FROM live_seats WHERE summary IS NOT NULL",
    ).first("count(*)"),
    25,
  );
  room = await create("host", true);
  h = await state(host);
  await join(p, 1);
  await state(host, ctrl("lock", 0));
  await join(group[1], 2, 409);
  await state(host, ctrl("unlock", 1));
  h = await state(host, ctrl("start", 2));
  await join(group[1], 2);
  assert.equal((await state(group[1])).view.state.deadline, h.deadline);
  assert.ok(
    (
      await state(p, {
        commandId: randomUUID(),
        change: { rev: 0, value: [], marked: false, next: 1 },
      })
    ).error,
  );
  h = await state(host, ctrl("advance", 3));
  assert.equal((await state(p)).view.prompt.title, "Second");
  h = await state(
    host,
    ctrl("remove", 4, { text: "Fixture", target: (await state(p)).seat }),
  );
  assert.ok(!(await state(p)).view);
  await state(host, ctrl("end", 5));
  await delay(550);
  const timed = await host.call("studio/save", {
    doc: { ...settings, items, timer: 1, feedback: "submission" },
    target: work,
  });
  release = (await host.call("studio/action", { ...timed, action: "publish" }))
    .release;
  room = await create("host");
  h = await state(host);
  await join(p, 1);
  const originalDevice = p.device;
  const second = randomUUID();
  await state(p, { device: second, takeover: true });
  assert.ok((await state(p)).other);
  await state(p, { device: originalDevice, takeover: true });
  const timedStart = await state(host, ctrl("start", 0));
  await delay(2900);
  assert.equal(
    await sql("SELECT phase FROM live_rooms WHERE id=?", room).first("phase"),
    "closed",
  );
  const late = await state(p, {
    commandId: randomUUID(),
    change: { rev: 0, value: ["1"], marked: false, submit: true },
  });
  assert.equal(late.view.state.finished, timedStart.started + 2000);
  assert.equal(late.view.summary.blank, 2);
  room = await create("participant");
  await state(host, ctrl("cancel", 0));
  assert.equal((await state(host)).phase, "cancelled");
  await delay(600);
  const integrity = {
    enabled: true,
    fullscreen: false,
    tab: true,
    focus: true,
    exit: true,
    clipboard: "monitor",
    max: 1,
    auto: true,
  };
  const protectedQuiz = await host.call("studio/save", {
    doc: { ...settings, items, integrity },
    target: timed,
  });
  release = (
    await host.call("studio/action", { ...protectedQuiz, action: "publish" })
  ).release;
  room = await create("participant");
  h = await state(host);
  assert.equal((await join(p, 1)).challenge, room);
  assert.equal((await state(host)).members.length, 0);
  await p.call("rooms/join", {
    code: h.code,
    device: p.device,
    password: "",
    name: "Student",
    accepted: room,
  });
  await state(host, ctrl("start", 0));
  await host.call("studio/save", {
    target: protectedQuiz,
    doc: { ...settings, items },
  });
  const saved = await state(p, {
    commandId: randomUUID(),
    change: { rev: 0, value: ["1"], marked: false },
  });
  const signal = { kind: "tab", id: randomUUID(), sequence: 0, position: 0 };
  await state(p, { signal: { ...signal, count: 20 } }, 400);
  await state(host, { signal }, 403);
  await state(group[1], { signal }, 404);
  const [one, two] = await Promise.all([
    state(p, { signal }),
    state(p, { signal }),
  ]);
  assert.equal(one.integrity.count, 1);
  assert.deepEqual(one.integrity, two.integrity);
  assert.equal((await state(host)).members[0].integrity.count, 1);
  await delay(11000);
  const held = (await state(p)).view;
  assert.ok(held.automatic && !held.summary && !held.state.integrity);
  await state(host, ctrl("end", 1));
  await delay(650);
  const path = "rooms/" + room + "/review";
  await p.call(path, { id: saved.seat, reason: "Interruption" }, 404);
  const closed = await state(host);
  assert.equal(closed.phase, "closed");
  await state(host, ctrl("release", closed.rev));
  await delay(650);
  const released = (await state(p)).view;
  assert.equal(released.summary.score, 1);
  assert.equal(released.state.integrity.events.length, 1);
  await p.call(path, { id: saved.seat, reason: "Interruption" });
  await p.call(path, { id: saved.seat, decision: "Dismissed" }, 403);
  await host.call(path, { id: saved.seat, decision: "Dismissed" });
  console.log(
    "Pinned integrity, guest acknowledgement, concurrent replay, automatic sealing, delayed release and appeal passed",
  );
  await sql("UPDATE users SET status='suspended' WHERE id=?", who.id).run();
  await state(host, {}, 404);
  console.log(
    "Replay, stale controls, live recovery, projection retry, late joins, removal and suspension passed",
  );
} finally {
  await mf.dispose();
}
