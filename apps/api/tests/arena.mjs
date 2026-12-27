// Synthetic capacity and calendar fixtures, never run against persistent storage.
import assert from "node:assert/strict";
import { randomUUID, randomBytes, createHash } from "node:crypto";
import { setup, origin } from "./harness.mjs";
const { sql, mf } = await setup();
const hash = (s) => createHash("sha256").update(s).digest("hex");
async function student(index) {
  const uid = randomUUID(),
    raw = randomBytes(32).toString("hex");
  await sql(
    "INSERT INTO users(id,email,verified_at,accepted_at,notice_version) VALUES(?,?,unixepoch(),unixepoch(),'test')",
    uid,
    uid + "@example.test",
  ).run();
  await sql(
    "INSERT INTO profiles(user_id,name) VALUES(?,'Synthetic')",
    uid,
  ).run();
  await sql(
    "INSERT INTO sessions(id,user_id,digest,epoch,expires_at,remembered) VALUES(?,?,?,0,unixepoch()+3600,0)",
    randomUUID(),
    uid,
    hash(raw),
  ).run();
  await sql("INSERT INTO players VALUES(?,?)", uid, "Synthetic " + index).run();
  async function api(path, data, status = 200) {
    const res = await mf.dispatchFetch(origin + "/api/v1/arena/" + path, {
      method: data ? "POST" : "GET",
      headers: {
        Origin: origin,
        cookie: "qt-local=" + raw,
        "X-QuizTantra": "web",
        "Content-Type": "application/json",
        "X-CSRF": hash("csrf:" + raw),
      },
      body: data ? JSON.stringify(data) : undefined,
    });
    const json = await res.json();
    assert.equal(
      res.status,
      status,
      path.split("/")[0] + " " + (json.error || ""),
    );
    return json.data;
  }
  return { uid, api };
}
try {
  const people = [];
  for (let i = 0; i < 26; i++) people.push(await student(i));
  const { uid, api } = people[0];
  const rules = {
    category: "Computing",
    topic: "Binary",
    difficulty: "Hard",
    seconds: 5,
    count: 30,
    capacity: 25,
    public: true,
  };
  const create = (r, status) =>
    api("create", { rules: r, password: "", match: false }, status);
  await create({ ...rules, capacity: 26 }, 400);
  const game = await create(rules),
    id = game.code;
  const act = (p, input, status) => p.api("move", { id, input }, status);
  const join = { action: "join", password: "" };
  await Promise.all(people.slice(1, 25).map((p) => act(p, join)));
  await act(people[25], join, 409);
  await act(people[0], { action: "remove", alias: "Synthetic 1" });
  await act(people[1], join, 409);
  await act(people[25], join);
  const members = people.filter((_, i) => i !== 1);
  await Promise.all(
    members.map((p) => act(p, { action: "ready", ready: true })),
  );
  const playing = await act(people[0], { action: "start" });
  assert.equal(playing.players.length, 25);
  await act(
    people[0],
    { action: "answer", round: 0, choice: 0, score: 99 },
    400,
  );
  await act(people[0], { action: "answer", round: 0, choice: 0 }, 409);
  const match = JSON.parse(
    await sql("SELECT state FROM games WHERE code=?", id).first("state"),
  );
  assert.equal(new Set(match.questions.map((q) => q.title)).size, 30);
  for (const q of match.questions)
    assert.equal(parseInt(q.title.split(" ")[1], 2), Number(q.answers[0]));
  // Fast-forward every remaining deadline in this disposable snapshot.
  await sql(
    "UPDATE games SET state=json_set(state,'$.until',?) WHERE code=?",
    Date.now() - 160000,
    id,
  ).run();
  const final = await api("game/" + id);
  assert.equal(final.phase, "finished");
  assert.ok(final.players.every((p) => p.xp === 0 && p.elapsed === 150000));
  assert.equal(await sql("SELECT count(*) n FROM activity").first("n"), 25);
  assert.equal(await sql("SELECT count(*) n FROM game_members").first("n"), 0);
  console.log(
    "25 seats, capacity, removal, concurrent ready, tampering, late wake and atomic cleanup passed",
  );
  for (const [category, topic] of [
    ["Computing", "Arrays"],
    ["Mathematics", "Arithmetic"],
    ["Mathematics", "Equations"],
  ]) {
    for (const difficulty of ["Easy", "Medium", "Hard"]) {
      const room = await create({ ...rules, category, topic, difficulty });
      const { questions } = JSON.parse(
        await sql("SELECT state FROM games WHERE code=?", room.code).first(
          "state",
        ),
      );
      for (const q of questions) {
        const [a, b, c] = q.title.match(/\d+/g).map(Number);
        assert.equal(
          +q.answers[0],
          topic === "Equations"
            ? (c - b) / a
            : topic === "Arrays"
              ? a + b * c
              : q.title.includes("−")
                ? a * b - c
                : q.title.includes("× (")
                  ? a * (b + c)
                  : q.title.includes("(")
                    ? (a + b) * c
                    : q.title.indexOf("×") < q.title.indexOf("+")
                      ? a * b + c
                      : a + b * c,
        );
      }
      await api("move", { id: room.code, input: { action: "leave" } });
    }
  }
  const add = (owner, days, xp) =>
    sql(
      "INSERT INTO activity VALUES(?,?,'Practice','Practice',date('now',?),unixepoch('now',?)*1000,20,20,20,'Completed',?,5000)",
      owner,
      randomUUID(),
      "-" + days + " days",
      "-" + days + " days",
      xp,
    ).run();
  for (let n = 0; n < 30; n++) await add(uid, n, 1);
  for (const [i, p] of people.slice(1).entries()) await add(p.uid, 0, 100 + i);
  const stats = await api("profile?zone=UTC");
  assert.equal(stats.days, 30);
  assert.equal(stats.longest, 30);
  assert.equal(stats.streak, 30);
  assert.ok(
    stats.badges.includes("30 day streak") &&
      stats.badges.includes("500 questions"),
  );
  await api("profile?zone=invalid", undefined, 400);
  const page = await api("board?type=All%20time&offset=20");
  assert.equal(page.mine, 26);
  assert.equal(page.rows.length, 6);
  assert.equal(page.rows[5].points, 30);
  assert.equal(page.more, false);
  const paired = await Promise.all(
    people.slice(4, 6).map((p) =>
      p.api("create", {
        rules: { ...rules, capacity: 2 },
        password: "",
        match: true,
      }),
    ),
  );
  assert.equal(paired[0].code, paired[1].code);
  const ranked = await Promise.all([api("daily", {}), api("daily", {})]);
  assert.equal(ranked[0].code, ranked[1].code);
  console.log(
    "Question oracle, calendar, milestones, pagination and concurrent daily start passed",
  );
} finally {
  await mf.dispose();
}
