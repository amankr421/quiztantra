import { useState } from "react";
import { Link } from "react-router";
import {
  goalValue,
  metrics,
  monday,
  shift,
  streak,
  group,
  type Goal,
} from "../../../../packages/validation/learning";
import type { Model } from "./Learning";
import { subjects } from "../practice/subjects";
export function Calendar({
  m,
  compact = false,
}: {
  m: Model;
  compact?: boolean;
}) {
  const [offset, set] = useState(0),
    [selected, pick] = useState(m.today);
  const last = shift(m.today, -offset * 28),
    start = shift(last, compact ? -6 : -27);
  const counts = new Map<string, number>();
  m.days.forEach((d) => counts.set(d, (counts.get(d) || 0) + 1));
  const peak = compact
    ? Math.max(
        1,
        ...Array.from(
          { length: 7 },
          (_, i) => counts.get(shift(start, i)) ?? 0,
        ),
      )
    : 1;
  return (
    <div>
      {!compact && (
        <div className="tools">
          <button onClick={() => set(offset + 1)}>Earlier</button>
          {start} – {last}
          <button disabled={!offset} onClick={() => set(offset - 1)}>
            Later
          </button>
        </div>
      )}
      <div className={compact ? "calendar weekly" : "calendar"}>
        {Array.from({ length: compact ? 7 : 28 }, (_, i) => {
          const d = shift(start, i),
            n = counts.get(d) || 0;
          return (
            <button
              key={d}
              className={n ? "studied" : ""}
              aria-pressed={selected === d}
              aria-current={d === m.today ? "date" : undefined}
              aria-description={d + " · " + n + " activities"}
              onClick={() => pick(d)}
            >
              {compact && (
                <>
                  <b>{n}</b>
                  <span className="sr-only"> activities on </span>
                  <span>
                    <i
                      style={{
                        height: (100 * n) / peak + "%",
                      }}
                    />
                  </span>
                </>
              )}
              {new Date(d).toLocaleDateString("en", {
                weekday: "short",
                timeZone: "UTC",
              })}
              <br />
              {d.slice(8)}
            </button>
          );
        })}
      </div>
      <p aria-live="polite">
        {selected} · {counts.get(selected) || 0} activities · {m.zone}
      </p>
      {m.rows
        .filter((r) => m.date(r.at) === selected)
        .map((r) => (
          <p key={r.key}>
            <Link to={r.link}>{r.title}</Link>
          </p>
        ))}
    </div>
  );
}
export function GoalList({
  m,
  manage,
}: {
  m: Model;
  manage?: (g: Goal) => void;
}) {
  const value = (g: Goal, d: string) =>
    goalValue(g, d, m.date, m.rows, m.p.events, m.cards);
  return (
    <>
      {!m.p.goals.length && <p>No goals yet. Set a daily or weekly target.</p>}
      {m.p.goals.map((g) => {
        const start = g.period === "Daily" ? m.today : monday(m.today),
          n = value(g, start),
          unit = g.metric === "Accuracy" ? "%" : "";
        const history = Array.from({ length: 12 }, (_, i) =>
          shift(start, -(i + 1) * (g.period === "Daily" ? 1 : 7)),
        ).filter(
          (d) => shift(d, g.period === "Daily" ? 0 : 6) >= m.date(g.created),
        );
        return (
          <article key={g.id}>
            <strong>
              {g.period} · {g.metric} · {g.subject || "All subjects"}
            </strong>
            <p>
              {g.paused
                ? "Paused"
                : (n ?? "—") +
                  unit +
                  " / " +
                  g.target +
                  unit +
                  (n !== null && n >= g.target ? " · Complete" : "")}
            </p>
            {!g.paused && (
              <progress aria-label={g.metric} value={n ?? 0} max={g.target} />
            )}
            {manage && (
              <>
                <div className="tools">
                  <button onClick={() => manage(g)}>Edit goal</button>
                  <button
                    disabled={m.busy}
                    onClick={() =>
                      m.save({
                        ...g,
                        action: "goal",
                        created: undefined,
                        paused: !g.paused,
                      })
                    }
                  >
                    {g.paused ? "Resume goal" : "Pause goal"}
                  </button>
                  <button
                    disabled={m.busy}
                    onClick={() =>
                      confirm("End this goal?") &&
                      m.save({ action: "end", id: g.id })
                    }
                  >
                    End goal
                  </button>
                </div>
                <details>
                  <summary>Past periods at current target</summary>
                  {!history.length && (
                    <p>History starts after the first period ends.</p>
                  )}
                  {history.map((d) => {
                    const score = value(g, d);
                    return (
                      <p key={d}>
                        {d} · {score ?? "—"}
                        {unit}{" "}
                        {score !== null && score >= g.target
                          ? "· Complete"
                          : ""}
                      </p>
                    );
                  })}
                </details>
              </>
            )}
          </article>
        );
      })}
    </>
  );
}
export function Goals({ m }: { m: Model }) {
  const [draft, set] = useState<Goal>(),
    [zone, change] = useState(m.zone),
    [personal, enable] = useState(m.p.preferences?.personalized !== 0);
  const run = streak(m.days, m.today);
  return (
    <>
      <p>
        Targets count the entire local day or week starting Monday. Pausing
        hides progress. History compares up to twelve previous periods with your
        current target.
      </p>
      <GoalList
        m={m}
        manage={(g) => {
          set(g);
          document.getElementById("goal")?.scrollIntoView();
        }}
      />
      <form
        id="goal"
        key={draft?.id || "new"}
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget,
            d = Object.fromEntries(new FormData(form));
          if (
            (await m.save({
              ...d,
              action: "goal",
              id: draft?.id,
              target: Number(d.target),
              paused: !!draft?.paused,
            })) !== undefined
          ) {
            form.reset();
            set(undefined);
          }
        }}
      >
        <h2>{draft ? "Edit target" : "New goal"}</h2>
        <label>
          Period
          <select name="period" defaultValue={draft?.period}>
            <option>Daily</option>
            <option>Weekly</option>
          </select>
        </label>
        <label>
          Metric
          <select name="metric" defaultValue={draft?.metric}>
            {metrics.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label>
          Target
          <input
            name="target"
            type="number"
            required
            min="1"
            max="100000"
            defaultValue={draft?.target}
          />
        </label>
        <label>
          Goal subject
          <select name="subject" defaultValue={draft?.subject}>
            <option value="">All subjects</option>
            {Array.from(
              new Set([
                ...group(m.cards, "subject").map((s) => s.name),
                ...subjects,
              ]),
            ).map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <button disabled={m.busy}>
          {draft ? "Update goal" : "Create goal"}
        </button>
        {draft && (
          <button type="button" onClick={() => set(undefined)}>
            Cancel
          </button>
        )}
      </form>
      <section>
        <h2>Study calendar</h2>
        <p>
          {run.current} days current · {run.longest} longest. A released
          session, recorded game or retry counts. A streak can continue from
          yesterday.
        </p>
        <Calendar m={m} />
      </section>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void m.save({ action: "settings", zone, personalized: personal });
        }}
      >
        <h2>Study preferences</h2>
        <label>
          Time zone
          <select value={zone} onChange={(e) => change(e.target.value)}>
            {Array.from(
              new Set([m.zone, "UTC", ...Intl.supportedValuesOf("timeZone")]),
            ).map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={personal}
            onChange={(e) => enable(e.target.checked)}
          />
          Suggest adaptive practice
        </label>
        <button disabled={m.busy}>Save preferences</button>
      </form>
    </>
  );
}
