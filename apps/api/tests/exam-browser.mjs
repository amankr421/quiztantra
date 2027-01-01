import { expect } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";

// Authenticated synthetic contexts only. Use the regular author APIs for setup.
export async function quizFixture(owner, student, origin) {
  const me = async (p) =>
    (await (await p.request.get(origin + "/api/v1/me")).json()).data;
  const { csrf } = await me(owner),
    { id } = await me(student);
  const post = async (path, data) => {
    const r = await owner.request.post(origin + "/api/v1/studio/" + path, {
      data,
      headers: { "X-QuizTantra": "web", "X-CSRF": csrf, Origin: origin },
    });
    assert.equal(r.status(), 200, path);
    return (await r.json()).data;
  };
  const common = { category: 5, difficulty: "Easy", image: "", alt: "" };
  const items = [];
  const image = await owner.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 160;
    c.height = 50;
    const g = c.getContext("2d");
    g.fillStyle = "#c3fa38";
    g.fillRect(0, 0, 160, 50);
    g.fillStyle = "#191918";
    g.font = "22px sans-serif";
    g.fillText("0   1   1   0", 20, 32);
    return c.toDataURL("image/webp");
  });
  for (const [type, title, options, answers, extra] of [
    [
      "single",
      "Which structure removes the most recently added item first?",
      ["Queue", "Stack", "Heap", "Array"],
      ["Stack"],
      {
        explanation:
          "A stack follows last in, first out. A queue removes the oldest item first.",
      },
    ],
    [
      "multiple",
      "Which operations belong to a stack?",
      ["Push", "Pop", "Dequeue"],
      ["Push", "Pop"],
      { explanation: "Push adds an element and pop removes the top element." },
    ],
    [
      "number",
      "What is the decimal value of this binary number?",
      [],
      ["6"],
      {
        image,
        alt: "Binary digits 0110",
        math: "(0110)_2",
        explanation: "The set bits have weights four and two.",
      },
    ],
    [
      "short",
      "Name the search algorithm used here.",
      [],
      ["Binary search"],
      {
        code: "mid = (low + high) // 2\nif keys[mid] < x:\n    low = mid + 1",
        explanation: "Binary search halves the remaining sorted range.",
      },
    ],
    [
      "boolean",
      "A queue uses first in, first out order.",
      ["True", "False"],
      ["True"],
      { explanation: "The oldest element leaves first." },
    ],
  ]) {
    const target = await post("save", {
      doc: {
        ...common,
        type,
        title,
        options,
        answers,
        marks: 1,
        tags: "",
        source: "",
        math: "",
        code: "",
        ...extra,
      },
    });
    items.push({ ...target, marks: 1 });
  }
  const doc = {
    ...common,
    items,
    title: "Data structures and algorithms",
    description: "A short assessment of stacks, queues and search.",
    instructions:
      "Choose the best response. For multiple selection, choose every correct option.",
    timer: 0,
    duration: 15,
    attempts: 3,
    pass: 3,
    penalty: 0.25,
    shuffle: false,
    mix: true,
    forward: false,
    access: "private",
    participants: id,
    feedback: "submission",
    opens: 0,
    closes: 0,
  };
  let quiz = await post("save", { doc });
  const publish = async () =>
    origin +
    "/share/" +
    (await post("action", { ...quiz, action: "publish" })).release;
  const link = await publish();
  return { link, quiz, doc, publish, post, items };
}
export async function examBrowser(owner, student, origin, denied) {
  const fixture = await quizFixture(owner, student, origin);
  const { link, post, items, doc } = fixture;
  let quiz = fixture.quiz;
  const publish = async () =>
    origin +
    "/share/" +
    (await post("action", { ...quiz, action: "publish" })).release;
  let p = student;
  const button = (name) => p.getByRole("button", { name, exact: true });
  const click = (name) => button(name).click();
  const see = async (t) =>
    p.getByText(t, { exact: true }).first().waitFor({ timeout: 12000 });
  const option = (name) =>
    p
      .getByRole("radio", { name, exact: true })
      .or(p.getByRole("checkbox", { name, exact: true }));
  const choose = (name) => option(name).check();
  const shot = async (name, width = 1440, theme = "light") => {
    await p.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await p.setViewportSize({ width, height: 900 });
    await p.evaluate(() => document.fonts.ready);
    await expect(p.locator("html")).toHaveAttribute("data-theme", theme);
    if (await p.locator(".exam-bar").count()) {
      const logo = p
        .locator(".exam-bar")
        .getByRole("img", { name: "QuizTantra" });
      await expect(logo).toBeVisible();
      await expect(logo).toHaveCSS(
        "background-image",
        new RegExp("orbit-horizontal-" + theme + "\\.svg"),
      );
    }
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name + " overflow",
    );
    if (!process.env.CI) {
      mkdirSync(".cache/phase4", { recursive: true });
      await p.screenshot({
        path: ".cache/phase4/" + name + ".png",
        fullPage: true,
      });
    }
  };
  const submit = async () => {
    await click("Submit Test");
    await expect(p.getByRole("dialog")).toBeVisible();
    await p.keyboard.press("Escape");
    await click("Submit Test");
    await shot("confirmation");
    await click("Confirm submission");
    await see("Answer review");
  };
  for (let n = 0; n < 3; n++) {
    await p.goto(link);
    await see("Test instructions");
    if (!n) await shot("instructions");
    await click("Start Test");
    await see("Question 1 of 5");
    if (!n) {
      const address = p.url();
      const other = denied ?? (await owner.context().browser().newPage());
      await other.goto(address);
      await other
        .getByText(denied ? "Cannot open this attempt" : "Welcome back", {
          exact: true,
        })
        .first()
        .waitFor();
      if (!denied) await other.close();
      await choose("Queue");
      await click("Clear Response");
      await choose("Stack");
      await click("Mark for Review");
      await see("Saved");
      await shot("desktop");
      await shot("tablet-dark", 768, "dark");
      await shot("mobile", 390);
      await shot("mobile-dark", 390, "dark");
      await shot("compact", 320);
      const axe = await new AxeBuilder({ page: p })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
        .analyze();
      assert.deepEqual(
        axe.violations.map((v) => v.id),
        [],
      );
      await p.reload();
      await see("Question 1 of 5");
      await expect(option("Stack")).toBeChecked();
      await click("Unmark review");
    } else await choose(n === 1 ? "Queue" : "Stack");
    await click("Save and Next");
    await see("Question 2 of 5");
    if (n === 0) {
      await click("Previous");
      await see("Question 1 of 5");
      await click("Next");
      await see("Question 2 of 5");
      await p.context().setOffline(true);
      await choose("Push");
      await choose("Pop");
      await p.getByText(/Connection lost/).waitFor();
      await p.context().setOffline(false);
      await see("Saved");
      const ctx = p.context();
      await p.close();
      p = await ctx.newPage();
      p.setDefaultTimeout(12000);
      await p.goto(origin + "/history");
      await p.getByRole("link", { name: "Resume test" }).first().click();
      await see("Question 2 of 5");
      await expect(option("Pop")).toBeChecked();
    } else await choose("Dequeue");
    if (n !== 2) {
      await click("Save and Next");
      await see("Question 3 of 5");
      await p.locator("math").waitFor();
      await p.getByAltText("Binary digits 0110").waitFor();
      await p.getByLabel("Your answer").fill(n ? "8" : "6");
      await click("Save and Next");
      await see("Question 4 of 5");
      await p.locator("pre").waitFor();
      await p.getByLabel("Your answer").fill(n ? "linear" : "binary search");
      await click("Save and Next");
      await see("Question 5 of 5");
      await choose(n ? "False" : "True");
    }
    await submit();
    await see(["5 / 5", "-1.25 / 5", "0.75 / 5"][n]);
    console.log("Browser score", n + 1, "passed");
    if (n === 0) {
      await p.getByText(/Question 1 · Correct/).click();
      await shot("results");
      await shot("results-mobile-dark", 390, "dark");
      await shot("results-tablet", 768);
    } else if (n === 2) {
      await click("Incorrect");
      await p.locator(".review-index button").first().click();
      await shot("review-dark", 1440, "dark");
      await shot("review-mobile", 390);
      await click("All");
      await shot("mixed");
      const report = await new AxeBuilder({ page: p })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      assert.deepEqual(
        report.violations.map((v) => v.id),
        [],
      );
    }
  }
  await p.goto(link);
  await see("Attempt limit reached");
  await p.goto(origin + "/history");
  await expect(p.getByRole("link", { name: "View result" })).toHaveCount(3);
  await shot("history", 390);
  const report = origin + "/results/" + quiz.id;
  await owner.goto(report);
  await owner.getByText(/3 submitted/).waitFor();
  await p.goto(report);
  await see("Attempt unavailable.");
  doc.timer = 2;
  doc.items = items.slice(0, 1);
  doc.pass = 1;
  doc.feedback = "manual";
  quiz = await post("save", { doc, target: quiz });
  await p.goto(await publish());
  await click("Start Test");
  await see("Question 1 of 1");
  await see("Submission received");
  assert.equal(await p.getByText("Answer review").count(), 0);
  await owner.goto(report);
  owner.once("dialog", (d) => d.accept());
  await owner.getByRole("button", { name: "Release result" }).click();
  await owner.getByText("Released", { exact: true }).first().waitFor();
  await expect(
    owner.getByRole("button", { name: "Release result" }),
  ).toHaveCount(0);
  await click("Check for results");
  await see("Answer review");
  await see("0 / 1");
  // Keep the real one-minute wait out of the fast isolated suite.
  if (origin === "http://localhost:8787") {
    doc.timer = 0;
    doc.duration = 1;
    doc.feedback = "submission";
    quiz = await post("save", { doc, target: quiz });
    await p.goto(await publish());
    await click("Start Test");
    await see("Question 1 of 1");
    await choose("Stack");
    await see("Saved");
    console.log("Waiting for whole-test deadline");
    await p
      .getByText("Answer review", { exact: true })
      .waitFor({ timeout: 72000 });
    await see("1 / 1");
    await p.getByText(/Time taken · 00:01:00/).waitFor();
    await owner.goto(report);
    await owner.getByText(/5 submitted/).waitFor();
    console.log("Whole-test expiry at 60 seconds passed");
  }
  await p.close();
  p = owner;
  await shot("creator");
  console.log(
    "Browser recovery, private ownership, retry, manual release, expiry and creator report passed",
  );
}
