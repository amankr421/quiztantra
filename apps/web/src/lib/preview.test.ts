import { it, expect } from "vitest";
import { joinCode } from "./join";
import { filterCategories } from "../config/catalog";
it("preserves leading zeroes and strips outside whitespace", () =>
  expect(joinCode.parse(" 001230 ")).toBe("001230"));
it.each(["", "12345", "1234567", "4E2345", "abc345", "12 345", "<test>"])(
  "rejects invalid input %j",
  (value) => expect(joinCode.safeParse(value).success).toBe(false),
);
it("matches case-insensitive subject fragments", () =>
  expect(filterCategories(" SCIENCE ")).toHaveLength(3));
it("returns the empty and full library states", () => {
  expect(filterCategories("no such term")).toEqual([]);
  expect(filterCategories("")).toHaveLength(10);
});
