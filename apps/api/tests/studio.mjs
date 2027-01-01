import { operations } from "./operations.mjs";
import { exams } from "./exams.mjs";
import { setup, origin } from "./harness.mjs";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
const { mf, sql, mail } = await setup();
function client() {
  let cookie = "",
    csrf = "";
  return async (path, input, status = 200) => {
    const answer = await mf.dispatchFetch(
      origin +
        "/api/v1/" +
        (/^(official|admin|rooms|arena|community|ai)\//.test(path) ||
        path.startsWith("official?") ||
        path.startsWith("learning/") ||
        path.startsWith("practice/") ||
        path.startsWith("exams/") ||
        path.startsWith("auth/") ||
        path === "me"
          ? path
          : "studio/" + path),
      {
        headers: {
          cookie,
          Origin: origin,
          "X-QuizTantra": "web",
          "Content-Type": "application/json",
          "X-CSRF": csrf,
        },
        method: input ? "POST" : "GET",
        body: JSON.stringify(input),
      },
    );
    const json = await answer.json();
    if (status === 429) {
      const seconds = Number(answer.headers.get("Retry-After"));
      assert.ok(
        seconds > 0 && seconds <= 12,
        "Retry-After reflects actual time remaining",
      );
    }
    assert.equal(
      answer.status,
      status,
      path + " " + answer.status + " " + (json.error || ""),
    );
    if (answer.headers.has("set-cookie"))
      cookie = answer.headers.get("set-cookie").split(";")[0];
    if (path === "me") csrf = json.data.csrf;
    return json.data;
  };
}
async function account(email, admin = false) {
  const c = client(),
    password = randomUUID();
  await c(
    "auth/register",
    { email, password, confirm: password, accepted: true, name: "Test Author" },
    202,
  );
  await c("auth/verify", {
    password,
    token: await mail(email, "verify-email"),
  });
  const id = await sql("SELECT id FROM users WHERE email=?", email).first("id");
  if (admin) {
    await sql(
      "INSERT INTO passkeys VALUES(?,?,?,0)",
      id,
      randomUUID(),
      "00",
    ).run();
    await sql(
      "INSERT INTO staff_factors(user_id,secret,last_step,recovery) VALUES(?,'fixture',0,'[]')",
      id,
    ).run();
    await sql(
      "UPDATE user_roles SET role=? WHERE user_id=?",
      admin === true ? "admin" : admin,
      id,
    ).run();
  }
  await c("auth/login", { email, password });
  if (admin) {
    await c("catalog?review=1", undefined, 403);
    await sql(
      "UPDATE sessions SET strong_at=unixepoch(),mfa=1 WHERE user_id=?",
      id,
    ).run();
  }
  await c("me");
  return { c, id, password };
}
const q = {
  category: 5,
  difficulty: "Easy",
  type: "single",
  title: "Sum of 3 and 4?",
  options: ["7", "8"],
  answers: ["7"],
  marks: 1,
  explanation: "PRIVATE SOLUTION",
  code: "",
  math: "",
  image: "",
  alt: "",
  tags: "sums",
  source: "private source",
};
const quiz = {
  title: "Addition",
  description: "",
  instructions: "",
  difficulty: "Easy",
  image: "",
  alt: "",
  category: 5,
  access: "private",
  participants: "",
  timer: 30,
  duration: 15,
  pass: 1,
  penalty: 0.25,
  attempts: 2,
  shuffle: true,
  mix: true,
  forward: true,
  feedback: "manual",
  opens: 0,
  closes: 0,
};
try {
  const guest = client(),
    { c: a } = await account("author@example.test"),
    { c: b, id } = await account("reader@example.test"),
    { c: m } = await account("reviewer@example.test", true);
  await guest("works", undefined, 401);
  await b("catalog?review=1", undefined, 403);
  await a("save", { doc: { ...q, answers: ["5"] } }, 400);
  const item = await a("save", { doc: q });
  await a("save", { doc: { ...q, title: " SUM  of 3 and 4? " } }, 409);
  await b("works/" + item.id, undefined, 404);
  await b("works/" + item.id + "/1", undefined, 404);
  await b("save", { target: item, doc: q }, 409);
  await b("action", { ...item, action: "delete" }, 404);
  assert.equal((await a("works?q=sums&category=5&type=single")).rows.length, 1);
  const rows = Array.from({ length: 11 }, (_, i) => ({
    ...q,
    title: "Practice " + i,
  }));
  const check = await a("import", {
    rows: [q, rows[0], rows[0]],
    confirm: false,
  });
  assert.deepEqual(check.issues.map(Boolean), [true, false, true]);
  await a("import", { rows: [...rows, q], confirm: true }, 400);
  assert.equal((await a("works")).rows.length, 1);
  await a("import", { rows, confirm: true });
  assert.equal((await a("works?page=2")).rows.length, 2);
  const doc = { ...quiz, items: [{ ...item, marks: 2 }] };
  await b("save", { doc }, 400);
  let draft = await a("save", { doc });
  const management = "works?kind=quiz&manage=1&";
  const totals = management + "summary=1";
  assert.deepEqual(await a(totals), { total: 1, published: 0, drafts: 1 });
  assert.deepEqual(await b(totals), { total: 0, published: 0, drafts: 0 });
  assert.equal((await a(management + "status=Drafts")).rows[0].id, draft.id);
  await b("works/" + draft.id, undefined, 404);
  await a("save", { target: draft, doc: { ...doc, duration: -1 } }, 400);
  const publish = async () => a("action", { ...draft, action: "publish" });
  const change = async (patch) => {
    Object.assign(doc, patch);
    draft = await a("save", { target: draft, doc });
  };
  let released = await publish();
  assert.deepEqual(await a(totals), { total: 1, published: 1, drafts: 0 });
  assert.equal((await a(management + "status=Published")).rows[0].id, draft.id);
  assert.equal((await a(management + "status=Drafts")).rows.length, 0);
  await a(
    "action",
    { ...draft, action: "publish", expectedRelease: null },
    409,
  );
  const open = () => ({ release: released.release, token: released.token });
  await b("open", open(), 404);
  await guest("open", open(), 401);
  await change({ participants: id });
  released = await publish();
  const safe = await b("open", open());
  assert.ok(
    !/answers|explanation|PRIVATE|source|participants|digest/.test(
      JSON.stringify(safe),
    ),
  );
  assert.equal(safe.questions[0].marks, 2);
  const next = await a("save", {
    target: item,
    doc: { ...q, title: "Revised sum" },
  });
  await a("save", { target: item, doc: q }, 409);
  assert.equal((await a("works/" + item.id + "/1")).title, q.title);
  assert.deepEqual((await b("open", open())).questions, [{ marks: 2 }]);
  const pinned = await b("exams/start", { ...open(), ordinal: 1 });
  assert.equal(pinned.prompt.title, q.title);
  await b("exams/save", {
    attempt: pinned.state.id,
    change: { rev: 0, marked: false, value: [], submit: true },
  });
  await change({ access: "unlisted" });
  released = await publish();
  await guest("open", { release: released.release }, 404);
  await b("exams/start", { release: released.release, ordinal: 1 }, 404);
  const unlisted = await b("exams/start", { ...open(), ordinal: 1 });
  assert.equal(unlisted.prompt.title, q.title);
  await guest("open", open());
  await m("review/" + released.release, undefined, 404);
  await sql(
    "UPDATE releases SET created=unixepoch()-2592001 WHERE id=?",
    released.release,
  ).run();
  await guest("open", open(), 404);
  released = await publish();
  await guest("open", open());
  await a("action", { ...draft, action: "withdraw" });
  await guest("open", open(), 404);
  await change({
    access: "public",
    opens: Math.floor(Date.now() / 1000) + 86400,
  });
  released = await publish();
  const review = (decision) => ({
    decision,
    release: released.release,
    reason: "Reviewed for accuracy",
    confirm: true,
  });
  await a("review", review("approve"), 403);
  await m("review", review("approve"));
  await guest("open", open(), 404);
  await b("exams/start", { ...open(), ordinal: 1 }, 404);
  await change({ opens: 0 });
  released = await publish();
  assert.equal((await guest("catalog")).rows.length, 0);
  await guest("open", open(), 404);
  await m("review", { ...review("approve"), official: true });
  const published = await b("exams/start", { ...open(), ordinal: 1 });
  assert.equal(published.prompt.title, q.title);
  await guest("open", open());
  await b("bookmark", { release: released.release, saved: true });
  assert.equal((await b("catalog?collection=Saved")).rows.length, 1);
  assert.equal((await a("catalog?collection=Saved")).rows.length, 0);
  assert.equal(
    (await guest("catalog?collection=Official&category=5&level=Easy")).rows
      .length,
    1,
  );
  assert.equal((await guest("catalog?collection=Community")).rows.length, 0);
  assert.equal((await guest("catalog?kind=quiz")).rows.length, 1);
  await b("report", { ...open(), item: 0, reason: "Recheck wording" });
  assert.equal((await m("catalog?review=1&state=reported")).rows.length, 1);
  assert.equal((await m("review/" + released.release)).reports.length, 1);
  await m("review", review("return"));
  await b("exams/attempt/" + published.state.id, undefined, 404);
  await guest("open", open(), 404);
  assert.equal((await b("catalog?collection=Saved")).rows.length, 0);
  const standalone = await a("action", { ...next, action: "publish" });
  await m("review", { ...review("approve"), release: standalone.release });
  const preview = await guest("open", { release: standalone.release });
  assert.equal(preview.questions[0].title, "Revised sum");
  assert.ok(!Object.hasOwn(preview.questions[0], "answers"));
  assert.equal((await m("catalog?review=1&state=reported")).rows.length, 0);
  await m("term", {
    parent: 5,
    name: "Measurement",
    retired: false,
    confirm: true,
  });
  assert.ok((await m("terms")).some((t) => t.name === "Measurement"));
  assert.ok(await sql("SELECT id FROM audit WHERE action='taxonomy'").first());
  for (const action of ["archive", "restore", "delete"])
    await a("action", { ...next, action });
  await guest("open", { release: standalone.release }, 404);
  await a("works/" + item.id, undefined, 404);
  assert.equal((await a("works/" + draft.id)).questions.length, 1);
  await exams({ a, b, guest, id, q, quiz, item, sql });
  await operations({ a, b, m, guest, id, q, quiz, sql, account });
  // Isolated fixture: fill the preview counter, not the publication budget.
  await sql("DELETE FROM limits").run();
  await guest("open", open(), 404);
  await sql("UPDATE limits SET hits=300,until=unixepoch()+12").run();
  await guest("open", open(), 429);
  await change({
    items: [
      { id: (await a("works?q=Practice")).rows[0].id, version: 1, marks: 2 },
    ],
    access: "private",
  });
  released = await publish();
  await a("action", { ...draft, action: "withdraw" });
  console.log(
    "Studio migration, import, pagination, access, releases, answer exclusion, review, reports, taxonomy and history passed",
  );
} finally {
  await mf.dispose();
}
