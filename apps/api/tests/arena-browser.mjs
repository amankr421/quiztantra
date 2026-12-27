// Synthetic users, independent contexts, disposable D1. Only the test oracle reads keys.
import { chromium, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { site } from "./site.mjs";
import { origin } from "./harness.mjs";
const { close, mail, sql } = await site();
const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
});
const click = (p, name) => p.getByRole("button", { name, exact: true }).click();
const shot = async (p, name) => {
  expect(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  await p.screenshot({ path: ".cache/p8-" + name + ".png", fullPage: true });
};
async function account(mobile = false) {
  const p = await browser.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1366, height: 920 },
    colorScheme: mobile ? "dark" : "light",
    permissions: ["clipboard-read", "clipboard-write"],
  });
  p.setDefaultTimeout(10000);
  const email = randomUUID() + "@example.test",
    password = randomUUID();
  const post = async (path, data) => {
    const r = await p.request.post(origin + "/api/v1/auth/" + path, {
      data,
      headers: { Origin: origin, "X-QuizTantra": "web" },
    });
    expect(r.ok()).toBeTruthy();
  };
  await post("register", {
    email,
    password,
    confirm: password,
    name: "Synthetic player",
    accepted: true,
  });
  await post("verify", { password, token: await mail(email, "verify-email") });
  await post("login", { email, password });
  await p.goto(origin + "/arena");
  await expect(p.locator(".ar-tabs")).toBeVisible();
  return p;
}
const get = async (p, path) =>
  (await (await p.request.get(origin + "/api/v1/arena/" + path)).json()).data;
async function move(p, id, input) {
  const { csrf } = (await (await p.request.get(origin + "/api/v1/me")).json())
    .data;
  return (
    await p.request.post(origin + "/api/v1/arena/move", {
      data: { id, input },
      headers: { Origin: origin, "X-QuizTantra": "web", "X-CSRF": csrf },
    })
  ).status();
}
const id = (p) => p.url().split("/").pop();
const state = async (p) =>
  JSON.parse(
    await sql("SELECT state FROM games WHERE code=?", id(p)).first("state"),
  );
