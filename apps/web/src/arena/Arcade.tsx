import { ContentLanguage } from "@/components/ContentLanguage";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Swords,
  Zap,
  Heart,
  Calculator,
  LayoutGrid,
  Binary,
  SpellCheck,
  Code,
  Cat,
  Rocket,
  Leaf,
  Crown,
  Fish,
  Bird,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Loading, Notice } from "@/components/ui/common";
import { api, useSession } from "@/lib/session";
import {
  modes,
  avatars,
  rapid,
  word,
  memory,
  survival,
  truth,
  coding,
  totalClock,
  soloOnly,
  compatibility,
  type Mode,
  type Catalog,
  type Settings,
  type Blueprint,
  type Draft,
} from "../../../../packages/validation/arcade";
import {
  levels,
  blankQuestion,
  question,
  issue,
  type Question,
} from "../../../../packages/validation/studio";
import type { Game, Profile } from "../../../../packages/validation/arena";
import "./arcade.css";
const symbols = [
  Swords,
  Zap,
  Heart,
  Calculator,
  LayoutGrid,
  Binary,
  SpellCheck,
  Code,
];
const descriptions = [
  "Face rivals on the same questions.",
  "Chain answers before the buzzer.",
  "Keep three lives through tougher rounds.",
  "Race through exact mental calculations.",
  "Flip tiles and connect related ideas.",
  "Decide whether each claim holds.",
  "Untangle letters using optional clues.",
  "Read, debug and predict the output.",
];
export function Avatar({ name }: { name?: string }) {
  const Icon =
    ({ Cat, Rocket, Leaf, Crown, Fish, Bird } as Record<string, typeof Cat>)[
      name ?? "Rocket"
    ] ?? Rocket;
  return <Icon aria-hidden size={20} />;
}
function select(
  label: string,
  current: string | number,
  values: readonly (number | string)[],
  set: (s: string) => void,
) {
  return (
    <label>
      {label}
      <select
        aria-label={label}
        value={current}
        onChange={(e) => set(e.target.value)}
      >
        {values.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
export function Arcade({ p }: { p: Profile }) {
  const [name, set] = useState(p.alias.startsWith("Player ") ? "" : p.alias),
    [avatar, pick] = useState(p.avatar),
    [error, fail] = useState("");
  return (
    <>
      <details>
        <summary>Gaming profile · {p.alias}</summary>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api("arena/identity", { name, avatar });
              location.reload();
            } catch (e) {
              fail((e as Error).message);
            }
          }}
        >
          <label>
            Gaming name
            <input
              required
              pattern="[A-Za-z][A-Za-z0-9_]{2,19}"
              value={name}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <p>3–20 letters, digits or underscores. Start with a letter.</p>
          <div className="ar-actions">
            {avatars.map((a) => (
              <button
                type="button"
                aria-label={a}
                key={a}
                aria-pressed={avatar === a}
                onClick={() => pick(a)}
              >
                <Avatar name={a} />
              </button>
            ))}
            <Button>Save profile</Button>
          </div>
          {error && <Notice urgent>{error}</Notice>}
        </form>
      </details>
      <div className="arc-strip">
        <h2>Choose your game</h2>
        <Button asChild>
          <Link to="/arena/creator">
            <Plus /> Custom Game Creator
          </Link>
        </Button>
      </div>
      <div className="arc-cards">
        {modes.map((m, i) => {
          const Icon = symbols[i]!,
            r = p.records.find((x) => x.mode === m && !x.custom),
            custom = p.records.find((x) => x.mode === m && x.custom);
          return (
            <article key={m}>
              <Icon />
              <h3>{m === survival ? "Survival Mode" : m}</h3>
              <p>{descriptions[i]}</p>
              <small>{soloOnly(m) ? "Solo" : "Solo · Duel · Group"}</small>
              <b>
                Best {r?.best ?? "—"} · {r?.plays ?? 0} plays
                {r?.wins ? " · " + r.wins + " wins" : ""}
              </b>
              {custom && (
                <small>
                  Custom best {custom.best} · {custom.plays} plays
                </small>
              )}
              <Button variant="outline" asChild>
                <Link aria-label={"Play " + m} to={"/arena/play?game=" + i}>
                  Play
                </Link>
              </Button>
            </article>
          );
        })}
      </div>
    </>
  );
}
type Source = Catalog["sources"][number];
const base: Settings = {
  mode: "Quiz Battle",
  category: "Mathematics",
  topic: "Arithmetic",
  difficulty: "Easy",
  seconds: 15,
  count: 5,
  lives: 3,
  negative: 0,
  positive: 1,
  capacity: 1,
  public: false,
  shuffle: true,
  mix: true,
  instant: true,
};
function available(c: Catalog, m: Mode) {
  return c.topics.filter((t) =>
    t.category === "Reviewed"
      ? m === memory || m === word
        ? t.type === "short" && (m !== memory || t.size >= 4)
        : m === truth
          ? t.type === "boolean"
          : m === coding
            ? t.type === "code"
            : m === "Math Rush"
              ? t.type === "math"
              : t.type !== "short"
      : m === memory || m === word
        ? t.type === "Pairs" &&
          (m !== word || !["History", "Mathematics"].includes(t.category))
        : m === coding
          ? t.type === "Code"
          : m === "Math Rush"
            ? t.type === "Math"
            : m === truth
              ? t.type !== "Code"
              : m === survival
                ? t.size === 60
                : true,
  );
}
function init(mode: Mode, c: Catalog): Settings {
  const t = available(c, mode)[0]!;
  return {
    ...base,
    mode,
    category: t.category,
    topic: t.topic,
    seconds: totalClock(mode) ? 60 : 15,
    count:
      mode === memory
        ? 4
        : mode === coding
          ? 6
          : mode === rapid || mode === survival
            ? t.size
            : 5,
  };
}
export function Setup({ creator }: { creator: boolean }) {
  const catalog = useQuery({
    queryKey: ["arc-catalog"],
    queryFn: () => api<Catalog>("arena/catalog"),
    gcTime: 0,
  });
  return (
    <>
      <Link to="/arena">← Gaming Arena</Link>
      {catalog.data ? (
        <Workshop
          c={catalog.data}
          creator={creator}
          refresh={() => catalog.refetch()}
        />
      ) : catalog.error ? (
        <Notice urgent>{catalog.error.message}</Notice>
      ) : (
        <Loading />
      )}
    </>
  );
}
function Workshop({
  c,
  creator,
  refresh,
}: {
  c: Catalog;
  creator: boolean;
  refresh: () => void;
}) {
  const loc = useLocation(),
    navigate = useNavigate(),
    user = useSession().data;
  const route = loc.state?.source;
  const initial =
    modes[Number(new URLSearchParams(loc.search).get("game"))] ?? modes[0];
  const [s, set] = useState(() => init(initial, c)),
    [title, label] = useState(""),
    [description, describe] = useState(""),
    [items, replace] = useState<Question[]>([]),
    [saved, save] = useState<Draft>(),
    [preview, show] = useState(false),
    [password, lock] = useState(""),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [text, paste] = useState(""),
    [checked, check] = useState(false),
    [editing, edit] = useState<number>(),
    [review, inspect] = useState<Draft>();
  const moderator = user?.mfa && user.permissions.includes("content.review");
  const queue = useQuery({
    queryKey: ["game-queue"],
    enabled: !!moderator && creator,
    queryFn: () => api<Catalog["drafts"]>("arena/queue"),
    gcTime: 0,
  });
  const m = s.mode,
    pair = m === memory,
    letters = m === word,
    tf = m === truth;
  const language =
    s.category === "Reviewed"
      ? (c.topics.find((t) => t.topic === s.topic && t.category === s.category)
          ?.language ?? "")
      : "";
  const choices = available(c, m)
    .map((t) => {
      if (t.category !== "Reviewed" || m === survival) return t;
      const min = m === memory ? 4 : 1;
      const difficulty = levels.find((level) => (t[level] ?? 0) >= min);
      const preferred =
        (t[s.difficulty] ?? 0) >= min ? s.difficulty : difficulty;
      return { ...t, size: preferred ? (t[preferred] ?? 0) : 0 };
    })
    .filter((t) => t.size > 0);
  function validLevel(t: Catalog["topics"][number]) {
    if (
      t.category !== "Reviewed" ||
      m === survival ||
      (t[s.difficulty] ?? 0) >= (m === memory ? 4 : 1)
    )
      return s.difficulty;
    return (
      levels.find((level) => (t[level] ?? 0) >= (m === memory ? 4 : 1)) ??
      s.difficulty
    );
  }
  const topics = choices.filter(
      (t) => t.category !== "Reviewed" || t.language === language,
    ),
    entry = topics.find((t) => t.topic === s.topic);
  const doc: Blueprint = { settings: s, title, description, items };
  const dirty =
    !saved ||
    saved.doc.title !== title ||
    saved.doc.description !== description ||
    saved.doc.settings !== s ||
    saved.doc.items !== items;
  function update(p: Partial<Settings>) {
    set({ ...s, ...p });
    show(false);
  }
  async function run(fn: () => Promise<unknown>) {
    if (busy) return;
    wait(true);
    fail("");
    try {
      await fn();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      wait(false);
    }
  }
  function open(d: Draft, copy = false) {
    save(copy ? undefined : d);
    label(d.doc.title + (copy ? " copy" : ""));
    describe(d.doc.description);
    set(d.doc.settings);
    replace(d.doc.items);
    show(false);
    check(false);
    edit(undefined);
    lock("");
  }
  function add(qs: Question[]) {
    const all =
      editing === undefined
        ? [...items, ...qs]
        : items.map((q, i) => (i === editing ? qs[0]! : q));
    if (editing !== undefined && qs.length > 1)
      throw Error("Finish editing first.");
    if (all.length > 60) throw Error("Select up to 60 items.");
    const problem = compatibility(m, all);
    if (problem) throw Error(problem);
    replace(all);
    edit(undefined);
    check(false);
    update({ count: pair ? Math.min(8, all.length) : all.length });
  }
  function source(src: unknown) {
    return run(async () =>
      add(
        await api<Question[]>("arena/import", { source: src, reviewed: true }),
      ),
    );
  }
  function play(solo: boolean) {
    return run(async () => {
      const game = await api<Game>("arena/launch", {
        source: creator
          ? { id: saved!.id, version: saved!.version, solo }
          : { settings: s },
        password,
      });
      navigate("/arena/" + game.code);
    });
  }
  const original = editing === undefined ? undefined : items[editing];
  const problem = compatibility(m, items);
  const msg = error ? <Notice urgent>{error}</Notice> : null;
  return (
    <div className="arc-setup">
      <h1>{creator ? "Custom Game Creator" : m}</h1>
      <p>
        {creator
          ? "Custom scores stay separate from official rankings. Private games need no publication."
          : descriptions[modes.indexOf(m)] +
            " Official · First scoring run of the UTC day earns 5 XP per hit, up to 50."}
      </p>
      {creator && (
        <>
          <section>
            <h2>Saved games</h2>
            {!c.drafts.length && <p>Save your first game to reuse it here.</p>}
            {c.drafts.map((d) => (
              <div className="ar-row" key={d.id}>
                <b>
                  {d.title} · v{d.version} · {d.status}
                </b>
                {["Edit", "Duplicate", "Archive"].map((a) => (
                  <Button
                    key={a}
                    variant="outline"
                    size="compact"
                    disabled={busy}
                    onClick={() =>
                      run(async () => {
                        if (a === "Archive") {
                          await api("arena/archive", {
                            id: d.id,
                            version: d.version,
                          });
                          if (saved?.id === d.id) save(undefined);
                          refresh();
                        } else
                          open(
                            await api<Draft>("arena/design/" + d.id),
                            a === "Duplicate",
                          );
                      })
                    }
                  >
                    {a}
                  </Button>
                ))}
              </div>
            ))}
            {moderator &&
              queue.data?.map((d) => (
                <Button
                  key={d.id}
                  onClick={() =>
                    run(async () =>
                      inspect(await api<Draft>("arena/queue/" + d.id)),
                    )
                  }
                >
                  Review {d.title}
                </Button>
              ))}
            {review && (
              <>
                <Preview doc={review.doc} />
                {["Approved", "Rejected"].map((status) => (
                  <Button
                    key={status}
                    onClick={() =>
                      run(async () => {
                        const reason = prompt("Reason for this decision");
                        if (!reason) return;
                        await api("arena/decision", {
                          reason,
                          id: review.id,
                          version: review.version,
                          status,
                        });
                        inspect(undefined);
                        await queue.refetch();
                      })
                    }
                  >
                    {status}
                  </Button>
                ))}
              </>
            )}
          </section>
          <section>
            <h2>Game details</h2>
            <label>
              Game title
              <input
                maxLength={90}
                value={title}
                onChange={(e) => label(e.target.value)}
              />
            </label>
            <label>
              Description
              <textarea
                maxLength={500}
                value={description}
                onChange={(e) => describe(e.target.value)}
              />
            </label>
            {select("Game type", m, modes, (v) => {
              set(init(v as Mode, c));
              show(false);
              edit(undefined);
            })}
          </section>
        </>
      )}
      <section>
        <h2>{creator ? "Built-in source" : "Choose a subject"}</h2>
        <div className="ar-fields">
          {select(
            "Category",
            s.category,
            [...new Set(topics.map((t) => t.category))],
            (category) => {
              const t = topics.find((x) => x.category === category)!;
              update({
                category,
                difficulty: validLevel(t),
                topic: t.topic,
                count: creator
                  ? s.count
                  : m === rapid || m === survival
                    ? t.size
                    : Math.min(s.count, t.size),
              });
            },
          )}
          {s.category === "Reviewed" && (
            <ContentLanguage
              value={language}
              set={(lang) => {
                const first = choices.find(
                  (t) => t.category === "Reviewed" && t.language === lang,
                );
                if (!first) {
                  fail(
                    "No published questions for this language and game yet.",
                  );
                  return;
                }
                fail("");
                update({
                  topic: first.topic,
                  difficulty: validLevel(first),
                  count: creator
                    ? s.count
                    : m === rapid || m === survival
                      ? first.size
                      : Math.min(s.count, first.size),
                });
              }}
            />
          )}
          {select(
            "Topic",
            s.topic,
            topics.filter((t) => t.category === s.category).map((t) => t.topic),
            (topic) => {
              const t = topics.find((x) => x.topic === topic)!;
              update({
                topic,
                difficulty: validLevel(t),
                count: creator
                  ? s.count
                  : m === rapid || m === survival
                    ? t.size
                    : Math.min(s.count, t.size),
              });
            },
          )}
          {m !== survival &&
            (s.category === "Reviewed" ||
              (m !== coding && m !== word && m !== memory)) &&
            select(
              "Difficulty",
              s.difficulty,
              s.category === "Reviewed"
                ? levels.filter(
                    (level) => (entry?.[level] ?? 0) >= (m === memory ? 4 : 1),
                  )
                : levels,
              (difficulty) => {
                const level = difficulty as Settings["difficulty"];
                const size = entry?.[level] ?? s.count;
                update({
                  difficulty: level,
                  count:
                    s.category !== "Reviewed" || creator
                      ? s.count
                      : m === rapid
                        ? size
                        : m === memory
                          ? 4
                          : Math.min(s.count, size),
                });
              },
            )}
        </div>
        <p>
          {entry?.size ?? 0} available here. For longer games choose a larger
          topic or add your own content.
        </p>
        {creator && (
          <Button
            variant="outline"
            disabled={!entry || busy}
            onClick={() =>
              run(async () =>
                add(
                  await api<Question[]>("arena/import", {
                    settings: {
                      ...s,
                      public: false,
                      count: Math.min(entry!.size, pair ? 4 : 5),
                    },
                  }),
                ),
              )
            }
          >
            Add built-in set
          </Button>
        )}
      </section>
      {creator && (
        <>
          <section>
            <h2>Content · {items.length}</h2>
            {route && (
              <Button disabled={busy} onClick={() => source(route)}>
                Import selected content
              </Button>
            )}
            <details>
              <summary>My bank, quizzes and AI drafts</summary>
              {c.sources.map((x: Source) => (
                <div className="ar-row" key={x.id}>
                  {x.kind} · {x.title}
                  <button
                    disabled={busy}
                    onClick={() =>
                      source(
                        x.kind === "Bank"
                          ? { kind: "Bank", ids: [x.id] }
                          : x.kind === "AI"
                            ? {
                                kind: "AI",
                                id: x.id,
                                version: x.version,
                                selected: Array.from(
                                  { length: x.size },
                                  (_, i) => i,
                                ),
                              }
                            : { kind: "Quiz", id: x.id },
                      )
                    }
                  >
                    Import
                  </button>
                </div>
              ))}
              {!c.sources.length && (
                <p>Save content in Quiz Studio or AI Studio first.</p>
              )}
            </details>
            {!pair && !letters && (
              <details>
                <summary>Paste MCQs or import CSV / XLSX</summary>
                <p>
                  Use the Question Bank column format or paste blocks separated
                  by blank lines.
                </p>
                <textarea
                  aria-label="MCQ text"
                  value={text}
                  placeholder={
                    "Question\nA. First\nB. Second\nAnswer: A\nExplanation: Reason"
                  }
                  onChange={(e) => paste(e.target.value)}
                />
                <Button
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      add(
                        (await import("../studio/imports")).parseRows(
                          "txt",
                          text,
                          1,
                        ),
                      );
                      paste("");
                    })
                  }
                >
                  Import text
                </Button>
                <label>
                  Import file
                  <input
                    type="file"
                    accept=".csv,.xlsx"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file)
                        void run(async () => {
                          if (file.size > 500000)
                            throw Error("Choose a file under 500 KB.");
                          const ext = file.name.split(".").pop()!.toLowerCase();
                          add(
                            (await import("../studio/imports")).parseRows(
                              ext,
                              ext === "xlsx"
                                ? new Uint8Array(await file.arrayBuffer())
                                : await file.text(),
                              1,
                            ),
                          );
                        });
                    }}
                  />
                </label>
              </details>
            )}
            <form
              key={m + "-" + editing + "-" + items.length}
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget),
                  field = (k: string) => String(data.get(k) ?? "").trim();
                void run(async () => {
                  const options = tf
                    ? ["True", "False"]
                    : pair || letters
                      ? []
                      : field("options")
                          .split("\n")
                          .map((x) => x.trim());
                  const q = question.safeParse({
                    ...blankQuestion(),
                    title: field("title"),
                    code: field("code"),
                    difficulty: s.difficulty,
                    options,
                    type: pair || letters ? "short" : tf ? "boolean" : "single",
                    answers: letters
                      ? field("answer").split("|")
                      : [field("answer")],
                    explanation:
                      field("why") || field("title") + " — " + field("answer"),
                  });
                  if (!q.success) throw Error(issue(q.error));
                  add([q.data]);
                });
              }}
            >
              <label>
                {pair ? "Term" : letters ? "Hint" : tf ? "Statement" : "Prompt"}
                <input name="title" required defaultValue={original?.title} />
              </label>
              {m === coding && (
                <label>
                  Code
                  <textarea
                    required
                    name="code"
                    defaultValue={original?.code}
                  />
                </label>
              )}
              {!pair && !letters && !tf && (
                <label>
                  Choices, one per line
                  <textarea
                    required
                    name="options"
                    defaultValue={original?.options.join("\n")}
                  />
                </label>
              )}
              <label>
                {pair
                  ? "Definition"
                  : letters
                    ? "Word · separate anagrams with |"
                    : tf
                      ? "Correct value"
                      : "Correct option text"}
                {tf ? (
                  <select name="answer" defaultValue={original?.answers[0]}>
                    <option>True</option>
                    <option>False</option>
                  </select>
                ) : (
                  <input
                    required
                    name="answer"
                    defaultValue={original?.answers.join("|")}
                  />
                )}
              </label>
              {!pair && !letters && (
                <label>
                  Explanation
                  <input
                    name="why"
                    required
                    defaultValue={original?.explanation}
                  />
                </label>
              )}
              <Button disabled={busy}>
                {original ? "Apply changes" : "Add item"}
              </Button>
              {original && (
                <button type="button" onClick={() => edit(undefined)}>
                  Cancel edit
                </button>
              )}
            </form>
            {items.map((q, i) => (
              <div className="ar-row" key={i}>
                <span>
                  {i + 1}. {q.title}
                </span>
                <button onClick={() => edit(i)}>Edit item</button>
                <button
                  onClick={() => {
                    replace(items.filter((_, j) => i !== j));
                    edit(undefined);
                    update({
                      count: Math.max(1, Math.min(s.count, items.length - 1)),
                    });
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
            {problem && <Notice urgent>{problem}</Notice>}
            {msg}
          </section>
        </>
      )}
      <section>
        <h2>Rules</h2>
        <p>
          {soloOnly(m)
            ? "Solo game."
            : "Choose one player for solo play or two to 25 for a lobby. Passwords apply only to the next room."}
        </p>
        <div className="ar-fields">
          {creator && (
            <>
              <label>
                Game category
                <input
                  value={s.category}
                  onChange={(e) => update({ category: e.target.value })}
                />
              </label>
              <label>
                Game topic
                <input
                  value={s.topic}
                  onChange={(e) => update({ topic: e.target.value })}
                />
              </label>
            </>
          )}
          {!soloOnly(m) &&
            select(
              "Players",
              s.capacity,
              [1, ...Array.from({ length: 24 }, (_, i) => i + 2)],
              (v) => update({ capacity: +v, public: false }),
            )}
          {s.capacity > 1 && (
            <>
              {select(
                "Visibility",
                s.public ? "Public" : "Private",
                ["Private", "Public"],
                (v) => update({ public: v === "Public" }),
              )}
              <label>
                Optional password
                <input
                  type="password"
                  value={password}
                  autoComplete="new-password"
                  maxLength={80}
                  onChange={(e) => lock(e.target.value)}
                />
              </label>
            </>
          )}
          {(creator || (m !== rapid && m !== survival)) &&
            select(
              pair ? "Pairs" : "Question count",
              s.count,
              pair
                ? creator
                  ? [2, 3, 4, 5, 6, 7, 8]
                  : [4, 6, 8].filter((n) => n <= (entry?.size ?? 0))
                : Array.from(
                    {
                      length: creator ? Math.max(items.length, 1) : entry!.size,
                    },
                    (_, i) => i + 1,
                  ),
              (v) => update({ count: +v }),
            )}
          {select(
            totalClock(m) ? "Total seconds" : "Seconds per question",
            s.seconds,
            totalClock(m) ? [30, 60, 90, 120] : [5, 10, 15, 20, 30, 45, 60, 90],
            (v) => update({ seconds: +v }),
          )}
          {creator &&
            m === survival &&
            select("Lives", s.lives, [1, 2, 3, 4, 5], (v) =>
              update({ lives: +v }),
            )}
          {creator &&
            !pair &&
            (["positive", "negative"] as const).map((k) => (
              <label key={k}>
                {k === "positive" ? "Correct marks" : "Penalty"}
                <input
                  type="number"
                  step=".01"
                  min="0"
                  max="100"
                  value={s[k]}
                  onChange={(e) => update({ [k]: +e.target.value })}
                />
              </label>
            ))}
          {creator && (
            <>
              {select(
                "Shuffle questions",
                s.shuffle ? "Yes" : "No",
                ["Yes", "No"],
                (v) => update({ shuffle: v === "Yes" }),
              )}
              {!pair &&
                !letters &&
                !tf &&
                select(
                  "Shuffle choices",
                  s.mix ? "Yes" : "No",
                  ["Yes", "No"],
                  (v) => update({ mix: v === "Yes" }),
                )}
              {!pair &&
                select(
                  "Feedback",
                  s.instant ? "Round" : "End",
                  ["Round", "End"],
                  (v) => update({ instant: v === "Round" }),
                )}
            </>
          )}
        </div>
        {creator ? (
          <>
            <Button variant="outline" onClick={() => show(!preview)}>
              Preview game
            </Button>
            {preview && (
              <>
                <Preview doc={doc} />
                <label className="arc-check">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => check(e.target.checked)}
                  />
                  I reviewed the questions, answers and explanations.
                </label>
                <Button
                  disabled={
                    !checked ||
                    !!problem ||
                    !title.trim() ||
                    !items.length ||
                    busy
                  }
                  onClick={() =>
                    run(async () => {
                      const d = await api<Draft>("arena/design", {
                        id: saved?.id ?? crypto.randomUUID(),
                        version: saved?.version ?? 0,
                        doc,
                        reviewed: true,
                      });
                      open(d);
                      refresh();
                    })
                  }
                >
                  Save game
                </Button>
              </>
            )}
            {saved && !dirty && (
              <>
                <p>
                  Saved v{saved.version} · {saved.status}
                  {saved.status === "Pending"
                    ? " · Public rooms need separate moderator approval."
                    : ""}
                </p>
                <Button disabled={busy} onClick={() => play(true)}>
                  Play privately
                </Button>
                {s.capacity > 1 && (
                  <Button
                    disabled={busy || (s.public && saved.status !== "Approved")}
                    onClick={() => play(false)}
                  >
                    Host game
                  </Button>
                )}
              </>
            )}
          </>
        ) : (
          <Button disabled={busy} onClick={() => play(false)}>
            {s.capacity === 1 ? "Start game" : "Host game"}
          </Button>
        )}
        {msg}
      </section>
    </div>
  );
}
function Preview({ doc }: { doc: Blueprint }) {
  return (
    <div>
      <h3>{doc.title}</h3>
      <p>{doc.description}</p>
      {doc.items.map((q, i) => (
        <article key={i}>
          <b>
            {i + 1}. {q.title}
          </b>
          {q.code && <pre>{q.code}</pre>}
          {q.options.join(" · ")}
          <p>Answer · {q.answers.join(" / ")}</p>
          {q.explanation}
        </article>
      ))}
    </div>
  );
}
