import assert from "node:assert/strict";
export async function exams({ a, b, guest, id, q, quiz, sql }) {
  const item = await a("save", { doc: { ...q, title: "Exam sum" } });
  const extra = [];
  for (const [type, options, answers] of [
    ["multiple", ["a", "b", "c"], ["a", "b"]],
    ["number", [], ["1.5"]],
    ["short", [], ["North", "N"]],
    ["boolean", ["True", "False"], ["True"]],
  ]) {
    extra.push(
      await a("save", { doc: { ...q, title: type, type, options, answers } }),
    );
  }
  const doc = {
    ...quiz,
    title: "Exam fixture",
    timer: 0,
    forward: false,
    participants: id,
    attempts: 3,
    feedback: "submission",
    items: [item, ...extra].map((i) => ({ ...i, marks: 1 })),
  };
  let draft = await a("save", { doc });
  const publish = async (patch) => {
    Object.assign(doc, patch);
    draft = await a("save", { doc, target: draft });
    return (await a("action", { ...draft, action: "publish" })).release;
  };
  let release = await publish({});
  const start = (ordinal = 1, status) =>
    b("exams/start", { release, ordinal }, status);
  await guest("exams/start", { release, ordinal: 1 }, 401);
  const [first, twin] = await Promise.all([start(), start()]);
  assert.equal(first.state.id, twin.state.id);
  const read = (v, c = b, status) =>
    c("exams/attempt/" + v.state.id, undefined, status);
  await read(first, a, 404);
  await b("exams/history?work=" + draft.id, undefined, 404);
  assert.deepEqual((await read(first)).state, first.state);
  const save = (v, patch, status) =>
    b(
      "exams/save",
      {
        attempt: v.state.id,
        change: { rev: v.state.rev, marked: false, value: [], ...patch },
      },
      status,
    );
  await save(first, { score: 5 }, 400);
  const finish = async (v, mode) => {
    for (let i = 0; i < 5; i++) {
      assert.ok(
        !/PRIVATE SOLUTION|explanation|answers|participants|digest/.test(
          JSON.stringify(v),
        ),
      );
      const { type, options } = v.prompt;
      const value =
        type === "number"
          ? ["15e-1"]
          : type === "short"
            ? ["  NORTH "]
            : options.flatMap((s, k) =>
                ["7", "a", "b", "True"].includes(s) ? [String(k)] : [],
              );
      if (mode === "wrong" || (mode === "partial" && i === 1))
        value.splice(
          0,
          value.length,
          options.length
            ? String(options.findIndex((s) => ["8", "c", "False"].includes(s)))
            : "0",
        );
      if (mode === "partial" && i > 1) value.length = 0;
      if (i === 4) {
        const results = await Promise.all([
          save(v, { value, submit: true }),
          save(v, { submit: true, value }),
        ]);
        assert.deepEqual(results[0].summary, results[1].summary);
        return results[0].summary;
      }
      v = await save(v, { value, next: i + 1 });
    }
  };
  assert.equal((await finish(first, "right")).score, 5);
  assert.equal((await finish(await start(2), "wrong")).score, -1.25);
  const partial = await finish(await start(3), "partial");
  assert.deepEqual(
    [
      partial.score,
      partial.percentage,
      partial.accuracy,
      partial.blank,
      partial.passed,
    ],
    [0.75, 15, 50, 3, false],
  );
  await start(4, 409);
  assert.equal((await a("exams/history?work=" + draft.id)).stats.count, 3);
  release = await publish({ forward: true, feedback: "manual" });
  let v = await start();
  const old = v;
  v = await save(v, { next: 1 });
  assert.ok((await save(old, { submit: true })).conflict);
  assert.ok((await save(v, { next: 0 })).conflict);
  v = await save(v, { submit: true });
  assert.ok(!v.summary && !v.review);
  assert.equal((await b("exams/history")).rows[0].summary, null);
  await b("exams/release", { attempt: v.state.id }, 404);
  const withheld = {
    action: "review",
    ref: "e:" + v.state.id + ":0",
    reveal: true,
  };
  await b("learning/card", withheld, 404);
  assert.ok(
    !(await b("learning/history")).rows.some(
      (r) => r.key === "e:" + v.state.id,
    ),
  );
  await a("exams/release", { attempt: v.state.id });
  assert.ok((await b("learning/card", withheld)).answers.length);
  await a("learning/card", withheld, 404);
  assert.ok((await read(v)).review[0].explanation);
  release = await publish({ feedback: "instant", forward: false });
  v = await start();
  v = await save(v, { value: ["0"], check: true });
  assert.ok(v.state.items[0].locked);
  assert.ok(
    !v.checked && !v.review && !v.prompt.answers && !v.prompt.explanation,
  );
  assert.ok((await save(v, { value: ["1"] })).conflict);
  v = await save(v, { next: 1 });
  assert.ok(!v.checked);
  assert.ok((await save(v, { submit: true })).review[0].explanation);
  release = await publish({
    feedback: "submission",
    items: doc.items.slice(0, 2),
    timer: 1,
  });
  v = await start();
  await new Promise((r) => setTimeout(r, 1120));
  assert.equal((await read(v)).state.current, 1);
  await new Promise((r) => setTimeout(r, 1550));
  assert.ok(
    await sql("SELECT finished FROM attempts WHERE id=?", v.state.id).first(
      "finished",
    ),
  );
  const expired = await save(v, { submit: true, value: ["0"] });
  assert.equal(expired.summary.blank, 2);
  assert.equal(expired.summary.elapsed, 2);
  const closes = Math.floor(Date.now() / 1000) + 4;
  release = await publish({ timer: 0, closes });
  v = await start();
  assert.equal(v.state.deadline, closes * 1000);
  await new Promise((resolve) =>
    setTimeout(resolve, closes * 1000 - Date.now() + 80),
  );
  const [late, duplicate] = await Promise.all([
    save(v, { submit: true, value: ["0"] }),
    read(v),
  ]);
  assert.equal(late.state.finished, closes * 1000);
  assert.deepEqual(late.summary, duplicate.summary);
  assert.equal(late.summary.blank, 2);
  await start(2, 404);
  const precise = await a("save", {
    doc: {
      ...q,
      title: "Exact number",
      type: "number",
      options: [],
      answers: ["9007199254740993"],
    },
  });
  release = await publish({
    closes: 0,
    pass: 0.1,
    penalty: 0.1,
    shuffle: false,
    items: [
      { ...precise, marks: 0.2 },
      { ...item, marks: 0.2 },
    ],
  });
  v = await start();
  v = await save(v, { next: 1, value: ["9007199254740992"] });
  const exact = await save(v, {
    submit: true,
    value: [String(v.prompt.options.indexOf("7"))],
  });
  assert.equal(exact.summary.score, 0.1);
  assert.equal(exact.summary.passed, true);
  console.log(
    "Solo admission, five formats, shuffle, scoring, access, races, release and background expiry passed",
  );
}
