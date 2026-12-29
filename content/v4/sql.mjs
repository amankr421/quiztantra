import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
export function sqlCases() {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec("PRAGMA query_only=ON");
    const prefix =
      "WITH t(id,team,score) AS (VALUES\n(1,'A',4),(2,'A',4),(3,'B',NULL),(4,'B',6),(5,'C',10))\nSELECT ";
    return readFileSync(new URL("sql.txt", import.meta.url), "utf8")
      .trim()
      .split(/\r?\n/)
      .map((line) => {
        const [label, sql, key, explanation] = line.split("|");
        const topic = label.slice(2);
        const split = sql.search(
          / (where|order by|group by|join|left join|cross join|limit) (?![^()]*\))/i,
        );
        const code =
          prefix +
          (split < 0
            ? sql + " FROM t"
            : sql.slice(0, split) + " FROM t" + sql.slice(split)) +
          ";";
        const rows = db.prepare(code).all();
        assert.equal(rows.length, 1, code);
        assert.equal(String(Object.values(rows[0])[0] ?? "NULL"), key, code);
        const options = key === "NULL" ? ["NULL", "99", "0", "6"] : [];
        return {
          kind: "sql",
          id: topic,
          category: 1,
          level: "EMH".indexOf(label[0]),
          subject: "DBMS and SQL",
          label: "SQLite query lab",
          source: "QuizTantra original · SQLite · " + topic,
          doc: {
            title:
              "SQLite · " +
              topic +
              ". What single value does this query return?",
            code,
            explanation,
            answers: [key],
            options,
            type: options.length ? "single" : "number",
            tags: "DBMS and SQL," + topic,
          },
        };
      });
  } finally {
    db.close();
  }
}
