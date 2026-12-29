import { type C, sql, refuse } from "./core";
import { questions, fp } from "./studio";
import { digest } from "./security";
import { live, subjectFor } from "./discovery";
import { load, rubric } from "./practice-data";
import { points } from "./grading";
import type {
  RecordRow,
  Evidence,
} from "../../../packages/validation/learning";
import type { Quiz, Question } from "../../../packages/validation/studio";
import type { Summary, Progress } from "../../../packages/validation/exam";

const seat = "live_seats s JOIN live_rooms l ON l.id=s.room";
const released =
  "s.admitted=1 AND coalesce(s.removed,'')='' AND s.summary IS NOT NULL AND l.phase='closed' AND l.published=1";
const joins =
  " JOIN revisions v ON v.work=r.work AND v.version=r.version JOIN works w ON w.id=r.work JOIN users u ON u.id=w.owner ";
export const historySQL = `SELECT 'e:'||id k,finished ts FROM attempts WHERE student=? AND finished IS NOT NULL AND released IS NOT NULL
 UNION ALL SELECT 'p:'||id,finished FROM practice WHERE owner=? AND finished>0
 UNION ALL SELECT 'l:'||s.room,json_extract(s.responses,'$.finished') FROM ${seat} WHERE s.account=? AND ${released}
 ORDER BY ts DESC,k LIMIT 9 OFFSET ?`;
export const savedSQL =
  "SELECT r.id,json_extract(v.doc,'$.title') title FROM saved_releases b JOIN releases r ON r.id=b.release " +
  joins +
  " WHERE b.user_id=? AND r.access='public' AND " +
  live +
  " ORDER BY b.created DESC";
export const activeSQL = `SELECT '/exam/'||a.id link,json_extract(v.doc,'$.title') title,a.deadline FROM attempts a JOIN releases r ON r.id=a.release ${joins} WHERE a.student=? AND a.finished IS NULL AND ${live}
 UNION ALL SELECT '/practice/session/'||id,json_extract(settings,'$.title'),0 FROM practice WHERE owner=? AND finished=0
 UNION ALL SELECT '/room/'||l.id,json_extract(v.doc,'$.title'),0 FROM ${seat} JOIN releases r ON r.id=l.release ${joins} WHERE s.account=? AND coalesce(s.removed,'')='' AND l.phase IN ('lobby','running','paused')`;
export const startsSQL = `SELECT started at,'Exam' kind,finished IS NOT NULL finished FROM attempts WHERE student=?
 UNION ALL SELECT json_extract(progress,'$.started'),'Practice',finished>0 FROM practice WHERE owner=?
 UNION ALL SELECT s.created,'Live',s.summary IS NOT NULL FROM ${seat} WHERE s.account=? AND s.admitted=1 AND coalesce(s.removed,'')=''`;