async function start(players) {
  const [a, b] = players;
  await Promise.all(players.map((p) => click(p, "Ready up")));
  expect(await move(b, id(a), { action: "start" })).toBe(409);
  await click(a, "Start battle");
  await expect(a.locator(".ar-count")).toBeVisible();
  await expect(b.locator(".ar-count")).toBeVisible();
  const now = await Promise.all(players.map((p) => get(p, "game/" + id(a))));
  expect(new Set(now.map((r) => r.until)).size).toBe(1);
  expect(now[0].prompt).toBeUndefined();
  await shot(a, "countdown");
}
async function play(players, tie = false) {
  const [a, b] = players;
  const bank = (await state(a)).questions;
  for (const [i, q] of bank.entries()) {
    for (const p of players)
      await expect(p.locator(".ar-question")).toHaveText(q.title, {
        timeout: 12000,
      });
    const correct = q.options.indexOf(q.answers[0]);
    if (!i) {
      const view = await get(a, "game/" + id(a));
      expect(JSON.stringify(view)).not.toMatch(
        /answers|explanation|uid|password|@example|review/,
      );
      if (b) {
        await shot(a, tie ? "duel" : "group");
        await shot(b, "mobile-play");
      } else await shot(a, "daily");
    }
    await a.locator(".ar-options button").nth(correct).click();
    if (b) {
      await expect(a.locator("[aria-pressed=true]")).toBeVisible();
      if (!i) {
        expect(
          await move(a, id(a), { action: "answer", round: 0, choice: correct }),
        ).toBe(409);
        const other = await get(b, "game/" + id(a));
        expect(other.players.every((p) => p.hits === 0)).toBeTruthy();
        if (tie) {
          await b.context().setOffline(true);
          await b.waitForTimeout(350);
          await b.context().setOffline(false);
          await b.reload();
          await expect(b.locator(".ar-question")).toHaveText(q.title);
        }
      }
      await Promise.all(
        players.slice(1).map((p) =>
          p
            .locator(".ar-options button")
            .nth(tie ? correct : (correct + 1) % 4)
            .click(),
        ),
      );
    }
  }
  for (const p of players)
    await expect(p.getByText("Answer review", { exact: true })).toBeVisible();
  const game = await get(a, "game/" + id(a));
  expect(game.review.length).toBe(5);
  expect(game.players[0].hits).toBe(5);
  expect(game.players[0].outcome).toBe(
    tie ? "Draw" : b ? "Win" : game.ranked ? "Ranked" : "Practice",
  );
  expect(await move(a, id(a), { action: "answer", round: 4, choice: 0 })).toBe(
    409,
  );
  await a.reload();
  await expect(a.getByText("Answer review", { exact: true })).toBeVisible();
}
try {
  const a = await account(),
    b = await account(true),
    c = await account();
  await shot(a, "hub");
  await shot(b, "mobile");
  const secret = randomUUID();
  await a.getByLabel("Optional password").fill(secret);
  await click(a, "Create battle");
  await click(a, "Copy invite");
  const invite = await a.evaluate(() => navigator.clipboard.readText());
  expect(invite).toBe(
    origin + "/arena#" + (await a.locator(".ar-code strong").innerText()),
  );
  expect(await move(c, id(a), { action: "join", password: secret })).toBe(403);
  expect(
    (await c.request.get(origin + "/api/v1/arena/game/" + id(a))).status(),
  ).toBe(403);
  expect((await get(c, "profile")).open).toEqual([]);
  await b.goto(invite);
  await b.getByLabel("Room password if required").fill("incorrect");
  await click(b, "Enter room");
  await expect(b.getByText("Incorrect room password.")).toBeVisible();
  await b.getByLabel("Room password if required").fill(secret);
  await click(b, "Enter room");
  await expect(b.locator(".ar-code")).toBeVisible();
  await shot(a, "lobby");
  await start([a, b]);
  await play([a, b], true);
  await shot(b, "mobile-result");
  await click(a, "Copy result");
  const share = await a.evaluate(() => navigator.clipboard.readText());
  expect(share).toContain("Draw");
  expect(share).not.toContain(id(a));
  expect((await get(a, "profile")).xp).toBe(25);
  await click(a, "Rematch");
  await click(a, "Close room");
  console.log(
    "Private password, membership, countdown, reconnect, duplicate rejection, draw, review, sharing and rematch passed",
  );
  for (const p of [a, b, c]) {
    await p.goto(origin + "/arena");
    await click(p, "Multiplayer");
    await p.getByLabel("Player limit").selectOption("3");
    await click(p, "Find public match");
    await expect(p.locator(".ar-code")).toBeVisible();
    expect(id(p)).toBe(id(a));
  }
  await shot(a, "multiplayer");
  await start([a, b, c]);
  await play([a, b, c]);
  await shot(a, "results");
  expect((await get(a, "profile")).xp).toBe(75);
  expect((await get(c, "profile")).losses).toBe(1);
  expect((await get(a, "board?type=Battles")).mine).toBe(1);
  console.log(
    "Three-player public matching, winner, losses, XP, competitive ranking passed",
  );
  await a.goto(origin + "/arena");
  await click(a, "Play daily");
  await expect(a.locator(".ar-count")).toBeVisible();
  const first = id(a);
  await play([a]);
  await shot(a, "daily-result");
  await a.goto(origin + "/arena");
  await click(a, "Practise again");
  await expect(a.locator(".ar-count")).toBeVisible();
  expect((await state(a)).questions).toEqual(
    JSON.parse(
      await sql("SELECT state FROM games WHERE code=?", first).first("state"),
    ).questions,
  );
  await play([a]);
  const profile = await get(a, "profile");
  expect(profile.xp).toBe(175);
  expect(profile.badges).toEqual(
    expect.arrayContaining(["First win", "Perfect score", "First battle"]),
  );
  expect(profile.streak).toBe(1);
  expect(profile.history.length).toBe(4);
  for (const type of [
    "Daily",
    "Weekly",
    "Monthly",
    "All time",
    "Mathematics",
    "Daily Challenge",
    "Battles",
  ]) {
    const row = await get(a, "board?type=" + encodeURIComponent(type));
    expect(row.mine).toBe(1);
    expect(Object.keys(row.rows[0]).sort()).toEqual([
      "alias",
      "points",
      "position",
    ]);
  }
  await a.goto(origin + "/arena");
  await a
    .getByRole("combobox", { name: /Ranking/ })
    .selectOption("Daily Challenge");
  await expect(a.getByText("5 correct", { exact: true })).toBeVisible();
  await shot(a, "history");
  await a.getByRole("combobox", { name: /Show/ }).selectOption("Battle");
  await expect(a.getByText("Daily · Practice", { exact: true })).toHaveCount(0);
  await a
    .getByRole("link", { name: /Review/ })
    .first()
    .click();
  await expect(a.getByText("Answer review", { exact: true })).toBeVisible();
  await c.goto(origin + "/arena");
  await c.getByLabel("Seconds per question").selectOption("5");
  await click(c, "Create battle");
  await expect(c.locator(".ar-code")).toBeVisible();
  await b.goto(
    origin + "/arena#" + (await c.locator(".ar-code strong").innerText()),
  );
  await click(b, "Enter room");
  await start([c, b]);
  await expect(c.locator(".ar-question")).toBeVisible();
  await expect(c.locator(".ar-kicker").last()).toContainText("2 of 5", {
    timeout: 8000,
  });
  expect(
    (await get(c, "game/" + id(c))).players.every((r) => r.attempts === 0),
  ).toBeTruthy();
  console.log("Timed round advanced without input");
  console.log(
    "Daily ranking, replay, achievements, streak, private history and leaderboards passed",
  );
} finally {
  await browser.close();
  await close();
}
