import { PlayerReport } from "@/components/Community";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Timer, Trophy, ArrowLeft, Copy } from "lucide-react";
import { client, api, useRetry, RequestFailure } from "@/lib/session";
import { Loading, Notice } from "@/components/ui/common";
import { Button } from "@/components/ui/button";
import type { Game, Move } from "../../../../packages/validation/arena";

import { Play, Report, Code } from "./Play";
import { ResultCard } from "./ResultCard";
import { Avatar } from "./Arcade";
import { QRCodeSVG } from "qrcode.react";
function useStream(id: string, active: boolean, refresh: () => unknown) {
  const [live, set] = useState(false);
  useEffect(() => {
    if (!active) return;
    let pulse: number | undefined;
    let stopped = false,
      ws: WebSocket,
      retry: number;
    function connect() {
      ws = new WebSocket(
        (location.protocol === "https:" ? "wss://" : "ws://") +
          location.host +
          "/api/v1/arena/stream/" +
          id,
      );
      ws.onopen = () => {
        set(true);
        refresh();
      };
      ws.onmessage = () => {
        if (pulse === undefined)
          pulse = window.setTimeout(() => {
            pulse = undefined;
            refresh();
          }, 120);
      };
      ws.onclose = () => {
        if (!stopped) {
          set(false);
          retry = window.setTimeout(connect, 3000);
        }
      };
    }
    connect();
    return () => {
      stopped = true;
      clearTimeout(retry);
      clearTimeout(pulse);
      ws.close();
    };
  }, [id, active, refresh]);
  return live;
}
function CopyText({ label, value }: { label: string; value: string }) {
  const [note, set] = useState("");
  return (
    <>
      <Button
        variant="outline"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            set("Copied");
          } catch {
            set(value);
          }
        }}
      >
        <Copy size={16} />
        {label}
      </Button>
      <span role="status">{note}</span>
    </>
  );
}
export function Battle({ id }: { id: string }) {
  const navigate = useNavigate();
  const query = useQuery({
    queryKey: ["game", id],
    queryFn: async () => {
      const g = await api<Game>("arena/game/" + id);
      return { ...g, received: Date.now() };
    },
    gcTime: 0,
    staleTime: 0,
    refetchInterval: (q) =>
      q.state.error instanceof RequestFailure ||
      q.state.data?.phase === "finished"
        ? false
        : 8000,
  });
  const { data: g, refetch } = query;
  const live = useStream(
    id,
    !!g && g.config.capacity > 1 && g.phase !== "finished" && !query.error,
    refetch,
  );
  const [now, tick] = useState(Date.now);
  const action = useMutation({
    mutationFn: (input: Move) => api<Game | null>("arena/move", { id, input }),
    onSuccess: async (next, input) => {
      if (input.action === "leave") navigate("/arena", { replace: true });
      else if (next) {
        await client.cancelQueries({ queryKey: ["game", id] });
        client.setQueryData(["game", id], { ...next, received: Date.now() });
        if (next.config.capacity > 1) void refetch();
      }
    },
    onError: () => void refetch(),
  });
  const replay = useMutation({
    mutationFn: (retry: boolean) =>
      g?.config.spec
        ? api<Game>("arena/launch", {
            source: { previous: id, retry },
            password: "",
          })
        : api<Game>("arena/create", {
            rules: { ...g!.config, public: false },
            password: "",
            match: false,
          }),
    onSuccess: (r) => navigate("/arena/" + r.code),
  });
  const { seconds, message } = useRetry(action.error ?? replay.error);
  const busy = action.isPending || !!seconds;
  useEffect(() => {
    if (!g || g.phase === "finished") return;
    const time = window.setInterval(
      () => tick(Date.now()),
      g.phase === "lobby" ? 5000 : 150,
    );
    const deadline =
      g.phase === "playing" && !g.prompt && g.now < g.start ? g.start : g.until;
    const next = window.setTimeout(
      () => refetch(),
      Math.max(100, deadline - g.now + 50),
    );
    return () => {
      clearInterval(time);
      clearTimeout(next);
    };
  }, [g, refetch]);
  const back = (
    <Link to="/arena" className="ar-actions">
      <ArrowLeft size={18} /> Gaming Arena
    </Link>
  );
  if (!g || query.error instanceof RequestFailure)
    return query.error ? (
      <>
        {back}
        <Notice urgent>{query.error.message}</Notice>
      </>
    ) : (
      <Loading />
    );
  const { config: r, players, phase, me, review } = g;
  const self = players.find((p) => p.alias === me)!;
  const solo = r.capacity === 1,
    done = phase === "finished",
    lobby = phase === "lobby";
  const clock = g.now + Math.max(0, now - g.received),
    left = Math.max(0, Math.ceil((g.until - clock) / 1000)),
    countdown = Math.max(0, Math.ceil((g.start - clock) / 1000));
  const accuracy = (p: typeof self) =>
    p.attempts ? Math.round((p.hits / p.attempts) * 100) : 0;
  const title =
    r.spec?.title ??
    (solo ? "Daily Challenge" : r.capacity === 2 ? "1 vs 1" : "Multiplayer");
  const result = solo
    ? self.outcome
    : self.outcome === "Draw"
      ? "Draw"
      : players[0]?.outcome === "Draw"
        ? "Tied leaders"
        : players[0]?.alias === me
          ? "You won"
          : players[0]?.alias + " wins";
  const summary =
    "QuizTantra · " +
    (r.spec?.mode ?? title) +
    " · " +
    (r.spec?.custom ? "Custom" : r.topic) +
    " · " +
    self.outcome +
    " · " +
    self.score +
    " pts · " +
    self.hits +
    "/" +
    r.count +
    " · " +
    accuracy(self) +
    "% accuracy";
  return (
    <>
      <div className="ar-row">
        {back}
        <span className="ar-kicker">
          {title} / {r.difficulty}
        </span>
      </div>
      {!done && ((!solo && !live) || query.error) && (
        <Notice>
          Reconnecting… The server clock keeps running.{" "}
          <button onClick={() => refetch()}>Refresh</button>
        </Notice>
      )}
      {message && <Notice urgent>{message}</Notice>}
      <div className="ar-grid">
        <section>
          {lobby ? (
            <>
              <span className="ar-kicker">
                {r.public ? "Public" : "Private"} lobby ·{" "}
                {g.locked ? "Password required" : "Open by code"}
              </span>
              <h1>{r.spec?.title ?? r.topic}</h1>
              <p>{r.spec?.description}</p>
              <p>
                {r.count} questions · {r.seconds}s{" "}
                {r.spec?.mode === "Rapid Fire" ? "total" : "each"} · +
                {r.spec?.positive ?? 1} / −{r.spec?.negative ?? 0}. Equal scores
                draw.
              </p>
              <div className="ar-code">
                <span>Room code</span>
                <strong>{g.invite}</strong>
                <QRCodeSVG
                  size={150}
                  marginSize={3}
                  value={location.origin + "/arena#" + g.invite}
                  title="Invitation QR code"
                />
                <CopyText
                  label="Copy invite"
                  value={location.origin + "/arena#" + g.invite}
                />
              </div>
              <p>
                Lobby closes in {Math.ceil(left / 60)} min. Share the code only
                with intended players.
              </p>
              <div className="ar-actions">
                <Button
                  disabled={busy}
                  onClick={() =>
                    action.mutate({ action: "ready", ready: !self.ready })
                  }
                >
                  {self.ready ? "Not ready" : "Ready up"}
                </Button>
                {g.host && (
                  <Button
                    variant="outline"
                    disabled={
                      busy ||
                      players.length < 2 ||
                      !players.every((p) => p.ready)
                    }
                    onClick={() => action.mutate({ action: "start" })}
                  >
                    Start battle
                  </Button>
                )}
                <Button
                  variant="ghost"
                  disabled={busy}
                  onClick={() => action.mutate({ action: "leave" })}
                >
                  {g.host ? "Close room" : "Leave"}
                </Button>
              </div>
            </>
          ) : done ? (
            <>
              <span className="ar-kicker">Final / {r.topic}</span>
              <h1>{result}</h1>
              <div className="ar-score">
                {self.score}
                <small> {r.spec ? "pts" : " / " + r.count}</small>
              </div>
              <p>
                {self.attempts} answered · {accuracy(self)}% accuracy ·{" "}
                {(self.elapsed / 1000).toFixed(1)}s · +{self.xp} XP
              </p>
              <div className="ar-actions">
                {!solo && !r.spec && (
                  <Button
                    disabled={replay.isPending}
                    onClick={() => replay.mutate(false)}
                  >
                    Rematch
                  </Button>
                )}
                <CopyText label="Copy result" value={summary} />
                <ResultCard game={g} />
              </div>
              {r.spec && (
                <Report g={g} replay={(retry) => replay.mutate(retry)} />
              )}
              {!solo && !r.spec && (
                <p>
                  Rematch opens a new private room with a fresh invite and no
                  password.
                </p>
              )}
            </>
          ) : r.spec && !countdown && g.now >= g.start ? (
            <Play
              g={g}
              left={left}
              busy={busy}
              send={(input) => action.mutate(input)}
            />
          ) : countdown || !g.prompt ? (
            <div className="ar-count" role="status">
              Get ready<strong>{countdown || "…"}</strong>
            </div>
          ) : (
            <>
              <div className="ar-row">
                <span className="ar-kicker">
                  {r.topic} / {g.round + 1} of {r.count}
                </span>
                <b className="ar-clock" role="timer">
                  <Timer />
                  {left}s
                </b>
              </div>
              <progress
                aria-label="Time remaining"
                value={left}
                max={r.seconds}
              />
              <h2 className="ar-question" aria-live="polite">
                {g.prompt.title}
              </h2>
              <div className="ar-options">
                {g.prompt.options.map((option, i) => (
                  <button
                    key={g.round + "-" + i}
                    disabled={busy || g.choice !== undefined || !left}
                    aria-pressed={g.choice === i}
                    onClick={() =>
                      action.mutate({
                        action: "answer",
                        round: g.round,
                        choice: i,
                      })
                    }
                  >
                    <span>{"ABCD"[i]}</span>
                    {option}
                  </button>
                ))}
              </div>
              <Notice>
                {g.choice !== undefined
                  ? "Locked. Waiting for the round to close."
                  : "Choose once to lock your answer."}
              </Notice>
            </>
          )}
        </section>
        <aside>
          {solo && !done && r.spec ? (
            <section>
              <h2>Run details</h2>
              <b>
                {r.spec.custom ? "Custom · Unranked" : "Official"} ·{" "}
                {r.spec.mode}
              </b>
              <p>{r.spec.description}</p>
              <p>
                {self.hits} correct · {self.attempts} attempted
              </p>
              <p>
                {r.spec.mode === "Memory Match"
                  ? "Flip two tiles to connect each term with its partner. Each mismatch costs five points."
                  : r.spec.mode === "Word Scramble"
                    ? "Type your answer or tap the letters in order. Each hint is counted."
                    : r.spec.mode === "Survival"
                      ? "A wrong answer or a timeout costs one life."
                      : r.spec.mode === "Rapid Fire"
                        ? "Keep answering until the time or question pool runs out."
                        : "Each selection is final."}
              </p>
            </section>
          ) : (
            <section>
              <h2>
                <Trophy />{" "}
                {lobby ? "Players" : done ? "Final scores" : "Live scores"}
              </h2>
              {players.map((p, i) => (
                <div key={p.alias} className="ar-row">
                  <div>
                    <b>
                      {!lobby &&
                        "#" +
                          (players.findIndex((x) => x.score === p.score) + 1) +
                          " "}
                      <Avatar name={p.avatar} />
                      {p.alias}
                      {p.alias === me ? (
                        " · You"
                      ) : (
                        <PlayerReport alias={p.alias} />
                      )}
                    </b>
                    <p>
                      {lobby
                        ? p.ready
                          ? "Ready"
                          : "Waiting"
                        : done
                          ? p.outcome +
                            " · " +
                            accuracy(p) +
                            "% · " +
                            (p.elapsed / 1000).toFixed(1) +
                            "s"
                          : r.spec?.mode === "Survival" && !p.lives
                            ? "Eliminated"
                            : r.spec?.mode === "Rapid Fire"
                              ? p.attempts + " answered"
                              : p.answered
                                ? "Locked"
                                : "Thinking"}
                    </p>
                  </div>
                  {!lobby ? (
                    <strong>{p.score}</strong>
                  ) : g.host && i > 0 ? (
                    <Button
                      size="compact"
                      variant="ghost"
                      disabled={busy}
                      onClick={() =>
                        action.mutate({ action: "remove", alias: p.alias })
                      }
                    >
                      Remove
                    </Button>
                  ) : null}
                </div>
              ))}
              {lobby ? (
                <p>
                  {players.length} of {r.capacity} seats · Everyone must be
                  ready.
                </p>
              ) : (
                !done && <p>Scores update after each round.</p>
              )}
            </section>
          )}
        </aside>
      </div>
      {review && (
        <section>
          <h2>Answer review</h2>
          {review.map((q, i) => (
            <article key={i}>
              <h3>
                {i + 1}. {q.title}
              </h3>
              <p>
                Your answer · {q.chosen ?? "Skipped"}　 Correct · {q.answer}
              </p>
              {q.code && <Code value={q.code} />}
              {q.why}
            </article>
          ))}
        </section>
      )}
    </>
  );
}