export const pendingSQL = `SELECT (SELECT count(*) FROM attempts WHERE student=? AND finished IS NOT NULL AND released IS NULL)+(SELECT count(*) FROM ${seat} WHERE s.account=? AND s.admitted=1 AND coalesce(s.removed,'')='' AND s.summary IS NOT NULL AND l.published=0) n`;
export const missing = () => refuse(404, "This review is unavailable.");
export async function evidence(c: C, uid: string, key: string) {
  const id = key.slice(2),
    room = key.startsWith("l:");
  let state: Progress,
    qs: Question[],
    quiz: Quiz,
    summary: Summary,
    title: string,
    source = "",
    subject = "",
    topic = "",
    spent: number[] = [],
    bookmarks: boolean[] = [],
    available = true;
  const blocked = new Set<number>();
  if (key.startsWith("p:")) {
    const d = await load(c.env.DB, id, uid);
    if (!d?.s.finished || !d.summary) return missing();
    state = d.s;
    qs = d.qs;
    summary = d.summary;
    quiz = rubric(d.cfg, qs);
    title = d.cfg.title;
    subject = d.cfg.subject;
    topic = d.cfg.topic;
    spent = d.s.spent;
    bookmarks = d.s.bookmarks;
    source =
      (await sql(
        c,
        "SELECT json_extract(learning_source,'$.kind') FROM practice WHERE owner=? AND id=?",
        uid,
        id,
      ).first<string>("json_extract(learning_source,'$.kind')")) || "Practice";
    const hashes = await Promise.all(qs.map(fp));
    const denied = await sql(
      c,
      "SELECT j.key i FROM json_each(?) j JOIN official_bank b ON b.fingerprint=j.value WHERE b.archived=1 OR b.published=0 OR b.reviewer IS NULL",
      JSON.stringify(hashes),
    ).all<{ i: number }>();
    denied.results.forEach((r) => blocked.add(r.i));
  } else {
    const from = room
      ? seat +
        " JOIN releases r ON r.id=l.release " +
        joins +
        "WHERE s.room=? AND s.account=? AND " +
        released
      : "attempts s JOIN releases r ON r.id=s.release " +
        joins +
        "WHERE s.id=? AND s.student=? AND s.finished IS NOT NULL AND s.released IS NOT NULL";
    const row = await sql(
      c,
      `SELECT s.responses,s.summary,${room ? "s.fingerprint" : "NULL"} fingerprint,w.owner,v.doc,(${live}) active,r.official FROM ${from}`,
      id,
      uid,
    ).first<{
      responses: string;
      summary: string;
      fingerprint: string;
      owner: string;
      doc: string;
      active: number;
      official: number;
    }>();
    if (
      !row ||
      !row.responses ||
      !row.summary ||
      (room && (await digest(row.responses + row.summary)) !== row.fingerprint)
    )
      return missing();
    quiz = JSON.parse(row.doc);
    title = quiz.title;
    state = JSON.parse(row.responses);
    summary = JSON.parse(row.summary);
    available = !!row.active;
    source = room ? "Live" : row.official ? "Official" : "Quiz";
    qs = await questions(c, quiz, row.owner);
  }
  const names = new Map(
    (
      await sql(
        c,
        "SELECT id,name FROM taxonomy WHERE id IN (SELECT value FROM json_each(?))",
        JSON.stringify([...new Set(qs.map((q) => q.category))]),
      ).all<{ id: number; name: string }>()
    ).results.map((r) => [r.id, r.name]),
  );
  const items = state.items.map((item, i): Evidence => {
    const q = qs[item.index]!,
      marks = points(item, q, quiz),
      tags = q.tags
        .split(",")
        .map((t) => t.trim())
        .filter((t) => t && !t.startsWith("lang:"));
    const category = names.get(q.category) || "Unclassified";
    const label =
      source === "Official"
        ? subjectFor(q.category, tags[0] || category, category)
        : subject || tags[0] || category;
    const topicLabel = tags
      .slice(1)
      .find(
        (t) =>
          !t.includes(":") && !["math", "terminology", "logic"].includes(t),
      );
    const allowed = available && !blocked.has(item.index);
    return {
      ref: key + ":" + i,
      title: allowed ? q.title : "Unavailable question",
      subject: allowed
        ? label === "Placement Preparation"
          ? "Placement preparation"
          : label
        : "Unavailable",
      topic: allowed ? topicLabel || topic || "General" : "Unavailable",
      category: q.category,
      level: q.difficulty,
      outcome: !item.value.length
        ? "Unanswered"
        : marks > 0
          ? "Correct"
          : "Incorrect",
      marks,
      spent: spent[i] ?? null,
      bookmarked: !!bookmarks[i],
      available: allowed,
    };
  });
  const row: RecordRow = {
    key,
    title,
    source,
    at: state.finished,
    kind: room ? "Live" : key[0] === "p" ? "Practice" : "Exam",
    link:
      (room ? "/room/" : key[0] === "p" ? "/practice/session/" : "/exam/") + id,
    items,
    summary,
  };
  return { row, qs, state, quiz };
}
