// Isolated accounts, synthetic documents and a deterministic provider.
import { chromium, expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { site } from "./site.mjs";
import { origin } from "./harness.mjs";
import { zipSync, strToU8 } from "fflate";
let n = 0;
const passages = [];
const { close, mail } = await site(async ({ input, schema, system }) => {
  passages.push(JSON.parse(input).passage);
  if (++n === 1) return "invalid";
  const two = schema.properties.correct.minItems === 2,
    tf = schema.properties.options.minItems === 2;
  const hindi = system.includes("Hindi in Devanagari"),
    roman = system.includes("Roman Hindi");
  return JSON.stringify({
    title:
      system.includes("specific situation") ||
      system.includes("concrete situation")
        ? `You are counting a shelf of books containing ${n} volumes. Adding one gives ${n + 1}.`
        : hindi
          ? `${n} में एक जोड़ने पर क्या मिलता है?`
          : roman
            ? `${n} aur ek ka yog kya hai?`
            : tf
              ? `${n} plus one equals ${n + 1}.`
              : two
                ? `Which two values are greater than ${n}?`
                : `What is ${n} plus one?`,
    options: tf ? ["True", "False"] : [n + 1, n + 2, n, n - 1].map(String),
    correct: two ? [0, 1] : [0],
    explanation: hindi
      ? "अगली संख्या एक अधिक है।"
      : roman
        ? "Agli sankhya ek adhik hai."
        : two
          ? "Both larger numbers exceed the starting value."
          : "Adding one gives the next integer.",
  });
});
const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "chrome",
});
async function author() {
  const p = await browser.newPage();
  p.setDefaultTimeout(15000);
  const email = "writer@example.test",
    password = randomUUID();
  async function post(path, data) {
    const r = await p.request.post(origin + "/api/v1/auth/" + path, {
      data,
      headers: { Origin: origin, "X-QuizTantra": "web" },
    });
    expect(r.ok()).toBe(true);
  }
  await post("register", {
    email,
    password,
    confirm: password,
    name: "Synthetic author",
    accepted: true,
  });
  await post("verify", { password, token: await mail(email, "verify-email") });
  await post("login", { email, password });
  await p.goto(origin + "/ai-studio");
  return p;
}
try {
  const p = await author();
  p.on("dialog", (dialog) => dialog.accept());
  const button = (name, scope = p) =>
    scope.getByRole("button", { name, exact: true }).first();
  const rows = p.locator(".ai-item");
  const setup = async (method, language = "English") => {
    await p.getByLabel("Quiz title").fill("Synthetic arithmetic " + method);
    await p.getByLabel("Subject or topic").fill("Arithmetic");
    await p.getByLabel("Generate from").selectOption(method);
    await p
      .getByLabel("Language", { exact: false })
      .first()
      .selectOption(language);
    if (method !== "Topic")
      await p.getByLabel("Question style").selectOption("Conceptual");
    await p.getByLabel(/Use the local model/).check();
  };
  const generate = async () => {
    await button("Generate questions").click();
    await expect(rows).toHaveCount(5, { timeout: 20000 });
    await expect(button("Add one question")).toBeEnabled();
  };
  const fit = async (width) => {
    await p.setViewportSize({ width, height: 860 });
    expect(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  };
  await setup("Topic");
  await p.getByLabel("Question format").selectOption("mixed");
  const plan = p.locator(".ai-plan");
  await expect(plan).toContainText("Synthetic arithmetic Topic");
  await p.getByText("Advanced settings", { exact: true }).click();
  await p.getByLabel("Unit", { exact: true }).fill("Unit 2");
  await expect(plan).toContainText("Unit 2");
  await p.getByLabel("Unit", { exact: true }).fill("");
  await p.getByText("Advanced settings", { exact: true }).click();
  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  await p.route(
    "**/ai/generate",
    async (route) => {
      await gate;
      await route.continue();
    },
    { times: 1 },
  );
  const start = button("Generate questions");
  await start.evaluate((el) => {
    el.click();
    el.click();
  });
  try {
    await expect(start).toBeDisabled();
    await expect(p.getByRole("progressbar")).toHaveAttribute("value", "0");
    await expect(p.getByText("0 of 5 completed · 5 remaining")).toBeVisible();
  } finally {
    release();
  }
  await expect(rows).toHaveCount(5, { timeout: 20000 });
  await expect(button("Add one question")).toBeEnabled();
  expect(n).toBe(6);
  await fit(768);
  await fit(375);
  await button("Edit", rows.first()).click();
  const edited = "Which value is the sum of two and one?";
  await p.getByLabel("Question prompt").fill(edited);
  await p
    .getByRole("textbox", { name: "Explanation" })
    .fill("Two and one make three.");
  await button("Save edit").click();
  await expect(rows.first()).toContainText(edited);
  await button("Regenerate", rows.nth(1)).click();
  await expect(rows.nth(1)).toContainText("greater than 7");
  await button("Remove", rows.last()).click();
  await expect(rows).toHaveCount(4);
  await button("Add one question").click();
  await expect(rows).toHaveCount(5);
  await button("Generation history").click();
  await button("Reopen").click();
  await expect(rows.first()).toContainText(edited);
  const select = async () => {
    await p.getByLabel(/Select question 1/).check();
    await p.getByLabel(/I reviewed the/).check();
  };
  await select();
  await button("Save to Question Bank").click();
  await expect(rows.first()).toContainText("In bank");
  await select();
  await button("Create private quiz").click();
  await p.getByText("Open saved quiz").click();
  await p.waitForURL("**/create/*");
  for (const source of ["Bank", "Quiz"]) {
    await p.goto(origin + "/practice/new");
    await p.getByLabel("Question source").selectOption(source);
    if (source === "Bank") await button("Select page").click();
    else await p.getByRole("radio").first().check();
    await button("Start Practice").click();
    await p.getByText(edited).waitFor();
    await expect(p.getByText(/Two and one make three/)).toHaveCount(0);
  }
  console.log(
    "Private practice from AI-created bank and unpublished Studio quiz passed",
  );
  await p.goto(origin + "/ai-studio");
  await button("Generation history").click();
  await button("Reopen").click();
  await select();
  await button("Play as game").click();
  await button("Import selected content").click();
  await expect(p.getByText("Content · 1")).toBeVisible();
  for (const kind of ["Quiz", "Bank"]) {
    await p.goto(origin + "/arena/creator");
    await p.getByText("My bank, quizzes and AI drafts").click();
    await p
      .locator(".ar-row")
      .filter({ hasText: kind + " ·" })
      .first()
      .getByRole("button", { name: "Import" })
      .click();
    await expect(p.getByText("Content · 1")).toBeVisible();
  }
  console.log("AI selection, quiz and bank transfers into creator passed");
  await p.goto(origin + "/ai-studio");
  await button("Generation history").click();
  await button("Delete").click();
  await expect(p.getByText(/No drafts on this page/)).toBeVisible();
  console.log(
    "Topic, retry, mixed types, edit, regenerate, removal, add, history, bank, quiz and deletion passed",
  );
  const sample = "Synthetic addition facts for positive integers";
  for (const [method, language] of [
    ["Notes", "Hindi"],
    ["Syllabus", "Roman Hindi"],
    ["Custom prompt", "English"],
  ]) {
    await button("New draft").click();
    await setup(method, language);
    await p.getByLabel(method, { exact: true }).fill(sample);
    await generate();
    expect(passages.at(-1)).toBe(sample);
  }
  const doc = await browser.newPage();
  await doc.setContent("<p>" + sample + "</p>");
  const pdf = await doc.pdf();
  const docx = Buffer.from(
    zipSync({
      "word/document.xml": strToU8(
        '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>' +
          sample +
          "</w:t></w:r></w:p></w:body></w:document>",
      ),
    }),
  );
  await p.emulateMedia({ colorScheme: "dark" });
  for (const [name, buffer] of [
    ["sample.txt", Buffer.from(sample)],
    ["sample.docx", docx],
    ["sample.pdf", pdf],
  ]) {
    await button("New draft").click();
    await setup("Document");
    const upload = (name, buffer) =>
      p
        .locator('input[type="file"]')
        .setInputFiles({ name, mimeType: "application/octet-stream", buffer });
    if (name.endsWith(".txt")) {
      await upload("bad.docx", Buffer.from("not a ZIP"));
      await expect(p.getByText(/Use a readable PDF/)).toBeVisible();
    }
    await upload(name, buffer);
    await expect(p.getByLabel("Extracted text")).toHaveValue(
      /Synthetic addition/,
      { timeout: 18000 },
    );
    await generate();
    expect(passages.at(-1)).toContain(sample);
    await fit(360);
    console.log(name + " extracted and generated");
  }
  console.log(
    "Notes, syllabus, custom prompt, three languages, documents, narrow and tablet widths passed",
  );
} finally {
  await browser.close();
  await close();
}
