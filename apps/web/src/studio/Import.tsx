import { useState } from "react";
import { csv, json, sample, template, parseRows } from "./imports";
import { call, type Term, type Question } from "./shared";
import { Preview, type Saved } from "./Question";
import { Taxon, Run } from "./Controls";
import { Notice } from "@/components/ui/common";
export function Import({
  official = false,
  terms,
  done,
  cancel,
}: {
  official?: boolean;
  terms: Term[];
  done: (rows: Saved[]) => void;
  cancel: () => void;
}) {
  const [category, set] = useState(terms.find((t) => !t.retired)?.id ?? 0),
    [raw, paste] = useState(""),
    [file, pick] = useState<File>(),
    [preview, show] = useState<{ rows: Question[]; issues: string[] }>();
  return (
    <section className="sheet-edit">
      <div className="tools">
        <h2>Import questions</h2>
        <button onClick={cancel}>Cancel</button>
      </div>
      <p>
        Download a template. Use | between choices and between correct answers.
        Enter full answer text in files. Use a blank line between pasted
        questions. The selected category applies to every row, including JSON.
      </p>
      <details>
        <summary>Format guide</summary>
        <p>
          Use single, multiple, boolean, number or short. For boolean choices
          use True|False. Leave options empty for number and short. Use Easy,
          Medium or Hard. Paste multiple keys as Answer: A,C followed by
          Explanation: on a separate line.
        </p>
      </details>
      <div className="tools">
        {["csv", "xlsx", "json", "txt"].map((ext) => (
          <button
            key={ext}
            onClick={() => {
              const source =
                ext === "xlsx"
                  ? new Uint8Array(template())
                  : ext === "json"
                    ? json
                    : ext === "csv"
                      ? csv
                      : sample;
              const a = document.createElement("a");
              a.href = URL.createObjectURL(new Blob([source]));
              a.download = "questions." + ext;
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 2000);
            }}
          >
            {ext.toUpperCase()} template
          </button>
        ))}
      </div>
      {!preview ? (
        <>
          <Taxon terms={terms} value={category} set={set} />
          <label>
            Choose file · 500 KB, 50 questions maximum
            <input
              type="file"
              accept=".csv,.xlsx,.json,.txt"
              onChange={(e) => pick(e.target.files?.[0])}
            />
          </label>
          {!file && (
            <label>
              Or paste MCQs
              <textarea
                className="field"
                rows={8}
                value={raw}

                onChange={(e) => paste(e.target.value)}
                placeholder={sample}
              />
            </label>
          )}
          <Run
            primary
            run={async () => {
              if (file && file.size > 500000)
                throw Error("File exceeds 500 KB.");
              const ext = file
                ? file.name.split(".").pop()!.toLowerCase()
                : "txt";
              const rows = parseRows(
                ext,
                file
                  ? ext === "xlsx"
                    ? new Uint8Array(await file.arrayBuffer())
                    : await file.text()
                  : raw,
                category,
              );
              const { issues } = await call<{ issues: string[] }>(
                official ? "import?bank=official" : "import",
                {
                  rows,
                  confirm: false,
                },
              );
              show({ rows, issues });
            }}
          >
            Preview import
          </Run>
        </>
      ) : (
        <>
          <strong>
            {preview.rows.length} questions · Check every answer and source
            before importing.
          </strong>
          {preview.rows.map((q, i) => (
            <div key={i}>
              Row {i + 1}
              {preview.issues[i] && <Notice urgent>{preview.issues[i]}</Notice>}
              <Preview q={q} solution={q} />
            </div>
          ))}
          <div className="tools">
            <button
              onClick={() => {
                show(undefined);
                pick(undefined);
              }}
            >
              Revise input
            </button>
            <Run
              primary
              disabled={preview.issues.some(Boolean)}
              run={async () => {
                const { added } = await call<{ added: string[] }>(
                  official ? "import?bank=official" : "import",
                  {
                    rows: preview.rows,
                    confirm: true,
                  },
                );
                done(
                  preview.rows.map((doc, i) => ({
                    doc,
                    id: added[i]!,
                    version: 1,
                  })),
                );
              }}
            >
              Confirm import
            </Run>
          </div>
        </>
      )}
    </section>
  );
}
