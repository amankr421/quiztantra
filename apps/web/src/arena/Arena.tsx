import { PlayerReport } from "@/components/Community";
import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useParams, useNavigate, useLocation } from "react-router";
import {
  Swords,
  Users,
  ArrowUpRight,
  Trophy,
  Gamepad2,
  CalendarCheck,
  Flame,
  Check,
  Lock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Loading, Notice } from "@/components/ui/common";
import { api, useSession, useRetry } from "@/lib/session";
import {
  topics,
  counts,
  clocks,
  boards,
  subjects,
  rewards,
  type Rules,
  type Game,
  type Board,
  type Profile,
  type Listing,
} from "../../../../packages/validation/arena";
import { levels } from "../../../../packages/validation/studio";
import { Battle } from "./Battle";
import "./arena.css";

import { Arcade, Setup, Avatar } from "./Arcade";
import { modes } from "../../../../packages/validation/arcade";
export default function Arena() {
  const user = useSession(),
    { id } = useParams(),
    { hash } = useLocation();
  if (user.isPending) return <Loading />;
  if (!user.data)
    return (
      <section className="wrap sprint">
        <h1>Gaming Arena</h1>
        <p>
          Sign in to play a duel, host a group or take today’s challenge. Your
          public alias keeps your name private.
        </p>
        {hash && <p>Reopen your invitation after signing in.</p>}
        <Button asChild>
          <Link to="/login">Sign in</Link>
        </Button>
      </section>
    );
  return (
    <div className="wrap sprint" key={user.data.id}>
      {id === "creator" || id === "play" ? (
        <Setup creator={id === "creator"} />
      ) : id ? (
        <Battle key={id} id={id} />
      ) : (
        <Hub key={hash} invite={hash.slice(1)} />
      )}
    </div>
  );
}
const initial: Rules = {
  category: "Mathematics",
  topic: "Arithmetic",
  difficulty: "Easy",
  seconds: 15,
  count: 5,
  capacity: 2,
  public: false,
};
function pick(
  label: string,
  value: string | number,
  options: readonly (string | number)[],
  set: (value: string) => void,
) {
  return (
    <label>
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </label>
  );
}
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
function Hub({ invite }: { invite: string }) {
  const [rules, set] = useState(initial),
    [password, lock] = useState(""),
    [code, enter] = useState(invite),
    [secret, key] = useState(""),
    [mode, choose] = useState(invite ? "Join" : "Duel"),
    [kind, filter] = useState("All"),
    [offset, page] = useState(0);
  const navigate = useNavigate();
  const errors = useRef<HTMLDivElement>(null);
  const profile = useQuery({
    queryKey: ["arena", kind, offset],
    queryFn: () =>
      api<Profile>(
        "arena/profile?zone=" +
          encodeURIComponent(zone) +
          "&kind=" +
          kind +
          "&offset=" +
          offset,
      ),
    gcTime: 0,
    staleTime: 0,
  });
  const start = useMutation({
    mutationFn: ({ path, data }: { path: string; data: unknown }) =>
      api<Game>("arena/" + path, data),
    onError: () =>
      requestAnimationFrame(() =>
        errors.current?.scrollIntoView({ block: "center" }),
      ),
    onSuccess: (g) => navigate("/arena/" + g.code, { replace: !!invite }),
  });
  const { message, seconds } = useRetry(start.error);
  const busy = start.isPending || !!seconds;
  const p = profile.data;
  const { hash } = useLocation();
  const ready = !!p;
  useEffect(() => {
    if (ready && hash === "#daily")
      document.getElementById("daily")?.scrollIntoView({ block: "center" });
  }, [hash, ready]);
  if (!p)
    return profile.error ? (
      <Notice urgent>
        {profile.error.message}{" "}
        <button onClick={() => profile.refetch()}>Retry</button>
      </Notice>
    ) : (
      <Loading />
    );
  const played = p.wins + p.losses + p.draws;
  const join = (id: string, password = "") =>
    start.mutate({
      path: "move",
      data: { id, input: { action: "join", password } },
    });
  function change(m: string) {
    choose(m);
    set({ ...rules, capacity: m === "Duel" ? 2 : 6 });
    start.reset();
    lock("");
    key("");
  }
  function room(r: Listing, resume: boolean) {
    const d = r.config;
    return (
      <div className="ar-row" key={r.code}>
        <div>
          <b>
            {d.spec
              ? d.spec.title + " · " + d.topic
              : d.capacity === 1
                ? "Daily Challenge"
                : d.topic + " · " + d.difficulty}
          </b>
          <p>
            {r.phase} · {r.seats}/{d.capacity} · {d.count} × {d.seconds}s
          </p>
        </div>
        {resume ? (
          <Link to={"/arena/" + r.code}>Open ↗</Link>
        ) : (
          <Button
            size="compact"
            variant="outline"
            disabled={busy}
            onClick={() => {
              if (r.locked) {
                change("Join");
                enter(r.code);
                document.getElementById("setup")?.scrollIntoView();
              } else join(r.code);
            }}
          >
            {!!r.locked && <Lock size={16} />}Join
          </Button>
        )}
      </div>
    );
  }
  return (
    <>
      <header className="ar-title">
        <div>
          <span className="ar-kicker">QuizTantra / Play</span>
          <h1>
            <Gamepad2 aria-hidden="true" />
            Gaming Arena
          </h1>
        </div>
        <div>
          <b>
            <Avatar name={p.avatar} />
            {p.alias} · Level {1 + Math.floor(p.xp / rewards.level)}
          </b>
          <progress
            aria-label="Level progress"
            value={p.xp % rewards.level}
            max={rewards.level}
          />
          <p>
            {p.xp} XP · {rewards.level - (p.xp % rewards.level)} to next level
          </p>
        </div>
      </header>
      <Arcade p={p} />
      {p.active.length > 0 && (
        <section>
          <h2>Back in play</h2>
          {p.active.map((r) => room(r, true))}
        </section>
      )}
      <div className="ar-grid">
        <div>
          <section id="setup">
            <h2>Play together</h2>
            <div className="ar-tabs">
              {["Duel", "Group", "Join"].map((m, i) => (
                <button
                  key={m}
                  aria-pressed={m === mode}
                  onClick={() => change(m)}
                >
                  {
                    [
                      <Swords key="s" />,
                      <Users key="u" />,
                      <ArrowUpRight key="a" />,
                    ][i]
                  }
                  {["1 vs 1", "Multiplayer", "Join room"][i]}
                </button>
              ))}
            </div>
            {mode === "Join" ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  join(code, secret);
                }}
              >
                <label>
                  Room code
                  <input
                    required
                    value={code}
                    maxLength={32}
                    onChange={(e) => enter(e.target.value)}
                  />
                </label>
                <label>
                  Room password if required
                  <input
                    type="password"
                    maxLength={80}
                    value={secret}
                    onChange={(e) => key(e.target.value)}
                  />
                </label>
                <Button disabled={busy}>Enter room</Button>
              </form>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  start.mutate({
                    path: "create",
                    data: { rules, password, match: false },
                  });
                }}
              >
                <div className="ar-fields">
                  {pick(
                    "Category",
                    rules.category,
                    Object.keys(topics),
                    (v) => {
                      const category = v as keyof typeof topics;
                      set({ ...rules, category, topic: topics[category][0] });
                    },
                  )}
                  {pick(
                    "Topic",
                    rules.topic,
                    topics[rules.category as keyof typeof topics],
                    (topic) => set({ ...rules, topic }),
                  )}
                  {pick("Difficulty", rules.difficulty, levels, (v) =>
                    set({ ...rules, difficulty: v as Rules["difficulty"] }),
                  )}
                  {pick("Questions", rules.count, counts, (v) =>
                    set({ ...rules, count: +v }),
                  )}
                  {pick("Seconds per question", rules.seconds, clocks, (v) =>
                    set({ ...rules, seconds: +v }),
                  )}
                  {pick(
                    "Visibility",
                    rules.public ? "Public" : "Private",
                    ["Private", "Public"],
                    (v) => set({ ...rules, public: v === "Public" }),
                  )}
                  {mode === "Group" &&
                    pick(
                      "Player limit",
                      rules.capacity,
                      Array.from({ length: 23 }, (_, i) => i + 3),
                      (v) => set({ ...rules, capacity: +v }),
                    )}
                  <label>
                    Optional password
                    <input
                      type="password"
                      autoComplete="new-password"
                      maxLength={80}
                      value={password}
                      onChange={(e) => lock(e.target.value)}
                    />
                  </label>
                </div>
                <div className="ar-actions">
                  <Button disabled={busy}>
                    Create battle <ArrowUpRight />
                  </Button>
                  {!password && (
                    <Button
                      variant="outline"
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        start.mutate({
                          path: "create",
                          data: {
                            rules: { ...rules, public: true },
                            password: "",
                            match: true,
                          },
                        })
                      }
                    >
                      Find public match
                    </Button>
                  )}
                </div>
                {!password && (
                  <p>
                    Find a match joins a compatible room or opens a public lobby
                    with these rules.
                  </p>
                )}
              </form>
            )}
            <div ref={errors}>
              {message && <Notice urgent>{message}</Notice>}
            </div>
          </section>
          <section>
            <div className="ar-row">
              <h2>Public rooms</h2>
              <Button
                variant="ghost"
                size="compact"
                onClick={() => profile.refetch()}
              >
                Refresh
              </Button>
            </div>
            {p.open
              .filter((r) => !p.active.some((a) => a.code === r.code))
              .map((r) => room(r, false))}
            {p.open.every((r) => p.active.some((a) => a.code === r.code)) && (
              <p>
                No open seats right now. Start a public match to invite others.
              </p>
            )}
          </section>
        </div>
        <aside>
          <section className="ar-daily" id="daily" tabIndex={-1}>
            <span className="ar-kicker">{p.today} / UTC</span>
            <h2>
              <CalendarCheck />
              Daily Challenge
            </h2>
            <p>
              {p.daily.topic} · {p.daily.difficulty} · {p.daily.count} ×{" "}
              {p.daily.seconds}s
            </p>
            <p>
              One ranked run each day. Resets at midnight UTC. Answer every
              question for {rewards.daily} XP. Replays are unranked.
            </p>
            <Button
              disabled={busy}
              onClick={() => start.mutate({ path: "daily", data: {} })}
            >
              {p.played
                ? "Practise again"
                : p.active.some(
                      (x) => !x.config.spec && x.config.capacity === 1,
                    )
                  ? "Resume challenge"
                  : "Play daily"}
            </Button>
          </section>
          <section>
            <h2>Your record</h2>
            <div className="ar-stats">
              {[
                ["Battles", played],
                [
                  "Win rate",
                  played ? Math.round((100 * p.wins) / played) + "%" : "—",
                ],
                ["Accuracy", played ? p.accuracy + "%" : "—"],
                ["Wins", p.wins],
                ["Losses", p.losses],
                ["Draws", p.draws],
              ].map(([k, v]) => (
                <div key={k}>
                  <strong>{v}</strong>
                  {k}
                </div>
              ))}
            </div>
            <h3>
              <Flame /> {p.streak} day streak
            </h3>
            <p>
              Best {p.longest} · {p.days} learning days · {p.questions}{" "}
              questions practised
            </p>
            <h3>Achievements</h3>
            {p.badges.length ? (
              <div className="ar-badges">
                {p.badges.map((b) => (
                  <span className="ar-earned" key={b}>
                    <Check size={16} />
                    {b}
                  </span>
                ))}
              </div>
            ) : (
              <p>
                Complete a practice session or battle to earn your first badge.
              </p>
            )}
            <details>
              <summary>How XP works</summary>
              <p>
                Earn {rewards.correct} XP per correct new practice question and{" "}
                {rewards.practice} for a session with new answers. Battles pay{" "}
                {rewards.battle} XP plus {rewards.win} for winning when you and
                a rival each answer at least half. Learning days reset at
                midnight in {zone}.
              </p>
              <Link to="/practice">Practice Studio ↗</Link>
            </details>
          </section>
        </aside>
      </div>
      <div className="ar-grid">
        <section>
          <h2>Activity & history</h2>
          {pick(
            "Show",
            kind,
            [
              "All",
              "Battle",
              "Daily",
              "Practice",
              ...modes,
              ...modes.map((m) => "Custom " + m),
            ],
            (v) => {
              filter(v);
              page(0);
            },
          )}
          {!p.history.length && (
            <p>Completed games and practice rewards will appear here.</p>
          )}
          {p.history.map((h) => (
            <div className="ar-row" key={h.event}>
              <div>
                <b>
                  {h.kind === "Battle" ||
                  h.kind === "Daily" ||
                  h.kind === "Replay" ||
                  h.kind === "Practice"
                    ? h.category
                    : h.kind}{" "}
                  · {h.outcome}
                </b>
                <p>
                  {h.day} · {h.hits}/{h.total} · +{h.xp} XP
                </p>
              </div>
              <Link
                to={
                  h.kind === "Practice"
                    ? "/practice/session/" + h.event
                    : "/arena/" + h.event
                }
              >
                Review ↗
              </Link>
            </div>
          ))}
          <Pager {...{ offset, page, more: p.more }} />
        </section>
        <Ranks />
      </div>
    </>
  );
}
function Pager({
  offset,
  page,
  more,
}: {
  offset: number;
  page: (n: number) => void;
  more: boolean;
}) {
  return (
    <div className="ar-actions">
      {offset > 0 && (
        <Button variant="outline" onClick={() => page(offset - 10)}>
          Previous
        </Button>
      )}
      {more && (
        <Button variant="outline" onClick={() => page(offset + 10)}>
          Next
        </Button>
      )}
    </div>
  );
}
export function Ranks() {
  const [type, change] = useState("Daily"),
    [offset, page] = useState(0);
  const board = useQuery({
    queryKey: ["rank", type, offset],
    queryFn: () =>
      api<Board>(
        "arena/board?type=" + encodeURIComponent(type) + "&offset=" + offset,
      ),
    gcTime: 0,
    staleTime: 0,
  });
  const unit = modes.some((m) => m === type || "Custom " + m === type)
    ? "points"
    : type === "Battles"
      ? "wins"
      : type === "Daily Challenge"
        ? "correct"
        : subjects.some((x) => x === type)
          ? "subject XP"
          : "XP";
  return (
    <section>
      <h2>
        <Trophy /> Leaderboards
      </h2>
      {pick("Ranking", type, boards, (v) => {
        change(v);
        page(0);
      })}
      <p>
        Most {unit} first. Ties use earliest qualifying activity, then alias.
        UTC periods start at midnight, weeks on Monday.
      </p>
      {board.error ? (
        <Notice urgent>{board.error.message}</Notice>
      ) : !board.data ? (
        <p>Loading…</p>
      ) : (
        <>
          <b>
            Your position{" "}
            {board.data.mine ? "#" + board.data.mine : "· Unranked"}
          </b>
          {board.data.rows.map((r) => (
            <div className="ar-row" key={r.alias}>
              <span>
                #{r.position}　{r.alias}
                <PlayerReport alias={r.alias} />
              </span>
              <b>
                {r.points} {unit}
              </b>
            </div>
          ))}
          {!board.data.rows.length && <p>No scores here yet.</p>}
          <Pager {...{ offset, page, more: board.data.more }} />
        </>
      )}
    </section>
  );
}
