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
  await p.screenshot({ path: ".cache/p81-" + name + ".png", fullPage: true });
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

const select = (p, x, v) =>
  p.getByLabel(x, { exact: true }).selectOption(String(v));
async function run(players, i) {
  const [a, b] = players;
  await a.goto(origin + "/arena/play?game=" + i);
  await expect(a.locator(".arc-setup")).toBeVisible();
  if (i !== 1 && i !== 2 && i !== 4) await select(a, "Question count", 2);
  if (b) await select(a, "Players", 2);
  if (i === 1) await select(a, "Category", "Programming");
  if (i === 1) await select(a, "Topic", "Python");
  if (i === 2) await select(a, "Seconds per question", 5);
  await click(a, b ? "Host game" : "Start game");
  if (b) {
    await expect(a.locator(".ar-code")).toBeVisible();
    const code = await a.locator(".ar-code strong").innerText();
    expect(code.length).toBe(8);
    await expect(a.locator(".ar-code svg").first()).toBeVisible();
    if (!i) await shot(a, "invite");
    await b.goto(origin + "/arena#" + code);
    await click(b, "Enter room");
    await start(players);
  } else await expect(a.locator(".ar-count")).toBeVisible();
  await finish(players, i);
}
async function finish(players, i, custom = false) {
  const [a, b] = players;
  const match = await state(a);
  const qs = match.questions;
  const name = (custom ? "custom-" : b ? "multi-" : "solo-") + i;
  if (i === 4) {
    const cards = a.locator(".arc-board button");
    await expect(cards.first()).toBeVisible();
    const flip = async (j) => {
      await cards.nth(j).click();
      await expect(cards.nth(j)).toHaveClass("shown");
    };
    await cards.first().focus();
    await cards.first().press("Enter");
    await expect(cards.first()).toHaveClass("shown");
    await a.reload();
    await expect(cards.first()).toHaveClass("shown");
    await shot(a, name);
    const other = match.cards.indexOf(match.cards[0] ^ 1);
    await flip(other);
    await expect(cards.nth(0)).toHaveAttribute("aria-pressed", "true");
    for (let n = 0; n < qs.length; n++) {
      if (n === Math.floor(match.cards[0] / 2)) continue;
      const first = match.cards.indexOf(n * 2);
      await flip(first);
      await cards.nth(match.cards.indexOf(n * 2 + 1)).click();
      if (
        n !== qs.length - 1 &&
        !(
          n === qs.length - 2 &&
          Math.floor(match.cards[0] / 2) === qs.length - 1
        )
      )
        await expect(cards.nth(first)).toHaveAttribute("aria-pressed", "true");
    }
  } else
    for (let j = 0; j < (i === 2 ? 3 : qs.length); j++) {
      const q = qs[j];
      if (i === 6) {
        await expect(a.locator(".arc-letters")).toBeVisible();
        await click(a, "Show hint");
        await expect(a.getByText(q.title, { exact: true })).toBeVisible();
        if (!j) await shot(a, name);
        await a.getByLabel("Your word").fill(q.answers.at(-1));
        await click(a, "Check word");
        continue;
      }
      for (const p of players)
        await expect(p.locator(".ar-question")).toHaveText(q.title);
      if (!j) {
        await shot(a, name);
        if (b) await shot(b, "mobile-" + i);
      }
      const correct = q.options.indexOf(q.answers[0]);
      await Promise.all(
        players.map((p) =>
          p
            .locator(".ar-options button")
            .nth(i === 2 ? (correct + 1) % q.options.length : correct)
            .click(),
        ),
      );
    }
  for (const p of players)
    await expect(p.getByText("Answer review", { exact: true })).toBeVisible();
  const game = await get(a, "game/" + id(a));
  expect(game.players[0].hits).toBe(i === 2 ? 0 : qs.length);
  if (custom) expect(game.players[0].xp).toBe(0);
  if (i === 2) expect(game.players[0].lives).toBe(0);
  await shot(a, name + "-result");
  if (i === 2 && !b && !custom) {
    await click(a, "Retry missed");
    await expect(a.locator(".ar-count")).toBeVisible();
    expect((await state(a)).config.spec.custom).toBe(true);
  }
  if (i === 0 && custom) {
    const download = a.waitForEvent("download");
    await click(a, "Download result card");
    await (await download).saveAs(".cache/p81-result-card.png");
    await click(a, "Copy result");
    expect(
      await a.evaluate(() => navigator.clipboard.readText()),
    ).not.toContain("Updated synthetic");
  }
  console.log(name, "passed");
}
try {
  const a = await account(),
    b = await account(true);
  a.on("response", (r) => {
    if (r.status() >= 400)
      console.log("HTTP", r.status(), r.url().split("/")[5]);
  });
  await a.getByText(/Gaming profile ·/).click();
  await a.getByLabel("Gaming name").fill("LimeLearner");
  await click(a, "Cat");
  await click(a, "Save profile");
  await expect(a.getByText(/LimeLearner · Level/)).toBeVisible();
  await shot(a, "hub");
  await shot(b, "mobile");
  if (!process.argv.includes("--creator")) {
    for (const i of [4, 5, 6, 7, 0, 1, 2, 3]) await run([i === 6 ? b : a], i);
    for (const i of [0, 1, 2, 3, 5]) await run([a, b], i);
  }
  const fill = (label, value) => a.getByLabel(label).fill(value);
  async function save() {
    await click(a, "Preview game");
    await a.getByRole("checkbox").check();
    await click(a, "Save game");
    await expect(
      a.getByRole("button", { name: "Play privately" }),
    ).toBeVisible();
  }
  for (const i of [0, 4, 6]) {
    await a.goto(origin + "/arena/creator");
    await fill("Game title", "Synthetic game " + i);
    if (i === 0) {
      await fill("Prompt", "Six plus four?");
      await fill("Choices, one per line", "10\n11");
      await fill("Correct option text", "10");
      await fill("Explanation", "6 + 4 = 10");
      await click(a, "Add item");
      await a.getByText("Paste MCQs", { exact: false }).click();
      await fill(
        "MCQ text",
        "Two plus three?\nA. 5\nB. 4\nAnswer: A\nExplanation: 2 + 3 = 5",
      );
      await click(a, "Import text");
      await expect(a.getByText("Content · 2")).toBeVisible();
      const { build } = await import("esbuild");
      const compiled = await build({
        entryPoints: ["apps/web/src/studio/imports.ts"],
        bundle: true,
        platform: "node",
        write: false,
        format: "esm",
      });
      const { template, csv } = await import(
        "data:text/javascript;base64," +
          Buffer.from(compiled.outputFiles[0].text).toString("base64")
      );
      for (const [index, ext] of ["csv", "xlsx"].entries()) {
        await a.getByLabel("Import file").setInputFiles({
          name: "sample." + ext,
          mimeType: "application/octet-stream",
          buffer: Buffer.from(
            index ? template() : csv.replace("Which value", "What value"),
          ),
        });
        await expect(a.getByText("Content · " + (3 + index))).toBeVisible();
      }
      await select(a, "Players", 2);
    } else {
      await select(a, "Game type", i === 4 ? "Memory Match" : "Word Scramble");
      for (const [term, value] of i === 4
        ? [
            ["Circle", "Round"],
            ["Square", "Four equal sides"],
          ]
        : [
            ["Listen or silent", "listen|silent"],
            ["A fruit", "apple"],
          ]) {
        await fill(i === 4 ? "Term" : "Hint", term);
        await fill(i === 4 ? "Definition" : "Word ·", value);
        await click(a, "Add item");
        await expect(a.getByText(term, { exact: false }).last()).toBeVisible();
      }
    }
    await save();
    await shot(a, "creator-" + i);
    if (i === 0) {
      await fill("Game title", "Updated synthetic");
      await save();
      await click(a, "Host game");
      await expect(a.locator(".ar-code")).toBeVisible();
      await b.goto(
        origin + "/arena#" + (await a.locator(".ar-code strong").innerText()),
      );
      await click(b, "Enter room");
      await start([a, b]);
      await finish([a, b], i, true);
    } else {
      await click(a, "Play privately");
      await expect(a.locator(".ar-count")).toBeVisible();
      await finish([a], i, true);
    }
  }
} finally {
  await browser.close();
  await close();
}
