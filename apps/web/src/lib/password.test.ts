import { describe, it, expect } from "vitest";
import { passwordIssue } from "../../../../packages/validation/password";

describe("new password policy", () => {
  it.each(["moss 7!x", " cove9# ", "tidal7_8", "river#2" + "🌻".repeat(121)])(
    "allows valid input %#",
    (value) => {
      expect(passwordIssue(value)).toBe("");
    },
  );
  it.each([
    "cove7!x",
    "moss and sun!",
    "quartz 2",
    "river#2" + "🌻".repeat(122),
    "Password1!",
    "P@ssw0rd123!",
    "Welcome@123",
    "QuizTantra#2026",
    "1234567!",
    "qwerty!1",
    "aaaaaa1!",
    "xy8!xy8!",
    "1qaz2wsx!",
  ])("rejects invalid or predictable input %#", (value) => {
    expect(passwordIssue(value)).not.toBe("");
  });
});
