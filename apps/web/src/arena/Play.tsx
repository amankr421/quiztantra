import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/common";
import { Timer, Volume2, VolumeX } from "lucide-react";
import {
  memory,
  word,
  survival,
  totalClock,
} from "../../../../packages/validation/arcade";
import type {
  Game,
  Move,
  Profile,
} from "../../../../packages/validation/arena";
export function Code({ value }: { value: string }) {
  return (
    <pre className="arc-code">
      <code>
        {value
          .split(
            /(\b(?:int|def|if|return|SELECT|FROM|WHERE|print|console|let|COUNT|void|class|String|\d+)\b)/g,
          )
          .map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part))}
      </code>
    </pre>
  );
}
let audio: AudioContext | undefined;
export function Play({
  g,
  left,
  busy,
  send,
}: {
  g: Game;
  left: number;
  busy: boolean;
  send: (move: Move) => void;
}) {
  const s = g.config.spec!,
    me = g.players.find((x) => x.alias === g.me)!,
    q = g.prompt;
  const [sound, toggle] = useState(false);
  useEffect(() => {
    if (!sound || !audio || !g.feedback) return;
    const tone = audio.createOscillator(),
      gain = audio.createGain();
    tone.frequency.value =
      g.feedback.startsWith("Correct") || g.feedback === "Matched" ? 760 : 280;
    gain.gain.value = 0.045;
    tone.connect(gain).connect(audio.destination);
    tone.start();
    tone.stop(audio.currentTime + 0.09);
  }, [g.feedback, g.round, g.turn, sound]);
  const level = Math.min(3, 1 + Math.floor((g.round * 3) / s.count));
  return (
    <>
      <div className="ar-row">
        <b className="ar-clock" role="timer">
          <Timer />
          {left}s
        </b>
        <b>
          {me.score} pts · {me.streak} streak
        </b>
        {typeof AudioContext !== "undefined" && (
          <button
            aria-label={sound ? "Mute" : "Enable sound"}
            onClick={() => {
              audio ??= new AudioContext();
              void audio.resume();
              toggle(!sound);
            }}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
        )}
      </div>
      <progress aria-label="Time remaining" value={left} max={s.seconds} />
      {g.feedback && <Notice>{g.feedback}</Notice>}
      {s.mode === survival && (
        <b>
          {me.lives} lives · Level {level} · {q?.difficulty}
        </b>
      )}
      {g.cards ? (
        <>
          <b>
            {me.moves} moves · {me.hits}/{s.count} pairs
          </b>
          <div className="arc-board">
            {g.cards.map((card, i) => (
              <button
                disabled={
                  busy ||
                  !left ||
                  card.matched ||
                  !!(g.turn! % 2 && card.visible)
                }
                key={i}
                aria-pressed={card.matched}
                aria-label={
                  "Tile " + (i + 1) + " " + (card.visible ?? "hidden")
                }
                className={card.visible ? "shown" : ""}
                onClick={() => send({ action: "flip", card: i, turn: g.turn! })}
              >
                {card.visible ?? i + 1}
              </button>
            ))}
          </div>
        </>
      ) : !q ? (
        <Notice>
          {s.mode === survival ? "Out of lives." : "Pool complete."} Waiting for
          other players.
        </Notice>
      ) : (
        <>
          <span className="ar-kicker">
            {s.topic} · {g.round + 1} of {s.count}
          </span>
          {s.mode === word ? (
            <Letters key={g.round} g={g} send={send} busy={busy || !left} />
          ) : (
            <>
              <h2 className="ar-question">{q.title}</h2>
              {q.math && <p>{q.math}</p>}
              {q.code && <Code value={q.code} />}
              <div className="ar-options">
                {q.options.map((option, i) => (
                  <button
                    key={g.round + "-" + i}
                    disabled={busy || !left || g.choice !== undefined}
                    aria-pressed={g.choice === i}
                    onClick={() =>
                      send({ action: "answer", choice: i, round: g.round })
                    }
                  >
                    <span>{"ABCDEFGH"[i]}</span>
                    {option}
                  </button>
                ))}
              </div>
              {g.choice !== undefined && <Notice>Answer locked</Notice>}
            </>
          )}
        </>
      )}
    </>
  );
}
function Letters({
  g,
  send,
  busy,
}: {
  g: Game;
  send: (m: Move) => void;
  busy: boolean;
}) {
  const [answer, set] = useState("");
  const pool = [...g.prompt!.title];
  for (const ch of answer.toUpperCase()) {
    const i = pool.indexOf(ch);
    if (i >= 0) pool[i] = "";
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        send({ action: "guess", round: g.round, text: answer });
      }}
    >
      <div className="arc-letters">
        {[...g.prompt!.title].map((ch, i) => (
          <button
            key={i}
            type="button"
            disabled={!pool[i]}
            onClick={() => set(answer + ch)}
          >
            {ch}
          </button>
        ))}
      </div>
      <label>
        Your word
        <input
          autoComplete="off"
          required
          value={answer}
          maxLength={32}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {g.hint ? (
        <Notice>{g.hint}</Notice>
      ) : (
        <Button
          variant="outline"
          type="button"
          disabled={busy}
          onClick={() => send({ action: "hint", round: g.round })}
        >
          Show hint
        </Button>
      )}
      <Button type="button" variant="ghost" onClick={() => set("")}>
        Clear letters
      </Button>
      <Button disabled={busy || !answer.trim()}>Check word</Button>
    </form>
  );
}
export function Report({
  g,
  replay,
}: {
  g: Game;
  replay: (retry: boolean) => void;
}) {
  const r = g.config,
    s = r.spec!,
    me = g.players.find((x) => x.alias === g.me)!;
  const { data } = useQuery({
    queryKey: ["report", g.code],
    queryFn: () =>
      api<Profile>(
        "arena/profile?event=" +
          g.code +
          "&zone=" +
          encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone),
      ),
    gcTime: 0,
  });
  const best = data?.records.find(
    (x) => x.mode === s.mode && !!x.custom === s.custom,
  );
  const wrong = me.attempts - me.hits;
  return (
    <>
      <p>
        {s.topic} · {s.custom ? "Custom · Unranked" : "Official"} ·{" "}
        {s.difficulty}
      </p>
      <p>
        {me.hits} correct · {wrong} incorrect · {r.count - me.attempts} skipped
        or timed out · {me.best} best streak
      </p>
      <p>
        {s.mode === memory
          ? me.moves +
            " moves · 100 per pair, minus 5 per mismatch and 1 per second"
          : "Raw " +
            Number((me.hits * s.positive).toFixed(2)) +
            " · Penalty " +
            Number((wrong * s.negative).toFixed(2))}{" "}
        · Final {me.score}
      </p>
      {s.mode === survival && (
        <p>
          {me.lives} lives · Reached{" "}
          {
            ["Easy", "Medium", "Hard"][
              Math.min(2, Math.floor((3 * Math.max(0, g.round - 1)) / s.count))
            ]
          }
        </p>
      )}
      {s.mode === word && <p>{me.hints} hints used</p>}
      {me.attempts > 0 && (
        <p>
          Average{" "}
          {(
            me.elapsed /
            1000 /
            (s.mode === memory
              ? me.moves
              : totalClock(s.mode)
                ? me.attempts
                : Math.max(1, g.round))
          ).toFixed(2)}
          s per {s.mode === memory ? "move" : "round"}
        </p>
      )}
      {best && (
        <p>
          Personal best {best.best} ·{" "}
          {me.score === best.best
            ? "Best score matched or improved"
            : (best.best - me.score).toFixed(2) + " behind"}
        </p>
      )}
      {data?.previousBest != null && (
        <p>
          Previous best {data.previousBest} · Change{" "}
          {(me.score - data.previousBest).toFixed(2)}
        </p>
      )}
      {!!data?.unlocked?.length && (
        <p>Unlocked · {data.unlocked.join(" · ")}</p>
      )}
      {data && <p>Achievements · {data.badges.join(" · ") || "None yet"}</p>}
      <div className="ar-actions">
        {(!s.custom || g.host) && (
          <Button onClick={() => replay(false)}>
            {s.capacity > 1 ? "Rematch" : "Replay"}
          </Button>
        )}
        {me.hits < s.count && s.mode !== memory && (
          <Button variant="outline" onClick={() => replay(true)}>
            Retry missed
          </Button>
        )}
      </div>
      <p>Replays and retries use a private, unranked copy.</p>
    </>
  );
}
