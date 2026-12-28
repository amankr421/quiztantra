import { useState } from "react";
import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { api, client, useSession } from "@/lib/session";
import { Run } from "@/studio/Controls";
import type { Question } from "@/studio/shared";
type Pack = {
  id: string;
  title: string;
  difficulty: string;
  language: string;
  n: number;
  minutes: number;
  penalty: number;
};
type Report = {
  tests: number;
  counts: {
    id: number;
    name: string;
    total: number;
    approved: number;
    published: number | null;
    language: string;
    level: string;
    format: string;
  }[];
  queue: Pack[];
};
export default function Packs() {
  const user = useSession();
  const [selected, select] = useState<Pack>(),
    [release, show] = useState("");
  const report = useQuery({
    queryKey: ["official-coverage"],
    queryFn: () => api<Report>("official/packs/coverage"),
    gcTime: 0,
  });
  const preview = useQuery({
    queryKey: ["pack", selected?.id, user.data?.id],
    enabled: !!selected && user.data?.role === "super_admin",
    gcTime: 0,
    retry: false,
    queryFn: () =>
      api<{ revision: string; rows: { id: string; doc: Question }[] }>(
        "official/packs/preview?id=" + encodeURIComponent(selected!.id),
      ),
  });
  const data = report.data;
  if (!data) return <p>{report.error?.message ?? "Checking coverage…"}</p>;
  const total = data.counts.reduce((n, t) => n + t.total, 0);
  const published = data.counts.reduce((n, t) => n + (t.published ?? 0), 0);
  return (
    <details className="pack-review">
      <summary>
        Official coverage · {published} published · {data.tests} live tests
      </summary>
      <p>
        {total} active questions · {total - published} unpublished ·{" "}
        {data.queue.length} staged packs on this page
      </p>
      <details>
        <summary>Topic, language, difficulty and format</summary>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                {[
                  "Topic",
                  "Language",
                  "Level",
                  "Format",
                  "Active",
                  "Pending review",
                  "Published",
                ].map((v) => (
                  <th key={v}>{v}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.counts.map((r, i) => (
                <tr key={i}>
                  <td>{r.name}</td>
                  <td>{r.total ? r.language : "—"}</td>
                  <td>{r.level}</td>
                  <td>{r.format}</td>
                  <td>{r.total}</td>
                  <td>{r.total - r.approved}</td>
                  <td>{r.published ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      {release && <Link to={"/share/" + release}>Open published test</Link>}
      {user.data?.role === "super_admin" && data.queue.length > 0 && (
        <>
          <label>
            Staged test
            <select
              style={{ width: "100%", minWidth: 0, maxWidth: "100%" }}
              value={selected?.id ?? ""}
              onChange={(e) =>
                select(data.queue.find((t) => t.id === e.target.value))
              }
            >
              <option value="">Select for review</option>
              {data.queue.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} · {p.n}
                </option>
              ))}
            </select>
          </label>
          {preview.error && <p role="alert">{preview.error.message}</p>}
          {selected && preview.data && (
            <>
              <p>
                {selected.language} · {selected.difficulty} · {selected.minutes}{" "}
                min · +1 / −{selected.penalty} · Review after submission
              </p>
              <ol>
                {preview.data.rows.map(({ id, doc: q }) => (
                  <li key={id} className="my-4">
                    <strong>{q.title}</strong>
                    {q.code && (
                      <pre style={{ whiteSpace: "pre-wrap" }}>{q.code}</pre>
                    )}
                    <p>{q.options.join(" · ")}</p>
                    <p>Answer · {q.answers.join(", ")}</p>
                    <p>{q.explanation}</p>
                    <small>{q.source}</small>
                  </li>
                ))}
              </ol>
              <Run
                primary
                run={async () => {
                  const reason = prompt(
                    "Review reason and source checks (4–300 characters)",
                  );
                  if (
                    !reason ||
                    !confirm(
                      "I verified every answer, explanation and right to publish. Approve these " +
                        selected.n +
                        " questions and publish this test?",
                    )
                  )
                    return;
                  const { rows, revision } = preview.data!;
                  const result = await api<{ release: string }>(
                    "official/review",
                    {
                      action: "publish",
                      pack: { id: selected.id, revision },
                      title: selected.title,
                      items: rows.map((r) => ({ id: r.id, version: 1 })),
                      reason,
                      confirm: true,
                    },
                  );
                  select(undefined);
                  show(result.release);
                  await client.invalidateQueries();
                }}
              >
                Approve and publish test
              </Run>
            </>
          )}
        </>
      )}
    </details>
  );
}
