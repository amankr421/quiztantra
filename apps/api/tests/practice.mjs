import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
export async function practice(api, other, quiz, draft, sql) {
  const settings = {
    title: "Synthetic private test",
    subject: "Synthetic",
    topic: "Math",
    unit: "",
    subtopics: "",
    mode: "Learning",
    minutes: 0,
    instant: true,
    marks: 1,
    penalty: 0.25,
    pass: null,
    forward: false,
    shuffle: false,
    mix: false,
  };
  const source = { kind: "Quiz", id: quiz };
  const start = async (src = source, config = {}) => {
    const id = randomUUID(),
      data = { id, settings: { ...settings, ...config }, source: src };
    await api("practice/start", data);
    await api("practice/start", data);
    return id;
  };
  const id = await start();
  await other("practice/start", { id: randomUUID(), settings, source }, 404);
  await other("practice/" + id, undefined, 404);
  await other("practice/share", { id, enable: true }, 404);
  await api("practice/share", { id, enable: true }, 404);
  const save = (id, rev, x, status) =>
    api(
      "practice/save",
      { id, change: { rev, value: [], marked: false, bookmark: false, ...x } },
      status,
    );
  const ref = "p:" + id + ":0";
  const review = { action: "review", ref, reveal: true };
  await api("learning/card", review, 404);
  let r = await api("practice/" + id);
  assert.equal(r.state.items.length, 2);
  assert.ok(!JSON.stringify(r).includes("answers"));
  r = await save(id, 0, { value: ["1"], bookmark: true, check: true });
  assert.equal(r.feedback.points, -0.25);
  await save(id, 1, { value: ["0"] }, 409);
  await save(id, 0, { value: ["0"], check: true }, 409);
  r = await save(id, 1, { value: ["1"], bookmark: true, pause: true });
  assert.ok(r.state.paused);
  assert.equal(r.prompt, undefined);
  await save(id, 2, { submit: true }, 409);
  await save(id, 2, { resume: true });
  r = await save(id, 3, { value: ["1"], bookmark: true, next: 1 });
  assert.equal(r.feedback, undefined);
  await save(id, 4, { next: 0 });
  r = await save(id, 5, { value: ["1"], bookmark: true, submit: true });
  const history = await api("learning/history");
  const entry = history.rows.find((t) => t.key === "p:" + id);
  assert.equal(entry.items[0].marks, -0.25);
  assert.equal(entry.items[1].outcome, "Unanswered");
  assert.ok(!JSON.stringify(history).includes('"answers"'));
  await other("learning/card", review, 404);
  assert.equal(
    (await api("learning/card", { ...review, reveal: false })).answers,
    undefined,
  );
  assert.deepEqual(
    (await api("learning/card", review)).answers,
    r.review[0].answers,
  );
  const folder = await api("learning/edit", {
    action: "collection",
    name: "Synthetic review",
  });
  await other("learning/edit", { action: "delete", id: folder.id }, 409);
  const note = {
    action: "save",
    version: 0,
    saved: true,
    ref,
    collection: folder.id,
    note: "Synthetic private note",
  };
  await other("learning/card", note, 404);
  await api("learning/card", note);
  await api("learning/card", note, 409);
  const retry = { action: "retry", version: 1, ref, value: ["0"] };
  assert.equal((await api("learning/card", retry)).hit, true);
  await api("learning/card", retry, 409);
  const learner = await api("learning");
  assert.equal(learner.events.length, 1);
  assert.equal(learner.cards[0].stage, 1);
  assert.equal(learner.cards[0].note, note.note);
  assert.equal((await other("learning")).cards.length, 0);
  const goal = {
    action: "goal",
    period: "Daily",
    metric: "Accuracy",
    subject: "",
    target: 80,
    paused: false,
  };
  const created = await api("learning/edit", goal);
  await other("learning/edit", { ...goal, id: created.id }, 409);
  await api("learning/edit", { ...goal, target: 101 }, 400);
  await api(
    "learning/edit",
    { action: "settings", zone: "invalid", personalized: false },
    400,
  );
  assert.equal(r.summary.score, -0.25);
  assert.equal(r.summary.percentage, -12.5);
  assert.equal(r.summary.accuracy, 0);
  assert.equal(r.summary.blank, 1);
  assert.equal(r.summary.bookmarks, 1);
  assert.equal(r.review.length, 2);
  assert.deepEqual((await save(id, 5, { submit: true })).summary, r.summary);
  assert.equal((await api("arena/profile")).xp, 10);
  const link = await api("practice/share", { id, enable: true });
  const shared = await other("practice/public", link);
  assert.equal(shared.score, -0.25);
  assert.deepEqual(Object.keys(shared).sort(), [
    "accuracy",
    "blank",
    "correct",
    "elapsed",
    "incorrect",
    "percentage",
    "score",
    "total",
  ]);
  await api("practice/share", { id, enable: false });
  await other("practice/public", link, 404);
  for (const filter of ["Incorrect", "Skipped", "Bookmarked", "All"]) {
    const repeat = await start({ kind: "Retry", filter, id });
    assert.equal(
      (await api("practice/" + repeat)).state.items.length,
      filter === "All" ? 2 : 1,
    );
  }
  const mocks = await start(
    { kind: "Bank", ids: draft.items.map((i) => i.bank) },
    { mode: "Mock test", forward: true, minutes: 1 },
  );
  await save(mocks, 0, { check: true, value: ["0"] }, 409);
  await save(mocks, 0, { pause: true }, 409);
  r = await save(mocks, 0, { value: ["0"], next: 1 });
  assert.equal(r.feedback, undefined);
  assert.equal(r.settings.instant, false);
  await save(mocks, 1, { next: 0 }, 409);
  const results = await Promise.all(
    [
      save(mocks, 1, { submit: true, value: ["1"] }),
      save(mocks, 1, { submit: true, value: ["1"] }),
    ].map((x) =>
      x.catch((e) => {
        assert.equal(e.actual, 409);
      }),
    ),
  );
  assert.ok(results.some((x) => x?.summary.score === 0.75));
  const manual = await start(
    { kind: "Manual", items: [draft.items[0].doc] },
    { shuffle: true, mix: true, instant: false },
  );
  const a = await api("practice/" + manual);
  assert.deepEqual(
    (await api("practice/" + manual)).state.items,
    a.state.items,
  );
  const val = String(a.prompt.options.indexOf(draft.items[0].doc.answers[0]));
  assert.equal(
    (await save(manual, 0, { value: [val], submit: true })).summary.score,
    1,
  );
  const profile = await api("arena/profile");
  assert.ok(profile.badges.includes("First practice"));
  assert.equal(profile.history.find((x) => x.event === manual).xp, 0);
  assert.equal(await sql("SELECT count(*) n FROM activity").first("n"), 3);
  const ai = await start({
    kind: "AI",
    id: draft.id,
    version: draft.version,
    selected: [0, 1],
  });
  await other(
    "practice/save",
    {
      id: ai,
      change: {
        rev: 0,
        submit: true,
        marked: false,
        value: [],
        bookmark: false,
      },
    },
    404,
  );
  const h = await api("practice");
  assert.equal(h.total, 5);
  assert.equal(h.bookmarks, 1);
  assert.equal(await sql("SELECT count(*) n FROM attempts").first("n"), 0);
  console.log(
    "Private practice isolation, five sources, locks, pause, review, negative score, concurrent submit, retries, sharing and revocation passed",
  );
}
