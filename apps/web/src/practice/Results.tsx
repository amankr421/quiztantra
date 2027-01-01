import { reportLogo } from "@/lib/orbit";
import { useState } from "react";
import { Link, useLocation } from "react-router";
import { api } from "@/lib/session";
import { useTheme } from "@/hooks/useTheme";
import { Preview } from "../studio/Question";
import { Run } from "../studio/Controls";
import { clock } from "../exam/Sitting";
import {
  filters,
  outcome,
  summaryText,
  type Group,
  type Session,
  type Shared,
} from "../../../../packages/validation/practice";
function Bars({ rows }: { rows: Group[] }) {
  return (
    <>
      {rows.map((r) => (
        <div className="barrow" key={r.name}>
          <span>{r.name}</span>
          <progress aria-label={r.name} value={r.correct} max={r.total} />
          <strong>
            {r.correct}/{r.total}
          </strong>
        </div>
      ))}
    </>
  );
}
async function download(s: Shared, pdf: boolean, details: string[]) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = pdf ? 1560 : 640;
  const ctx = canvas.getContext("2d")!;
  const logo = await reportLogo();
  const file = pdf
    ? await import("pdf-lib").then((lib) => lib.PDFDocument.create())
    : null;
  const pages = Math.max(1, Math.ceil(details.length / 19));
  for (let n = 0; n < (pdf ? pages : 1); n++) {
    ctx.fillStyle = "#f6f6ef";
    ctx.fillRect(0, 0, 1200, 1560);
    ctx.fillStyle = "#c5f83c";
    ctx.fillRect(0, 0, 1200, 18);
    ctx.fillStyle = "#191918";
    ctx.font = "bold 42px sans-serif";
    if (logo) ctx.drawImage(logo, 70, 64, 285.1875, 54);
    ctx.fillText(
      (logo ? "" : "QuizTantra") + "  /  Practice report ",
      logo ? 356 : 70,
      110,
    );
    ctx.font = "bold 88px sans-serif";
    ctx.fillText(s.score + " / " + s.total + " marks", 70, 260, 1050);
    ctx.font = "42px sans-serif";
    ctx.fillText(
      s.percentage + "% score     " + s.accuracy + "% accuracy",
      70,
      370,
    );
    ctx.fillText(
      s.correct +
        " correct     " +
        s.incorrect +
        " incorrect     " +
        s.blank +
        " skipped",
      70,
      465,
    );
    ctx.fillText("Active time   " + clock(s.elapsed), 70, 560);
    if (file) {
      ctx.font = "30px sans-serif";
      details
        .slice(n * 19, n * 19 + 19)
        .forEach((line, i) => ctx.fillText(line, 70, 660 + 43 * i, 1050));
      ctx.fillText("Page " + (n + 1) + " / " + pages, 70, 1520);
      const img = await file.embedPng(canvas.toDataURL());
      file
        .addPage([600, 780])
        .drawImage(img, { x: 0, y: 0, width: 600, height: 780 });
    }
  }
  const blob = file
    ? new Blob([new Uint8Array(await file.save())], { type: "application/pdf" })
    : await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) =>
          b ? resolve(b) : reject(Error("Image export failed.")),
        ),
      );
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "practice-result." + (pdf ? "pdf" : "png");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function Results({ v }: { v: Session }) {
  const theme = useTheme();
  const { settings: c, state: s } = v,
    r = v.summary!,
    review = v.review!;
  const [filter, set] = useState<string>(useLocation().state?.filter ?? "All"),
    [shared, share] = useState(v.shared),
    [url, link] = useState(""),
    [notice, say] = useState("");
  const strong = r.topics.filter((t) => t.correct / t.total >= 0.8),
    weak = r.topics.filter((t) => t.correct / t.total < 0.5);
  const text = summaryText(r);
  const attempted = r.correct + r.incorrect;
  const labels = review.map((q, i) =>
    outcome(q.points, !!s.items[i]!.value.length),
  );
  const details = [
    c.title,
    [c.subject, c.topic, c.unit, c.subtopics].filter(Boolean).join(" · "),
    c.mode +
      " · " +
      review.length +
      " questions · " +
      (c.minutes ? c.minutes + " min" : "Untimed") +
      " · " +
      (c.pass === null ? "No threshold" : r.passed ? "Passed" : "Failed"),
    "+" +
      r.earned +
      " earned   −" +
      r.deducted +
      " deducted   " +
      attempted +
      " attempted",
    ...r.levels
      .concat(r.topics)
      .map((t) => t.name + " · " + t.correct + "/" + t.total),
    ...review.map(
      (q, i) =>
        "Q" +
        (i + 1) +
        "    " +
        labels[i] +
        "    " +
        q.points +
        " marks    " +
        (s.spent[i]! / 1000).toFixed(1) +
        "s",
    ),
  ];
  const copy = async (value: string) => {
    await navigator.clipboard.writeText(value);
    say(value === text ? "Summary copied." : "Link copied.");
  };
  const topic = weak
    .map((t) => t.name)
    .join(", ")
    .slice(0, 100);
  const preset = {
    title: c.title,
    subject: c.subject || c.topic || c.title.slice(0, 100),
    topic: c.topic,
    unit: c.unit,
    subtopics: c.subtopics,
  };
  return (
    <section className="wrap page studio exam practice">
      <nav className="tools">
        <Link to="/practice">Practice history</Link>
        <Link to="/practice/new">New session</Link>
        <Link
          to="/arena/creator"
          state={{
            source: {
              kind: "Retry",
              id: location.pathname.split("/").pop(),
              filter: "All",
            },
          }}
        >
          Play as game
        </Link>
        <button onClick={theme.toggle}>
          {theme.dark ? "Light" : "Dark"} theme
        </button>
      </nav>
      <h1>{c.title}</h1>
      <p>
        {[
          c.mode,
          c.subject,
          c.topic,
          c.unit,
          c.subtopics,
          r.levels.length > 1 ? "Mixed" : r.levels[0]?.name,
        ]
          .filter(Boolean)
          .join(" · ")}
      </p>
      <div className="score">
        <strong>
          {r.score} / {r.total}
        </strong>
        <span>Score {r.percentage}%</span>
        <span>Accuracy {r.accuracy}%</span>
        {c.pass !== null && (
          <b>
            {r.passed ? "Passed" : "Failed"} · threshold {c.pass}
          </b>
        )}
      </div>
      <p>
        +{r.earned} earned · −{r.deducted} deducted · {review.length} questions
        · {attempted} attempted
      </p>
      <p>
        {r.correct} correct · {r.incorrect} incorrect · {r.blank} skipped ·{" "}
        {r.bookmarks} bookmarked
      </p>
      <p>
        Allowed {c.minutes ? clock(c.minutes * 60) : "Unlimited"} · Active time{" "}
        {clock(r.elapsed)} · Average{" "}
        {(s.spent.reduce((a, b) => a + b, 0) / 1000 / review.length).toFixed(1)}
        s per question
      </p>
      <h2>Difficulty breakdown</h2>
      <Bars rows={r.levels} />
      {!!r.topics.length && (
        <>
          <h2>Topic breakdown</h2>
          <Bars rows={r.topics} />
          <p>
            Strong (80% or more) ·{" "}
            {strong.map((t) => t.name).join(", ") || "None"}
          </p>
          <p>Weak (below 50%) · {topic || "None"}</p>
        </>
      )}
      <h2>Practise again</h2>
      <div className="tools">
        {filters
          .filter(
            (f) =>
              f !== "Correct" &&
              (f === "All" || f === "Bookmarked"
                ? f === "All" || r.bookmarks
                : labels.includes(f)),
          )
          .map((f) => (
            <Link
              key={f}
              to="/practice/new"
              state={{
                config: f === "All" ? c : { ...c, pass: null },
                source: { kind: "Retry", id: s.id, filter: f },
              }}
            >
              {f === "All" ? "Retry same test" : "Practice " + f.toLowerCase()}
            </Link>
          ))}
      </div>
      <div className="tools">
        <Link to="/ai-studio" state={{ preset }}>
          Generate next set
        </Link>
        {topic && (
          <Link
            to="/ai-studio"
            state={{ preset: { ...preset, topic, subtopics: topic } }}
          >
            Generate for weak topics
          </Link>
        )}
      </div>
      <h2>Share or export</h2>
      <p>
        PDF includes your title and topics. Images, shared summaries and links
        show scores and timing only.
      </p>
      <div className="tools">
        <Run run={() => download(r, true, details)}>Download PDF</Run>
        <Run run={() => download(r, false, [])}>Download image</Run>
        <Run run={() => copy(text)}>Copy summary</Run>
        {typeof navigator.share === "function" && (
          <Run run={() => navigator.share({ text })}>Share result</Run>
        )}
      </div>
      <div className="tools">
        <strong>
          {shared ? "Anyone with the link can view this score" : "Private"}
        </strong>
        <Run
          run={async () => {
            const result = await api<{ token: string }>("practice/share", {
              id: s.id,
              enable: true,
            });
            share(true);
            link(location.origin + "/practice/shared#" + result.token);
            say("");
          }}
        >
          {shared ? "Replace public link" : "Enable public link"}
        </Run>
        {shared && (
          <Run
            run={async () => {
              await api("practice/share", { id: s.id, enable: false });
              share(false);
              link("");
              say("Link revoked.");
            }}
          >
            Revoke link
          </Run>
        )}
        {url && (
          <>
            <input
              className="field"
              aria-label="Public result link"
              readOnly
              value={url}
            />
            <Run run={() => copy(url)}>Copy link</Run>
          </>
        )}
      </div>
      <p role="status">{notice}</p>
      <h2>Answer review</h2>
      <div className="tools">
        {filters.map((f) => (
          <button key={f} aria-pressed={filter === f} onClick={() => set(f)}>
            {f}
          </button>
        ))}
      </div>
      {review.map((q, i) => {
        const item = s.items[i]!;
        if (
          filter !== "All" &&
          !(filter === "Bookmarked" ? s.bookmarks[i] : labels[i] === filter)
        )
          return null;
        return (
          <article className="work-row" key={i}>
            <strong>
              Question {i + 1} · {labels[i]} · {q.points} marks ·{" "}
              {(s.spent[i]! / 1000).toFixed(1)}s{" "}
              {s.bookmarks[i] ? "· Bookmarked" : ""}
            </strong>
            <Preview q={q} />
            <Link to={"/bookmarks?ref=p:" + s.id + ":" + i}>
              Bookmark or add revision notes
            </Link>
            <p>
              Your answer ·{" "}
              {item.value
                .map((n) => (q.options.length ? q.options[Number(n)] : n))
                .join(", ") || "Skipped"}
            </p>
            <p>Correct answer · {q.answers.join(", ")}</p>
            <p>{q.explanation}</p>
          </article>
        );
      })}
      {filter !== "All" &&
        !(filter === "Bookmarked"
          ? r.bookmarks
          : labels.some((l) => l === filter)) && <p>No matching questions.</p>}
    </section>
  );
}
