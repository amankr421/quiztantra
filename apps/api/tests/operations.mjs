// Synthetic identities, disposable workerd database only.
import { assessedSubjects } from "../../../packages/validation/subjectPacks.ts";
import { applied } from "../../../content/applied.mjs";
import { revise } from "../../../content/v4/editions.mjs";
import { library } from "../../../content/v4/library.mjs";
import { concepts } from "../../../content/concepts.mjs";
import { bundle } from "../../../content/release.mjs";
import { compile, initial } from "../../../content/index.mjs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
export async function operations({
  a,
  b,
  m,
  guest,
  id,
  q,
  quiz,
  sql,
  account,
}) {
  const {
    c: root,
    id: superId,
    password: current,
  } = await account("operator@example.test", "super_admin");
  const { c: mod } = await account("helper@example.test", "moderator");
  const reason = "Synthetic policy review";
  await guest("admin/overview", undefined, 401);
  await a("admin/overview", undefined, 403);
  await b("admin/action", { action: "role", role: "super_admin" }, 403);
  await mod("admin/overview", undefined, 403);
  await mod("admin/settings", {}, 403);
  await mod("admin/users", undefined, 403);
  await mod("admin/table?section=moderation");
  await mod("term", {}, 403);
  await m("admin/settings", undefined, 403);
  await root(
    "admin/action",
    { id: superId, current, confirm: true, action: "suspend", reason },
    403,
  );
  await assert.rejects(
    sql("UPDATE user_roles SET role='teacher' WHERE user_id=?", superId).run(),
    /last super/,
  );
  await assert.rejects(
    sql("UPDATE users SET status='suspended' WHERE id=?", superId).run(),
    /last super/,
  );
  for (const section of "quizzes categories exams live seats games designs rewards moderation reports announcements ai practice audit".split(
    " ",
  )) {
    const rows = (await root("admin/table?section=" + section)).rows;
    assert(!JSON.stringify(rows).includes(q.explanation));
  }
  assert((await root("admin/overview?days=7")).counts.users >= 5);
  const summary = (await root("admin/overview?days=30")).counts;
  for (const k of [
    "live_tests",
    "live_questions",
    "published_packs",
    "awaiting",
    "editorial_holds",
  ])
    assert.equal(typeof summary[k], "number");
  for (const [section, field] of [
    ["ai", "requests"],
    ["practice", "practice_sessions"],
    ["alerts", "pending"],
  ]) {
    const scoped = await root("admin/overview?section=" + section);
    assert.equal(scoped.counts[field], summary[field]);
    assert.equal(scoped.counts.users, undefined);
    assert.deepEqual(scoped.recent, []);
    await mod("admin/overview?section=" + section, undefined, 403);
  }
  await root("admin/provider");
  const term = {
    name: "Synthetic operations",
    description: "Taxonomy check",
    position: 21,
    parent: null,
    retired: false,
    confirm: true,
  };
  await m("term", term);
  const entry = (await a("terms")).find((t) => t.name === term.name);
  assert.equal(entry.position, 21);
  for (const retired of [true, false]) {
    await m("term", {
      ...term,
      id: entry.id,
      name: "Synthetic entry",
      retired,
    });
    assert.equal(
      (await a("terms")).find((t) => t.id === entry.id).retired,
      +retired,
    );
  }
  const privateQuestion = await b("save", {
    doc: { ...q, title: "Private operations sample", category: entry.id },
  });
  await m("term", { ...term, id: entry.id, retired: true }, 409);
  const personal = await b("save", {
    doc: {
      ...quiz,
      title: "Private title hidden",
      items: [{ ...privateQuestion, marks: 1 }],
    },
  });
  const personalRows = (
    await root("admin/table?section=quizzes&q=" + personal.id)
  ).rows;
  assert.equal(personalRows[0].title, null);
  await root(
    "admin/content",
    { ...personal, action: "archive", kind: "quiz", reason },
    409,
  );
  await m("works/" + personal.id, undefined, 404);
  await root("admin/table?section=credentials", undefined, 400);
  await a("works?bank=official", undefined, 403);
  await mod("save?bank=official", { doc: q }, 403);
  const doc = { ...q, tags: "arena" };
  const first = await m("save?bank=official", { doc });
  const check = await root("import?bank=official", {
    rows: [doc, {}],
    confirm: false,
  });
  assert(check.issues.every(Boolean));
  await root("import?bank=official", { rows: [doc], confirm: true }, 400);
  await root("import?bank=official", {
    rows: [{ ...q, title: "Synthetic second" }],
    confirm: true,
  });
  assert.equal((await root("works?bank=official")).rows.length, 2);
  assert.equal((await root("works")).rows.length, 0);
  const approve = { ...first, reason, kind: "official", action: "approve" };
  const batch = { items: [first], confirm: true, action: "approve", reason };
  await m("official/review", batch, 409);
  await root("official/review", batch);
  const official = await root("official/review", {
    ...batch,
    action: "publish",
    title: "Synthetic test",
  });
  assert(
    (await a("arena/catalog")).topics.some((t) => t.category === "Reviewed"),
  );
  const pool = await a("official?page=1");
  assert.equal(pool.rows.length, 1);
  assert.equal(pool.rows[0].doc.answer, undefined);
  await guest("open", official);
  const attempt = await b("exams/start", { ...official, ordinal: 1 });
  assert.equal(attempt.prompt.title, doc.title);
  await a("practice/start", {
    id: randomUUID(),
    source: { kind: "Official", ids: [first.id] },
    settings: {
      title: "Official practice",
      subject: "",
      topic: "",
      unit: "",
      subtopics: "",
      mode: "Learning",
      marks: 1,
      penalty: 0,
      pass: null,
      minutes: 0,
      forward: false,
      instant: true,
      shuffle: false,
      mix: false,
    },
  });
  for (const action of ["archive", "restore"])
    await root("admin/content", { ...approve, action });
  await guest("open", official, 404);
  assert.equal((await a("official?page=1")).rows.length, 0);
  await root("save?bank=official", {
    target: first,
    doc: { ...doc, title: "Edited official item" },
  });
  const item = await a("save", { doc: { ...q, title: "Operations sample" } });
  const draft = await a("save", {
    doc: { ...quiz, access: "public", items: [{ ...item, marks: 1 }] },
  });
  const { release } = await a("action", { ...draft, action: "publish" });
  await mod("review", { release, reason, decision: "approve", confirm: true });
  await b("report", { release, item: 0, reason });
  const report = (
    await mod("admin/table?section=reports&filter=Open")
  ).rows.find((r) => r.resource === release);
  const decision = {
    id: report.id,
    version: 0,
    reason,
    notes: "Checked question",
    status: "Under review",
  };
  await mod("admin/triage", decision);
  await mod("admin/triage", decision, 409);
  await root("admin/triage", { ...decision, version: 1, status: "Resolved" });
  assert.equal(
    (await root("admin/table?section=reports&q=" + report.id)).rows[0].status,
    "Resolved",
  );
  const room = await a("rooms/create", {
    release,
    device: randomUUID(),
    pace: "participant",
    guests: false,
    late: false,
    limit: 25,
    password: "",
  });
  await m("admin/close", { kind: "live", id: room.id, reason });
  assert.equal(
    await sql("SELECT phase FROM live_rooms WHERE id=?", room.id).first(
      "phase",
    ),
    "cancelled",
  );
  for (const action of ["archive", "restore"])
    await root("admin/content", { ...draft, kind: "quiz", action, reason });
  await guest("open", { release }, 404);
  await b("arena/daily", {});
  const game = (await root("admin/table?section=games")).rows[0];
  await m("admin/close", { kind: "game", id: game.id, reason });
  const alias = await sql("SELECT alias FROM players WHERE owner=?", id).first(
    "alias",
  );
  await a("community/report", { alias, reason });
  await a("community/report", { alias, reason }, 409);
  const playerCase = (
    await mod("admin/table?section=reports&filter=Open")
  ).rows.find((r) => r.kind === "Player");
  await mod("admin/triage", {
    ...decision,
    id: playerCase.id,
    status: "Rejected",
  });
  assert.equal(
    (await mod("admin/table?section=reports&q=" + playerCase.id)).rows[0]
      .status,
    "Rejected",
  );
  const event = randomUUID();
  await sql(
    "INSERT INTO activity VALUES(?,?,'Battle','Math','2026-01-01',1,1,1,1,'Win',10,1)",
    id,
    event,
  ).run();
  await root("admin/exclude", { owner: id, event, reason });
  assert.equal(
    await sql(
      "SELECT xp FROM activity WHERE owner=? AND event=?",
      id,
      event,
    ).first("xp"),
    10,
  );
  assert(
    !(await b("arena/board?type=All%20time")).rows.some(
      (r) => r.alias === alias,
    ),
  );
  const notice = {
    version: 0,
    title: "Testing",
    message: "Scheduled update",
    starts: 1,
    expires: null,
    kind: "Information",
    audience: "Members",
    dismissible: true,
    published: true,
  };
  await m("admin/notice", notice);
  assert.equal((await guest("community/announcements")).length, 0);
  const [active] = await b("community/announcements");
  assert.equal(active.title, notice.title);
  await m("admin/notice", {
    ...notice,
    id: active.id,
    version: 1,
    published: false,
  });
  assert.equal((await b("community/announcements")).length, 0);
  const cfg = await root("admin/settings");
  await root("admin/settings", {
    ...cfg,
    doc: {
      ...cfg.doc,
      registration: false,
      live: false,
      gaming: false,
      ai: false,
      publication: false,
      quota: 3,
      hiddenBadges: ["First win"],
      daily: { ...cfg.doc.daily, seconds: 30 },
    },
    current,
    reason,
  });
  for (const path of ["auth/register", "rooms/create", "arena/daily", "ai/new"])
    await guest(path, {}, 403);
  await a("action", { ...item, action: "publish" }, 403);
  const profile = await b("arena/profile");
  assert.equal(profile.daily.seconds, 30);
  assert(!profile.badges.includes("First win"));
  await root("admin/settings", { ...cfg, current, reason }, 409);
  await root("admin/settings", { ...cfg, version: 1, current, reason });
  assert.equal(
    (await root("admin/table?section=audit&filter=settings")).rows.length,
    2,
  );
  const scale = process.env.QT_CONTENT_SCALE === "1";
  const statements = scale
    ? bundle()
    : compile([
        ...initial(),
        ...applied(),
        ...library().filter((p) => p.id.endsWith("-1")),
        ...concepts()
          .map(revise)
          .filter((p) =>
            [
              "wn-chemistry-and-matter-easy-3",
              "wn-programming-concepts-easy-1",
            ].includes(p.id),
          ),
      ]);
  for (const statement of [...statements, ...statements])
    await sql(statement).run();
  await guest("official/packs/coverage", undefined, 401);
  await a("official/packs/preview?id=linear-en1", undefined, 403);
  await m("official/packs/preview?id=linear-en1", undefined, 403);
  const manifest = (await root("official/packs/coverage")).queue;
  assert.equal(manifest.length, statements.length);
  const held = manifest.filter((p) => p.hold);
  assert.equal(held.length, scale ? 8 : 1);
  const h = held[0];
  const heldPreview = await root("official/packs/preview?id=" + h.id);
  await root("official/packs/validate?id=" + h.id, undefined, 409);
  await root(
    "official/review",
    {
      action: "publish",
      title: h.title,
      reason,
      confirm: true,
      pack: { id: h.id, revision: h.revision },
      items: heldPreview.rows.map((r) => ({ id: r.id, version: 1 })),
    },
    409,
  );
  const queue = manifest.filter((p) => !p.hold);
  const hidden = (await root("official/packs/preview?id=linear-hi1")).rows[0]
    .id;
  assert.equal((await a("official?language=hi")).rows.length, 0);
  await a("official?language=hi&draw=10", undefined, 400);
  await a(
    "practice/start",
    {
      id: randomUUID(),
      source: { kind: "Official", ids: [hidden] },
      settings: {
        title: "Staging protection",
        subject: "",
        topic: "",
        unit: "",
        subtopics: "",
        mode: "Learning",
        marks: 1,
        penalty: 0,
        pass: null,
        minutes: 0,
        forward: false,
        instant: true,
        shuffle: false,
        mix: false,
      },
    },
    404,
  );
  const before = await guest("discover");
  assert(!before.some((row) => queue.some((p) => p.title === row.title)));
  let published = 0,
    windowStart = Date.now(),
    inWindow = 0;
  const firstWindow = windowStart;
  if (scale) assert(queue.length >= 150);
  for (const { id, title, n } of queue) {
    if (inWindow === (windowStart !== firstWindow ? 58 : 54)) {
      await new Promise((r) =>
        setTimeout(r, Math.max(0, windowStart + 61500 - Date.now())),
      );
      inWindow = 0;
      // Renew the disposable MFA fixture for runs longer than the freshness window.
      if (scale && Date.now() - firstWindow > 480000)
        await sql(
          "UPDATE sessions SET strong_at=unixepoch() WHERE user_id=? AND mfa=1",
          superId,
        ).run();
      windowStart = Date.now();
    }
    inWindow++;
    const preview = await root("official/packs/preview?id=" + id);
    const cmd = {
      action: "publish",
      title,
      reason,
      confirm: true,
      pack: { id, revision: preview.revision },
      items: preview.rows.map((r) => ({ id: r.id, version: 1 })),
    };
    if (!published)
      await root("official/review", { ...cmd, items: cmd.items.slice(1) }, 409);
    const release = await root("official/review", cmd);
    if (!published) await root("official/review", cmd, 409);
    assert.equal((await guest("open", release)).title, title);
    published += n;
    if (scale && inWindow % 10 === 0) console.log("scale", published);
  }
  assert.equal(
    await sql("SELECT count(*) n FROM official_bank WHERE published=1").first(
      "n",
    ),
    published,
  );
  assert(
    (await guest("catalog?collection=Official&category=5&level=Easy")).rows
      .length > 0,
  );
  for (const path of [
    "official?page=10",
    "official?q=a&page=2",
    "official?draw=50&category=1",
  ]) {
    const times = [];
    for (let i = 0; i < 10; i++) {
      const start = performance.now();
      const result = await a(path);
      times.push(performance.now() - start);
      assert.equal((result.ids ?? result.rows).length, result.ids ? 50 : 10);
    }
    times.sort((a, b) => a - b);
    console.log(
      path,
      "10 samples median/max ms",
      ((times[4] + times[5]) / 2).toFixed(1),
      times[9].toFixed(1),
    );
  }
  assert(
    (await a("official?language=hi")).rows.some((r) =>
      /[अ-ह]/.test(r.doc.title),
    ),
  );
  assert(
    (await guest("catalog?collection=Official&language=hi")).rows.length > 0,
  );
  assert.equal(
    (await guest("catalog?collection=Official&language=hi&category=1")).rows
      .length,
    scale ? 6 : 0,
  );
  assert.equal(
    (await guest("catalog?collection=Official&language=hi&category=26")).rows
      .length,
    0,
  );
  if (scale) {
    assert.equal(published, 16454);
    for (const subject of assessedSubjects) {
      const { ids } = await b(
        "official?subject=" + encodeURIComponent(subject) + "&draw=50",
      );
      assert.equal(new Set(ids).size, 50, subject);
    }
    console.log(
      "50 distinct draws verified for",
      assessedSubjects.length,
      "subjects and exam tracks",
    );

    const sample = await a("official?language=roman&draw=50");
    assert.equal(new Set(sample.ids).size, 50);
    assert(
      (await guest("catalog?collection=Official&language=roman")).rows.length >
        0,
    );
    const inventory = await root("official/packs/coverage");
    assert.equal(inventory.queue.length, held.length);
    assert.equal(inventory.live.length, queue.length);
  }
  const reviewed = (await a("arena/catalog")).topics.filter(
    (t) => t.category === "Reviewed",
  );
  const hi = reviewed.find((t) => t.language === "hi" && t.type === "math");
  assert(hi?.Easy >= 5);
  const play = {
    mode: "Math Rush",
    category: "Reviewed",
    topic: hi.topic,
    difficulty: "Easy",
    count: 5,
    seconds: 20,
    capacity: 1,
    public: false,
    lives: 3,
    positive: 1,
    negative: 0,
    shuffle: false,
    mix: true,
    instant: false,
  };
  const gamePool = await a("arena/import", { settings: play });
  assert.equal(gamePool.length, 5);
  assert(
    gamePool.every(
      (q) => q.tags.includes("lang:hi") && q.difficulty === "Easy",
    ),
  );
  const survival = await a("arena/import", {
    settings: {
      ...play,
      mode: "Survival",
      topic: reviewed.find(
        (t) =>
          !t.language &&
          t.type === "math" &&
          Math.min(t.Easy, t.Medium, t.Hard) >= 4,
      ).topic,
      count: 12,
    },
  });
  assert.deepEqual(
    survival.map((t) => t.difficulty),
    ["Easy", "Medium", "Hard"].flatMap((d) => Array(4).fill(d)),
  );
  for (const [mode, type] of [
    ["Quiz Battle", "single"],
    ["Rapid Fire", "single"],
    ["True or False", "boolean"],
    ["Memory Match", "short"],
    ["Word Scramble", "short"],
    ["Code Challenge", "code"],
  ]) {
    const source = reviewed.find(
      (t) => t.language === "en" && t.type === type && t.Easy >= 4,
    );
    assert(source, mode);
    const course = await a("arena/import", {
      settings: { ...play, mode, topic: source.topic, seconds: 30, count: 4 },
    });
    assert.equal(course.length, 4);
    assert(
      course.every(
        (q) => q.tags.includes("lang:en") && q.difficulty === "Easy",
      ),
    );
    assert(course.every((q) => q.type === (type === "code" ? "single" : type)));
    if (mode === "Code Challenge") assert(course.every((q) => q.code.trim()));
    if (mode === "Word Scramble")
      assert(course.every((q) => /^[a-z]{3,30}$/i.test(q.answers[0])));
    if (mode === "Memory Match")
      assert.equal(
        new Set(course.flatMap((q) => [q.title, ...q.answers])).size,
        8,
      );
  }
  console.log("All eight games selected compatible reviewed items");
  const js = await a("official?draw=50&category=1&level=Medium");
  assert.equal(new Set(js.ids).size, 50);
  await a("practice/start", {
    id: randomUUID(),
    source: { kind: "Official", ids: js.ids },
    settings: {
      title: "Trace practice",
      subject: "Algorithms",
      topic: "",
      unit: "",
      subtopics: "",
      mode: "Learning",
      marks: 1,
      penalty: 0,
      pass: null,
      minutes: 0,
      forward: false,
      instant: true,
      shuffle: false,
      mix: true,
    },
  });
  const pool50 = await a("official?draw=50&category=28");
  assert.equal(new Set(pool50.ids).size, 50);
  await a("practice/start", {
    id: randomUUID(),
    source: { kind: "Official", ids: pool50.ids },
    settings: {
      title: "Exam practice",
      subject: "Math",
      topic: "",
      unit: "",
      subtopics: "",
      mode: "Mock test",
      marks: 1,
      penalty: 0.25,
      pass: null,
      minutes: 60,
      forward: false,
      instant: false,
      shuffle: true,
      mix: true,
    },
  });
  const fresh = await a("official?draw=50&category=28");
  assert(!fresh.ids.some((id) => pool50.ids.includes(id)));
  await a("official?draw=50&category=28&level=Hard", undefined, 400);
  const discovered = await guest("discover");
  assert.equal(discovered.length, before.length + queue.length);
  assert(
    discovered.every(
      (t) =>
        t.questions > 0 &&
        t.subjects.length &&
        !("labels" in t) &&
        !("answers" in t),
    ),
  );
  const undo = queue.find((p) => p.id === "linear-hi1");
  for (const group of ["BCA", "MCA", "Placement"])
    assert.equal(
      (await a("official?subject=" + group + "%20revision&draw=10")).ids.length,
      10,
    );
  await a("official?subject=Python&topic=React", undefined, 400);
  assert.equal(
    (await a("official?subject=Python&topic=Function%20tracing&draw=10")).ids
      .length,
    10,
  );
  assert(
    (await guest("catalog?collection=Official&category=29")).rows.length > 0,
  );
  for (const [route, vocab] of [
    ["official?category=29", true],
    ["official?page=1", false],
  ]) {
    const { rows } = await guest(route);
    assert(rows.length);
    for (const row of rows) {
      assert(!("answers" in row.doc) && !("category" in row.doc));
      assert.equal(
        (await sql(
          "SELECT json_extract(doc,'$.category') category FROM official_bank WHERE id=?",
          row.id,
        ).first("category")) === 29,
        vocab,
      );
    }
  }
  const listed = await guest("official?subject=Equations");
  assert.equal(listed.rows.length, 10);
  assert(listed.rows.every((r) => !("answers" in r.doc)));
  const py = await a("official?subject=Python&category=2&language=en&draw=10");
  assert.equal(new Set(py.ids).size, 10);
  await a("official?subject=Python&language=hi&draw=10", undefined, 400);
  await a("official?draw=101", undefined, 400);
  for (const size of [10, 20, 30, 50, 100]) {
    const { ids } = await a("official?draw=" + size);
    assert.equal(new Set(ids).size, size);
    const id = randomUUID();
    await a("practice/start", {
      id,
      source: { kind: "Official", ids },
      settings: {
        title: "Mixed paper",
        subject: "",
        topic: "",
        unit: "",
        subtopics: "",
        mode: "Mock test",
        marks: 1,
        penalty: 0.25,
        pass: null,
        minutes: 90,
        forward: false,
        instant: false,
        shuffle: true,
        mix: true,
      },
    });
    assert.equal(
      await sql(
        "SELECT json_array_length(questions) n FROM practice WHERE id=?",
        id,
      ).first("n"),
      size,
    );
  }
  console.log("Subject exclusions and practice sizes 10/20/30/50/100 passed");
  const withdrawal = {
    id: undo.id,
    revision: undo.revision,
    reason,
    confirm: true,
  };
  await a("official/packs/withdraw", withdrawal, 403);
  assert.equal(
    (await root("official/packs/withdraw", withdrawal)).withdrawn,
    undo.n,
  );
  await root("official/packs/withdraw", withdrawal, 409);
  assert.equal((await guest("discover")).length, discovered.length - 1);
  assert(!(await a("official?language=hi")).rows.some((r) => r.id === hidden));
  console.log(
    "Staging, repeat installs, protected review, publication and fresh 50-question draws",
    published,
  );
  console.log(
    "Operations permissions, final super, directories, official import, quality review, moderation, closure, rankings, notices, settings and audit passed",
  );
}
