import { it, expect } from "vitest";
import {
  question,
  blankQuestion,
  blankQuiz,
  quiz,
  publishIssue,
  normal,
} from "../../../../packages/validation/studio";
import { parseRows, sample, json, csv } from "./imports";
const single = {
  ...blankQuestion(),
  title: "Which is even?",
  options: ["2", "3"],
  answers: ["2"],
  explanation: "Two is divisible by two.",
};
it("requires complete, distinct choice sets", () => {
  expect(question.safeParse(single).success).toBe(true);
  for (const item of [
    { options: ["2", " 2"] },
    { answers: ["4"] },
    { answers: [] },
    { answers: ["2", "3"] },
    { type: "multiple" },
    { type: "boolean" },
    { marks: 0 },
    { image: "data:image/svg+xml,<svg/>" },
    { explanation: "" },
    { owner: "x" },
  ])
    expect(question.safeParse({ ...single, ...item }).success).toBe(false);
  expect(normal("Ａ  B ")).toBe("a b");
});
it("supports multiple, true/false, numerical and short answers", () => {
  for (const item of [
    { type: "multiple", answers: ["2", "3"] },
    { type: "boolean", options: ["True", "False"], answers: ["True"] },
    { type: "short", options: [], answers: ["two", "2"] },
    { type: "number", options: [], answers: ["-1.25"] },
  ])
    expect(question.safeParse({ ...single, ...item }).success).toBe(true);
  expect(
    question.safeParse({
      ...single,
      type: "number",
      options: [],
      answers: ["Infinity"],
    }).success,
  ).toBe(false);
});
it("separates draft validity from publication readiness", () => {
  const draft = blankQuiz();
  expect(quiz.safeParse(draft).success).toBe(true);
  expect(publishIssue(draft)).toBeTruthy();
  const row = {
    id: "519b1970-7b49-4696-a052-dba6976a37cd",
    marks: 2,
    version: 1,
  };
  draft.items = [row];
  expect(publishIssue(draft)).toBe("");
  for (const part of [
    { timer: 99999 },
    { pass: 3 },
    { closes: 1 },
    { participants: "bad" },
  ])
    expect(publishIssue({ ...draft, ...part })).toBeTruthy();
  expect(quiz.safeParse({ ...draft, items: [row, row] }).success).toBe(false);
});
it("round trips text formats and preserves Unicode and quoted CSV", () => {
  expect(parseRows("csv", csv, 1)).toEqual(parseRows("json", json, 1));
  expect(parseRows("txt", sample, 1)[0]?.answers).toEqual(["9"]);
  expect(
    parseRows(
      "csv",
      csv.replace("Which value equals 3 squared?", '"एक, दो"'),
      1,
    )[0]?.title,
  ).toBe("एक, दो");
});
it("rejects invalid, truncated and mixed batches", () => {
  expect(() => parseRows("txt", sample + "\n\nbroken", 1)).toThrow(/2/);
  expect(() => parseRows("csv", csv + "\nextra", 1)).toThrow();
  expect(() => parseRows("json", JSON.stringify([single, {}]), 1)).toThrow(
    /Row 2/,
  );
  expect(() =>
    parseRows("json", JSON.stringify(Array(51).fill(single)), 1),
  ).toThrow();
});
