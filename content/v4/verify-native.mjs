// Only the three authored, checksum-pinned files. Never run third-party snippets.
import { native } from "./native.mjs";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
mkdirSync(".cache", { recursive: true });
const cwd = resolve(mkdtempSync(".cache/v4-"));
const run = (exe, ...args) =>
  execFileSync(exe, args, {
    cwd,
    timeout: 30000,
    encoding: "utf8",
    maxBuffer: 65536,
    windowsHide: true,
  }).trimEnd();
for (const lang of ["c", "cpp", "java"]) {
  const rows = native(lang);
  const [start, end, sep] = {
    c: [
      "#include <stdio.h>\n#include <limits.h>\n#include <string.h>\n#include <iso646.h>\nint main(void){",
      "return 0;}",
      'puts("");',
    ],
    cpp: [
      "#include <bits/stdc++.h>\nusing namespace std;\nint main(){",
      "}",
      "cout<<noboolalpha<<endl;",
    ],
    java: [
      "import java.util.*;\nclass Run{public static void main(String[] args){",
      "}}",
      "System.out.println();",
    ],
  }[lang];
  const file = "Run." + lang;
  writeFileSync(
    resolve(cwd, file),
    start + rows.map((r) => "{" + r.doc.code + "}" + sep).join("\n") + end,
  );
  const bin = resolve(cwd, "run-" + lang + ".exe");
  if (lang !== "java")
    run(
      lang === "c" ? "gcc" : "g++",
      lang === "c" ? "-std=c11" : "-std=c++17",
      file,
      "-o",
      bin,
    );
  const output = (lang === "java" ? run("java", file) : run(bin)).split(
    /\r?\n/,
  );
  assert.equal(rows.length, output.length);
  rows.forEach((r, i) => assert.equal(output[i], r.doc.answers[0], r.id));
  console.log(lang, output.length, "verified");
}
