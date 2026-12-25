import { useState, useEffect } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { useTheme } from "@/hooks/useTheme";
import { api, useSession } from "@/lib/session";
import { Loading, Notice } from "@/components/ui/common";
import { Run } from "../studio/Controls";
import { Receipt } from "../exam/Exam";
import { Preview } from "../studio/Question";
import { Sitting, clock } from "../exam/Sitting";
import { Report, columns } from "../exam/Report";
import { labels, totals } from "../../../../packages/validation/integrity";
import { device } from "./device";
import { useRoom } from "./useRoom";
import type {
  Control,
  Snapshot,
  Listing,
} from "../../../../packages/validation/live";
import "../studio/studio.css";
import "../exam/exam.css";
import "./live.css";

function Index({ uid }: { uid: string }) {
  const data = useQuery({
    queryKey: ["rooms", uid],
    queryFn: () => api<Listing[]>("rooms"),
    gcTime: 0,
    staleTime: 0,
  });
  return (
    <>
      <h1>Live rooms</h1>
      <div className="tools">
        <Link to="/join">Join with code</Link>
        <Link to="/create">Host from My quizzes</Link>
        <Link to="/dashboard">Dashboard</Link>
      </div>
      {data.isPending ? (
        <Loading />
      ) : data.error ? (
        <Notice urgent>{data.error.message}</Notice>
      ) : data.data.length ? (
        data.data.map((r) => (
          <article className="work-row" key={r.id}>
            <small>
              {new Date(r.created).toLocaleString()} ·{" "}
              {r.hosting ? "Host" : "Participant"} · {r.phase}
            </small>
            <h2>{r.title}</h2>
            <Link to={"/room/" + r.id}>
              {r.phase === "closed" ? "View report" : "Open room"}
            </Link>
          </article>
        ))
      ) : (
        <p>To host, select Host live exam on one of your published quizzes.</p>
      )}
    </>
  );
}
function Create({ release }: { release: string }) {
  const [params] = useSearchParams(),
    nav = useNavigate();
  const [pace, set] = useState("participant"),
    [limit, seats] = useState("25"),
    [password, protect] = useState(""),
    [late, allow] = useState(false),
    [guests, guest] = useState(false);
  return (
    <>
      <Link to="/create">My quizzes</Link>
      <h1>Host a live exam</h1>
      <p>
        The room uses your published questions, timing and marks. Each
        participant gets one sitting. Scores stay hidden until everyone finishes
        and the host closes the room. Manual release settings still apply.
      </p>
      <div className="fields">
        <label>
          Pacing
          <select
            className="field"
            value={pace}
            onChange={(e) => set(e.target.value)}
          >
            <option value="participant">Participant paced</option>
            <option value="host">Host paced</option>
          </select>
        </label>
        <label>
          Seat limit (1–25)
          <input
            className="field"
            type="number"
            min={1}
            max={25}
            value={limit}
            onChange={(e) => seats(e.target.value)}
          />
        </label>
      </div>
      <p>
        {pace === "host"
          ? "Everyone works on the same question. Advance locks it for the entire room."
          : "Participants navigate within your quiz rules."}
      </p>
      <label className="choice">
        <input
          type="checkbox"
          checked={late}
          onChange={(e) => allow(e.target.checked)}
        />
        Allow late entry with the same deadline
      </label>
      {params.get("access") === "unlisted" && (
        <label className="choice">
          <input
            type="checkbox"
            checked={guests}
            onChange={(e) => guest(e.target.checked)}
          />
          Allow guest practice (browser identity only)
        </label>
      )}
      <label>
        Optional room password · at least 8 characters
        <input
          type="password"
          autoComplete="new-password"
          className="field"
          value={password}
          maxLength={128}
          onChange={(e) => protect(e.target.value)}
        />
      </label>
      <p>
        The lobby expires in one hour or at the quiz closing time. Pauses last
        up to five minutes. This pilot supports one active room and eight rooms
        in 24 hours.
      </p>
      <div className="tools">
        <Run
          primary
          run={async () => {
            const data = await api<{ id: string }>("rooms/create", {
              release,
              device,
              pace,
              limit: Number(limit),
              password,
              late,
              guests,
            });
            nav("/room/" + data.id, { replace: true });
          }}
        >
          Open lobby
        </Run>
      </div>
    </>
  );
}
function download(r: Snapshot) {
  const escape = (x: string | number) => {
    const v = String(x);
    return (
      '"' +
      (typeof x === "string" && /^\s*[=+@\-]/.test(v) ? "'" : "") +
      v.replaceAll('"', '""') +
      '"'
    );
  };
  const fields = [
    "Participant",
    "Identity",
    "Status",
    "Score",
    "Possible",
    "Percent",
    "Accuracy",
    "Correct",
    "Incorrect",
    "Blank",
    "Seconds",
    "Passed",
    "Removal reason",
    "Monitoring",
    ...columns,
  ];
  const rows = r.members!.map((m) => {
    const s = m.summary;
    return [
      m.name,
      m.guest ? "Guest" : "Account",
      m.removed ? "Removed" : m.submitted ? "Submitted" : "No attempt",
      s?.score ?? "",
      s?.total ?? "",
      s?.percentage ?? "",
      s?.accuracy ?? "",
      s?.correct ?? "",
      s?.incorrect ?? "",
      s?.blank ?? "",
      s?.elapsed ?? "",
      s ? String(s.passed) : "",
      m.removed,
      m.integrity ? "On" : "Off",
      ...totals(m.integrity),
    ];
  });
  const csv = [fields, ...rows]
    .map((row) => row.map(escape).join(","))
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }),
  );
  link.download = "quiztantra-results.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
