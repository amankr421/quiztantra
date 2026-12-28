// Optional local author check. Never execute uploaded or unpinned source.
import { readFileSync, mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const raw = readFileSync(new URL("v3/code.txt", import.meta.url), "utf8")
  .replaceAll("\r", "")
  .trim();
assert.equal(
  createHash("sha256").update(raw).digest("hex"),
  "d942700835dc5f137f6ede0ab2f4499806f0f61bab99bdc642485bc4151c60df",
);
mkdirSync(".cache", { recursive: true });
const cwd = resolve(mkdtempSync(".cache/traces-"));
const run = (file, ...args) =>
  execFileSync(file, args, {
    cwd,
    timeout: 15000,
    encoding: "utf8",
    maxBuffer: 65536,
    windowsHide: true,
  }).trim();
for (const block of raw.split("#").slice(1, 5)) {
  const [header, ...rows] = block.trim().split("\n");
  const lang = header.split("|")[0];
  const expected = rows.map((r) => r.split("|")[2].split(";")[0]);
  const snippets = rows.map((r) =>
    r.split("|")[4].replaceAll(/~(?!T\()/g, "\n"),
  );
  if (lang === "python") {
    assert.deepEqual(
      snippets.map((s) => run("python", "-I", "-S", "-c", s)),
      expected,
    );
  } else {
    const [prefix, suffix, separator] = {
      c: ["#include <stdio.h>\nint main(void){", "return 0;}", 'puts("");'],
      cpp: [
        "#include <iostream>\n#include <vector>\n#include <string>\n#include <map>\nusing namespace std;\nint main(){",
        "}",
        "cout<<endl;",
      ],
      java: [
        "class Trace{public static void main(String[] args){",
        "}}",
        "System.out.println();",
      ],
    }[lang];
    const src = "Trace." + lang;
    writeFileSync(
      resolve(cwd, src),
      prefix +
        snippets.map((s) => "{" + s + "}" + separator).join("\n") +
        suffix,
    );
    let output;
    if (lang === "java") output = run("java", src);
    else {
      const bin = resolve(cwd, "trace-" + lang + ".exe");
      run(
        lang === "c" ? "gcc" : "g++",
        lang === "c" ? "-std=c11" : "-std=c++17",
        src,
        "-o",
        bin,
      );
      output = run(bin);
    }
    assert.deepEqual(output.split(/\r?\n/), expected);
  }
  console.log(lang, rows.length, "outputs checked");
}
