import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const pinned = {
  c: "40fefc3dd9492560b28aa14432cdcffd0505f2ef34d6e297821dd027c6b5d5b4",
  cpp: "e38ece83d5f0b512526a1c12abaecb51582fcf7d934583cbefe034bc69583ec8",
  java: "542cf6fc7f8ac7d12e8a9068c85a6d9a174cfd358ecd3343d6f153967dd2c73d",
};
export function native(lang) {
  const raw = readFileSync(new URL(lang + ".txt", import.meta.url), "utf8")
    .trim()
    .replaceAll("\r", "");
  assert.equal(createHash("sha256").update(raw).digest("hex"), pinned[lang]);
  const subject = { c: "C programming", cpp: "C++ and OOP", java: "Java" }[
    lang
  ];
  const intro = {
    c: "C11 with the standard headers including iso646.h",
    cpp: "C++17 with standard headers and using namespace std",
    java: "Java 17+ with java.util.* imported",
  }[lang];
  return raw.split("\n").map((line) => {
    const [label, template, choices, explanation] = line.split("|");
    const [before, expr] = template.includes("@")
      ? template.split("@")
      : ["", template];
    assert(expr);
    const topic = label.slice(2);
    const code =
      before +
      (before ? "\n" : "") +
      (lang === "c"
        ? 'printf("%d", (int)(' + expr + "));"
        : lang === "cpp"
          ? "cout<<" + expr + ";"
          : "System.out.print(" + expr + ");");
    const options = choices.split(" ");
    const id = lang + "-" + topic;
    return {
      id,
      kind: "native",
      source: "QuizTantra original · v4/" + lang + "/" + topic,
      label: "Program tracing",
      group: "native-" + lang,
      category: 2,
      subject,
      level: "EMH".indexOf(label[0]),
      doc: {
        type: "single",
        title:
          subject +
          " · " +
          topic +
          ". What is printed? Assume " +
          intro +
          " inside main.",
        code,
        options,
        answers: [options[0]],
        explanation,
        tags: subject + "," + topic,
      },
    };
  });
}
