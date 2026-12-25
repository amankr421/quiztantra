import { useState } from "react";
import {
  labels,
  totals,
  type Trail,
} from "../../../../packages/validation/integrity";
import { api } from "@/lib/session";
import { Run } from "../studio/Controls";
import "../components/integrity.css";
export const columns = [
  "Violations",
  "Page hidden",
  "Focus lost",
  "Fullscreen exits",
  "Clipboard actions",
  "Connection interruptions",
  "Warnings",
  "Automatic submission reason",
];
type Review = { reason: string; decision?: string } | null;
export function Report({
  log,
  id,
  room,
  owner = false,
  active = false,
}: {
  log: Trail;
  id: string;
  room?: string;
  owner?: boolean;
  active?: boolean;
}) {
  const [review, set] = useState<Review | undefined>(),
    [reason, choose] = useState("Interruption");
  const send = async (data = {}) =>
    set(
      await api<Review>((room ? "rooms/" + room : "exams") + "/review", {
        id,
        ...data,
      }),
    );
  const values = totals(log);
  return (
    <section className="integrity">
      <h3>Integrity report</h3>
      <p>
        Browser observations can have innocent explanations. They do not change
        marks.
      </p>
      <p>Rules accepted · {new Date(log.accepted).toLocaleString()}</p>
      {columns.map((name, i) => (
        <div key={name}>
          {name} · {values[i] || (i === 7 ? "None" : 0)}
        </div>
      ))}
      <h4>Event timeline</h4>
      {!log.events.length ? (
        "No observations."
      ) : (
        <ol>
          {log.events.map((e) => (
            <li key={e.id}>
              {new Date(e.at).toLocaleTimeString()} · Q{e.position + 1} ·{" "}
              {labels[e.kind]} · {e.counted ? "Warning" : "Advisory"}
            </li>
          ))}
        </ol>
      )}
      {!active && (
        <>
          <Run run={() => send()}>Check review status</Run>
          {review ? (
            <p>
              {review.reason} · {review.decision || "Review requested"}
            </p>
          ) : review === null && owner ? (
            <p>No review requested.</p>
          ) : null}
          {owner
            ? review &&
              !review.decision && (
                <>
                  <Run run={() => send({ decision: "Dismissed" })}>
                    Dismiss observations
                  </Run>
                  <Run run={() => send({ decision: "Reviewed" })}>
                    Mark reviewed
                  </Run>
                </>
              )
            : !review && (
                <>
                  <label>
                    Reason for review{" "}
                    <select
                      value={reason}
                      onChange={(e) => choose(e.target.value)}
                    >
                      {[
                        "Interruption",
                        "Accessibility",
                        "Browser issue",
                        "Other",
                      ].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                  <Run run={() => send({ reason })}>Request review</Run>
                </>
              )}
        </>
      )}
    </section>
  );
}