function Host({
  r,
  act,
}: {
  r: Snapshot;
  act: (type: Control, text?: string, target?: string) => Promise<void>;
}) {
  const [message, set] = useState(""),
    [copied, copy] = useState(false);
  const [sort, order] = useState("seat");
  const lobby = r.phase === "lobby",
    running = r.phase === "running",
    paused = r.phase === "paused",
    closed = r.phase === "closed";
  const link = location.origin + "/join#" + r.code;
  const cmd = (
    type: Control,
    label: string,
    confirmMsg?: string,
    primary = false,
  ) => (
    <Run
      primary={primary}
      run={async () => {
        if (!confirmMsg || confirm(confirmMsg)) await act(type);
      }}
    >
      {label}
    </Run>
  );
  const roster = r.members!,
    results = roster.flatMap((m) => (m.summary ? [m.summary] : []));
  const sorted = roster
    .map((m, i) => ({ ...m, number: i + 1 }))
    .sort((a, b) => {
      switch (sort) {
        case "name":
          return a.name.localeCompare(b.name);
        case "progress":
          return a.answered - b.answered;
        case "offline":
          return Number(a.online) - Number(b.online);
        case "score":
          return (
            (b.summary?.score ?? -Infinity) - (a.summary?.score ?? -Infinity)
          );
        default:
          return a.number - b.number;
      }
    });
  return (
    <>
      {r.withdrawn && !closed && (
        <Notice urgent>
          This release was withdrawn. End the exam or cancel the lobby to free
          the room.
        </Notice>
      )}
      {r.current && (
        <details>
          <summary>Current question</summary>
          <Preview q={r.current} />
        </details>
      )}
      {r.code && !r.withdrawn && (lobby || (r.late && !r.locked)) && (
        <section className="invite">
          <div>
            <small>Join at {location.host}/join</small>
            <strong>{r.code}</strong>
            <div className="tools">
              <Run
                run={async () => {
                  await navigator.clipboard.writeText(link);
                  copy(true);
                }}
              >
                Copy invitation
              </Run>
              {copied && <span role="status">Copied</span>}
            </div>
          </div>
          <QRCodeSVG
            value={link}
            size={152}
            marginSize={3}
            title="Scan to join the room"
          />
        </section>
      )}
      <div className="tools">
        {lobby && !r.withdrawn && (
          <Run
            primary
            disabled={!r.count}
            run={async () => {
              if (confirm("Start the clock for everyone?")) await act("start");
            }}
          >
            Start exam
          </Run>
        )}
        {(lobby || (running && r.late)) &&
          cmd(
            r.locked ? "unlock" : "lock",
            r.locked ? "Unlock room" : "Lock room",
          )}
        {lobby && cmd("cancel", "Cancel lobby", "Cancel this room?")}
        {running &&
          r.pace === "host" &&
          r.position < r.total - 1 &&
          cmd(
            "advance",
            "Next question",
            "Lock this question and advance everyone?",
            true,
          )}
        {running &&
          cmd("pause", "Pause exam", "Freeze the exam for up to five minutes?")}
        {paused && cmd("resume", "Resume exam", undefined, true)}
        {(running || paused) &&
          cmd(
            "end",
            "End exam",
            "Submit all saved answers and close this room?",
          )}
        {closed && !r.syncing && (
          <>
            <Run run={async () => download(r)}>Download CSV</Run>
            {!r.published &&
              cmd(
                "release",
                "Release results",
                "Release scores and explanations to participants?",
                true,
              )}
          </>
        )}
      </div>
      {(lobby || running || paused) && (
        <div className="announce">
          <label>
            Announcement
            <input
              className="field"
              value={message}
              maxLength={300}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <Run
            disabled={!message.trim()}
            run={async () => {
              await act("announce", message);
              set("");
            }}
          >
            Send announcement
          </Run>
        </div>
      )}
      <h2>
        {closed ? "Final report" : "Participants"} · {r.count} / {r.limit}
      </h2>
      <p>
        {roster.filter((m) => m.online && !m.removed).length} connected ·{" "}
        {roster.filter((m) => m.submitted).length} submitted
      </p>
      {closed && results.length > 0 && (
        <p>
          {results.filter((s) => s.passed).length} passed · Average{" "}
          {(
            results.reduce((sum, s) => sum + s.percentage, 0) / results.length
          ).toFixed(2)}
          % · {r.published ? "Results released" : "Results held"}
        </p>
      )}
      {r.syncing && (
        <p role="status">
          Syncing room records. Reports will update automatically.
        </p>
      )}
      {!roster.length && (
        <p className="empty">Waiting for participants to enter the code.</p>
      )}
      {roster.length > 0 && (
        <label className="choice">
          Sort by
          <select
            className="field"
            value={sort}
            onChange={(e) => order(e.target.value)}
          >
            <option value="seat">Seat number</option>
            <option value="name">Name</option>
            <option value="progress">Fewest answered</option>
            <option value="offline">Offline first</option>
            {closed && <option value="score">Highest score</option>}
          </select>
        </label>
      )}
      {sorted.map((m) => (
        <article key={m.id} className="person">
          <div>
            <small>
              Seat {m.number} · {m.guest ? "Guest" : "Account"} ·{" "}
              {m.online ? "Connected" : "Offline"}
            </small>
            <h3>
              <Dialog.Root>
                <Dialog.Trigger>{m.name}</Dialog.Trigger>
                <Dialog.Portal>
                  <Dialog.Overlay className="live-shade" />
                  <Dialog.Content className="live-detail">
                    <small>
                      Seat {m.number} · {m.guest ? "Guest" : "Account"} ·{" "}
                      {m.online ? "Connected" : "Offline"}
                    </small>
                    <Dialog.Title>{m.name}</Dialog.Title>
                    <Dialog.Description>
                      {m.removed
                        ? "Removed · " + m.removed
                        : m.submitted
                          ? "Submitted"
                          : lobby
                            ? "In lobby"
                            : "Question " + m.position + " of " + r.total}
                    </Dialog.Description>
                    <p>
                      {m.answered} answered · {r.total - m.answered} unanswered
                      · {m.marked} marked for review
                    </p>
                    {m.summary && (
                      <>
                        <h3>
                          {m.summary.score} / {m.summary.total} ·{" "}
                          {m.summary.passed ? "Passed" : "Below pass mark"}
                        </h3>
                        <p>
                          {m.summary.correct} correct · {m.summary.incorrect}{" "}
                          incorrect · {m.summary.accuracy}% accuracy
                        </p>
                        <p>Time taken · {clock(m.summary.elapsed)}</p>
                      </>
                    )}
                    {m.integrity && (
                      <Report
                        log={m.integrity}
                        id={m.id}
                        room={r.id}
                        owner
                        active={!m.summary}
                      />
                    )}
                    <Dialog.Close className="btn outline-btn">
                      Close details
                    </Dialog.Close>
                  </Dialog.Content>
                </Dialog.Portal>
              </Dialog.Root>
            </h3>
          </div>
          <div>
            {m.removed
              ? "Removed · " + m.removed
              : m.submitted
                ? "Submitted"
                : lobby
                  ? "In lobby"
                  : "Question " +
                    m.position +
                    " · " +
                    m.answered +
                    "/" +
                    r.total +
                    " answered · " +
                    m.marked +
                    " marked"}
            {r.integrity?.enabled ? (
              <p>
                Monitoring {m.submitted ? "ended" : lobby ? "ready" : "on"} ·{" "}
                {m.integrity?.count ?? 0} violations ·{" "}
                {m.integrity?.count ? "Warned" : "No warnings"}
                {m.integrity?.events.length
                  ? " · " + labels[m.integrity.events.at(-1)!.kind]
                  : ""}
                {m.integrity?.automatic
                  ? " · Auto-submitted"
                  : m.integrity?.due && !m.submitted
                    ? " · Submission pending"
                    : ""}
              </p>
            ) : (
              <small>Monitoring off</small>
            )}
            {m.summary ? (
              <p>
                <b>
                  {m.summary.score} / {m.summary.total} · {m.summary.percentage}
                  %
                </b>{" "}
                · {m.summary.passed ? "Passed" : "Below pass mark"} ·{" "}
                {clock(m.summary.elapsed)}
              </p>
            ) : (
              <progress
                aria-label="Answered"
                max={r.total}
                value={m.answered}
              />
            )}
          </div>
          {!m.removed && (lobby || running || paused) && (
            <Run
              run={async () => {
                const reason = prompt(
                  "Reason for removing " +
                    m.name +
                    "? Saved work will be sealed.",
                );
                if (reason?.trim()) await act("remove", reason, m.id);
              }}
            >
              Remove
            </Run>
          )}
        </article>
      ))}
    </>
  );
}
function Clock({ r }: { r: Snapshot }) {
  const [now, tick] = useState(Date.now);
  const [offset] = useState(() => r.now - Date.now());
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  return (
    <strong>
      {r.paused
        ? "Pause ends in " +
          clock((Math.min(r.cutoff, r.paused + 300000) - now - offset) / 1000)
        : "Time left " + clock((r.deadline - now - offset) / 1000)}{" "}
      {r.pace === "host" &&
        " · Question " + (r.position + 1) + " of " + r.total}
      {r.itemDue && !r.paused
        ? " · " + clock((r.itemDue - now - offset) / 1000)
        : ""}
    </strong>
  );
}
function Room({ id }: { id: string }) {
  const { dark, toggle } = useTheme();
  const { room: r, error, online, request, send } = useRoom(id);
  if (!r)
    return (
      <div className="wrap page studio">
        {error ? (
          <>
            <Notice urgent>{error}</Notice>
            <Link to="/join">Join a room</Link> ·{" "}
            <Link to="/login">Sign in</Link>
          </>
        ) : (
          <Loading />
        )}
      </div>
    );
  const act = async (type: Control, text?: string, target?: string) => {
    await request({
      control: {
        type,
        rev: r.rev,
        commandId: crypto.randomUUID(),
        text,
        target,
      },
    });
  };
  const exam =
    !r.host && r.phase === "running" && r.view && !r.view.state.finished;
  return (
    <>
      <div className="wrap studio live">
        <nav className="tools">
          <Link to="/rooms">Live rooms</Link>
          {!exam && (
            <button onClick={toggle}>
              {dark ? "Light theme" : "Dark theme"}
            </button>
          )}
          <small>
            {r.host ? "Host" : "Participant"} · {r.phase} · {r.pace} paced ·{" "}
            {r.locked ? "Locked" : "Unlocked"}
          </small>
          {!r.published &&
            !r.removed &&
            !r.other &&
            r.phase !== "cancelled" && (
              <strong>{online ? "Connected" : "Reconnecting…"}</strong>
            )}
        </nav>
        {error && <Notice urgent>{error}</Notice>}
        {r.announcement && (
          <p role="status" className="broadcast">
            Host announcement · {r.announcement}
          </p>
        )}
        {!exam && !r.view?.summary && <h1>{r.title}</h1>}
        {(r.host || r.paused > 0) &&
          ["running", "paused"].includes(r.phase) && (
            <Clock key={r.rev} r={r} />
          )}
        {r.phase === "paused" && <h2>Exam paused</h2>}
        {r.phase === "cancelled" ? (
          <p>The host cancelled this lobby or its opening window expired.</p>
        ) : r.host ? (
          <Host r={r} act={act} />
        ) : r.removed ? (
          <p>Removed from this sitting · {r.removed}</p>
        ) : r.other ? (
          <Run run={() => request({ takeover: true })}>
            Continue on this device
          </Run>
        ) : r.phase === "lobby" ? (
          <>
            <h2>Waiting for the host</h2>
            <p>
              {r.count} joined · {r.total} questions · {r.duration} minutes
            </p>
            <p>{r.instructions}</p>
            <p>
              Pass at {r.pass} · Wrong answer −{r.penalty} ·{" "}
              {r.timer ? r.timer + " seconds per question" : "Shared deadline"}{" "}
              ·{" "}
              {r.pace === "host"
                ? "The host advances questions."
                : r.forward
                  ? "Forward only."
                  : "Revisit unlocked questions."}
            </p>
            <p>
              Pauses can last up to five minutes. Stay on this page for the
              start.{" "}
              {r.manual
                ? "The host releases results manually."
                : "Results appear after the room closes."}
            </p>
          </>
        ) : r.view?.state.finished && !r.view.summary ? (
          <>
            <h2>Submission received</h2>
            {r.view.automatic && (
              <p>Automatically submitted at the integrity limit.</p>
            )}
            <p>
              {r.phase === "closed"
                ? "Waiting for the host to release results."
                : "Your responses are sealed. Waiting for the room to close."}
            </p>
          </>
        ) : null}
      </div>
      {exam && r.view && (
        <Sitting
          key={r.view.state.id + "-" + r.position + "-" + r.deadline}
          uid={r.seat!}
          initial={r.view}
          channel={{ hostPaced: r.pace === "host", send }}
        />
      )}
      {r.view?.summary && <Receipt view={r.view} />}
    </>
  );
}
export default function Live() {
  const { id, release } = useParams(),
    u = useSession();
  if (u.isPending) return <Loading />;
  if (id) return <Room key={id + (u.data?.id ?? "guest")} id={id} />;
  return (
    <div className="wrap page studio live">
      {!u.data ? (
        <>
          <h1>Live rooms</h1>
          <Link to="/login">Sign in to host and see your rooms</Link> ·{" "}
          <Link to="/join">Join with code</Link>
        </>
      ) : release ? (
        <Create release={release} />
      ) : (
        <Index uid={u.data.id} />
      )}
    </div>
  );
}
